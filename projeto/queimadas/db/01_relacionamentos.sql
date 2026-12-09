-- Relacionamentos espaciais do banco "coletas", como VIEWS.
-- Pode ser executado quantas vezes quiser (CREATE OR REPLACE). Não altera nem apaga nenhuma tabela ou coluna:
--   psql -d coletas -v ON_ERROR_STOP=1 -f db/01_relacionamentos.sql
--
-- Relacionamentos que já existem no banco (não são tocados aqui):
--   focos_incendios -> municipios, focos_incendios -> biomas, focos_municipios -> municipios (por id)
--
-- Relacionamentos que o backend calcula por geometria (mesmo predicado: ST_Intersects, sem corte de área),
-- agora com nome:
--   N:N  municipios       <-> UCs (federais, estaduais, municipais)   vw_municipio_uc
--   N:N  focos_incendios  <-> UCs (federais, estaduais, municipais)   vw_foco_uc
--
-- Por serem views, nunca ficam desatualizadas depois de carregar dados novos.
-- esfera: 'federal' | 'estadual' | 'municipal'; uc_id: id da tabela uc_federais / uc_estaduais / uc_municipais.

BEGIN;

CREATE OR REPLACE VIEW vw_municipio_uc AS
SELECT m.id AS municipio_id, 'federal'::text AS esfera, u.id AS uc_id
  FROM municipios m JOIN uc_federais u ON ST_Intersects(m.geom, u.geom)
UNION ALL
SELECT m.id, 'estadual'::text, u.id
  FROM municipios m JOIN uc_estaduais u ON ST_Intersects(m.geom, u.geom)
UNION ALL
SELECT m.id, 'municipal'::text, u.id
  FROM municipios m JOIN uc_municipais u ON ST_Intersects(m.geom, u.geom);

CREATE OR REPLACE VIEW vw_foco_uc AS
SELECT f.id AS foco_id, 'federal'::text AS esfera, u.id AS uc_id
  FROM focos_incendios f JOIN uc_federais u ON ST_Intersects(f.geom, u.geom)
UNION ALL
SELECT f.id, 'estadual'::text, u.id
  FROM focos_incendios f JOIN uc_estaduais u ON ST_Intersects(f.geom, u.geom)
UNION ALL
SELECT f.id, 'municipal'::text, u.id
  FROM focos_incendios f JOIN uc_municipais u ON ST_Intersects(f.geom, u.geom);

COMMENT ON VIEW vw_municipio_uc IS 'Município x UC (N:N), por ST_Intersects; inclui UCs que só tocam a divisa.';
COMMENT ON VIEW vw_foco_uc IS 'Foco de incêndio x UC (N:N), por ST_Intersects; um foco pode estar em UCs sobrepostas.';

-- Dá leitura ao usuário da aplicação, se ele existir.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'queimadas_app') THEN
        GRANT SELECT ON vw_municipio_uc, vw_foco_uc TO queimadas_app;
    END IF;
END $$;

COMMIT;

-- Conferência (somente leitura; pode demorar alguns segundos)
SELECT esfera, count(*) AS vinculos, count(DISTINCT municipio_id) AS municipios, count(DISTINCT uc_id) AS ucs
  FROM vw_municipio_uc GROUP BY esfera ORDER BY esfera;

SELECT esfera, count(*) AS vinculos, count(DISTINCT foco_id) AS focos, count(DISTINCT uc_id) AS ucs
  FROM vw_foco_uc GROUP BY esfera ORDER BY esfera;
