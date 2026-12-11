# Sistema web: queimadas e Unidades de Conservação em MG

- `queimadas/`: backend (Spring Boot, SQL escrito à mão), scripts e notas do banco em `queimadas/db/`.
- `queimadas-frontend/`: frontend (React, TypeScript, MapLibre).

## Requisitos

Java 21, Node.js (testado com a versão 26) e PostgreSQL com PostGIS. Docker só para os testes do backend.

## Preparar o banco

O sistema usa o banco `coletas`. Os comandos abaixo partem da raiz do repositório e usam o usuário `postgres`
(o psql pede a senha; se der erro de autenticação `peer`, mantenha o `-h localhost`).

**1. Criar o banco e carregar os dados** (só se o `coletas` ainda não existir; restaure sempre em um banco novo):

```bash
createdb -h localhost -U postgres coletas
psql -h localhost -U postgres -d coletas -c 'CREATE EXTENSION postgis'
for f in dados/backup/*.sql; do pg_restore -h localhost -U postgres -d coletas --no-owner --exit-on-error "$f" || break; done
### comando equivalente ao anterior para windows
foreach ($f in Get-ChildItem "dadosackup*.sql") { pg_restore -h localhost -U postgres -d coletas --no-owner --exit-on-error $f.FullName; if ($LASTEXITCODE -ne 0) { break } }
```

**2. Fazer um backup antes de alterar** (recomendado, porque o passo 3 altera `focos_incendios`):

```bash
pg_dump -h localhost -U postgres -Fc coletas > ~/coletas_antes_vinculos.dump
```

**3. Criar os vínculos** (como dono das tabelas; rode o `02` primeiro; os dois são reexecutáveis):

```bash
cd projeto/queimadas
psql -h localhost -U postgres -d coletas -v ON_ERROR_STOP=1 -f db/02_preencher_vinculos.sql   # bioma_id e municipio_id dos focos
psql -h localhost -U postgres -d coletas -v ON_ERROR_STOP=1 -f db/01_relacionamentos.sql      # views foco x UC e município x UC
```

Os dois scripts terminam com consultas de conferência: no `02`, quantos focos ficaram sem bioma e sem município;
no `01`, quantos vínculos existem por esfera de UC. O `02` pode levar alguns minutos.

**4. (Opcional) Usuário só de leitura para o backend**, no lugar do `postgres`:

```bash
psql -h localhost -U postgres -d coletas <<'SQL'
CREATE ROLE queimadas_app LOGIN PASSWORD 'TROQUE_A_SENHA';
GRANT CONNECT ON DATABASE coletas TO queimadas_app;
GRANT USAGE ON SCHEMA public TO queimadas_app;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO queimadas_app;
SQL
```

Depois use `DB_USER=queimadas_app DB_PASSWORD=...` ao subir o backend.

**5. Carregou focos novos?** Rode de novo o `02_preencher_vinculos.sql`; sem isso o foco novo não conta em nenhum
município. Mais detalhes em [queimadas/db/LEIAME.md](queimadas/db/LEIAME.md).

**Desfazer:** para restaurar o banco como estava antes do passo 3 (apaga o `coletas` atual):

```bash
pg_restore -h localhost -U postgres -d postgres --clean --if-exists --create --exit-on-error ~/coletas_antes_vinculos.dump
```

### Relacionamentos

Diagrama: [`Artefatos/Relacionamentos.png`](../Artefatos/Relacionamentos.png).


| Relacionamento                                    | Forma                      | Criado por                     |
| ------------------------------------------------- | -------------------------- | ------------------------------ |
| `focos_incendios.municipio_id` → `municipios.id` | FK N:1                     | `db/02_preencher_vinculos.sql` |
| `focos_incendios.bioma_id` → `biomas.id`         | FK N:1                     | `db/02_preencher_vinculos.sql` |
| foco ↔ UC (federal, estadual, municipal)         | view`vw_foco_uc`, N:N      | `db/01_relacionamentos.sql`    |
| município ↔ UC                                  | view`vw_municipio_uc`, N:N | `db/01_relacionamentos.sql`    |
| `focos_municipios.id` = `municipios.id`           | implícito, sem FK         | (já existia)                  |

Os vínculos são calculados por `ST_Intersects`: ponto na divisa fica com o polígono de menor `id`, e ponto
fora de todos os polígonos fica sem vínculo. Depois de carregar focos novos, rode o `02` de novo; sem isso o
foco novo não conta em nenhum município.

### Como o backend usa os vínculos

- Focos por município, filtro de cidade e mapa de focos: `focos_incendios.municipio_id`.
- Focos por bioma: `focos_incendios.bioma_id` (`GET /api/ranking/biomas`).
- Resumo, ranking de UCs e detalhes de UC e de município: `vw_foco_uc` e `vw_municipio_uc`.
- Ranking de municípios sem filtro de mês: `focos_municipios.numpoints`.
- Fica por geometria só o entorno de uma UC (`ST_DWithin`).

Para voltar ao cruzamento espacial feito a cada consulta, reverta o commit `feat(backend): usa vínculos espaciais nas consultas e adiciona ranking de biomas` com `git revert`. O banco não precisa mudar: o backend antigo ignora as colunas e as views.

## Executar

Backend, em `projeto/queimadas` (porta 8080):

```bash
DB_PASSWORD='SENHA_DO_POSTGRES' ./gradlew bootRun
```

O usuário precisa de leitura nas tabelas e nas views. Os padrões são `DB_URL=jdbc:postgresql://localhost:5432/coletas` e `DB_USER=postgres`.

Frontend, em `projeto/queimadas-frontend`, em outro terminal:

```bash
npm install && npm run dev
```

Abra o endereço que o Vite mostrar (normalmente http://localhost:5173). `/api` é repassado para a porta 8080.

## Testes

```bash
./gradlew test    # em projeto/queimadas; precisa do Docker em execução
npm test && npm run typecheck && npm run lint && npm run build    # em projeto/queimadas-frontend
```
