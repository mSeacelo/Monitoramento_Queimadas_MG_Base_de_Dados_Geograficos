-- Preenche focos_incendios.bioma_id e focos_incendios.municipio_id por relacionamento espacial.
-- Reexecutável: só toca nos focos que ainda estão sem vínculo e cria colunas, índices e FKs apenas se faltarem.
--   psql -d coletas -v ON_ERROR_STOP=1 -f db/02_preencher_vinculos.sql
-- Rode de novo depois de carregar focos novos. Precisa de um usuário dono de focos_incendios (ex.: postgres).
--
-- Regra: o foco pertence ao polígono que o intersecta. Ponto exatamente na divisa de dois polígonos fica com
-- o de menor id; ponto fora de todos os polígonos fica nulo.

BEGIN;

---------------------------------------------------------------------------
-- Estrutura (idempotente)
---------------------------------------------------------------------------
ALTER TABLE focos_incendios
    ADD COLUMN IF NOT EXISTS bioma_id     integer,
    ADD COLUMN IF NOT EXISTS municipio_id integer;

CREATE INDEX IF NOT EXISTS idx_focos_incendios_bioma_id     ON focos_incendios (bioma_id);
CREATE INDEX IF NOT EXISTS idx_focos_incendios_municipio_id ON focos_incendios (municipio_id);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_focos_bioma'
                    AND conrelid = 'focos_incendios'::regclass) THEN
        ALTER TABLE focos_incendios
            ADD CONSTRAINT fk_focos_bioma FOREIGN KEY (bioma_id) REFERENCES biomas (id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_focos_municipio'
                    AND conrelid = 'focos_incendios'::regclass) THEN
        ALTER TABLE focos_incendios
            ADD CONSTRAINT fk_focos_municipio FOREIGN KEY (municipio_id) REFERENCES municipios (id);
    END IF;
END $$;

---------------------------------------------------------------------------
-- Biomas: polígonos nacionais enormes. Dividi-los em partes pequenas, com índice, torna o cruzamento viável.
---------------------------------------------------------------------------
CREATE TEMP TABLE biomas_partes ON COMMIT DROP AS
SELECT id AS bioma_id, ST_Subdivide(ST_MakeValid(geom), 256) AS geom
  FROM biomas;
CREATE INDEX ON biomas_partes USING gist (geom);
ANALYZE biomas_partes;

---------------------------------------------------------------------------
-- Vínculos (só focos ainda sem vínculo)
---------------------------------------------------------------------------
UPDATE focos_incendios f
   SET bioma_id = s.bioma_id
  FROM (SELECT DISTINCT ON (p.id) p.id AS foco_id, b.bioma_id
          FROM focos_incendios p
          JOIN biomas_partes b ON ST_Intersects(b.geom, p.geom)
         WHERE p.bioma_id IS NULL
         ORDER BY p.id, b.bioma_id) s
 WHERE f.id = s.foco_id;

UPDATE focos_incendios f
   SET municipio_id = s.municipio_id
  FROM (SELECT DISTINCT ON (p.id) p.id AS foco_id, m.id AS municipio_id
          FROM focos_incendios p
          JOIN municipios m ON ST_Intersects(m.geom, p.geom)
         WHERE p.municipio_id IS NULL
         ORDER BY p.id, m.id) s
 WHERE f.id = s.foco_id;

COMMIT;

---------------------------------------------------------------------------
-- Conferência (somente leitura)
---------------------------------------------------------------------------
SELECT count(*)                                     AS focos,
       count(*) FILTER (WHERE bioma_id IS NULL)     AS sem_bioma,
       count(*) FILTER (WHERE municipio_id IS NULL) AS sem_municipio
  FROM focos_incendios;

-- Divergência entre o bioma calculado e o texto original do INPE (esperado: poucos casos, na divisa).
SELECT b.nm_bioma AS calculado, f.bioma AS texto_inpe, count(*) AS focos
  FROM focos_incendios f JOIN biomas b ON b.id = f.bioma_id
 WHERE upper(f.bioma) <> upper(b.nm_bioma)
 GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 10;
