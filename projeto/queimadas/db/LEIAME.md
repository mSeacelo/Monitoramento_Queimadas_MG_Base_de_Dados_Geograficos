# Banco de dados

O sistema usa o banco `coletas` como ele é restaurado dos backups. **Não há migrações.**

## Criar o banco (só se ainda não existir)

Na raiz do repositório, com os backups em `dados/backup/` (são arquivos do `pg_dump` em formato *custom*,
apesar da extensão `.sql`):

```bash

createdb -h localhost -U postgres coletas
psql -h localhost -U postgres -d coletas -c 'CREATE EXTENSION postgis'
for f in dados/backup/*.sql; do pg_restore -h localhost -U postgres -d coletas --no-owner --exit-on-error "$f" || break; done
### Equivalente ao comando anterior para windows
Get-ChildItem "dadosackup*.sql" | ForEach-Object { pg_restore -h localhost -U postgres -d coletas --no-owner --exit-on-error $_.FullName; if ($LASTEXITCODE -ne 0) { break } } 
```

Restaure sempre em um banco novo: por cima de um banco já preenchido o `pg_restore` falha.

## Relacionamentos com UCs

`db/01_relacionamentos.sql` cria duas views, `vw_municipio_uc` e `vw_foco_uc`, que dão nome aos vínculos
entre focos, municípios e UCs. O backend as usa nas consultas. Não alteram tabelas existentes, não guardam
dados e o script pode ser reexecutado.

```bash
psql -d coletas -v ON_ERROR_STOP=1 -f db/01_relacionamentos.sql
```

## Vínculo dos focos com bioma e município

`db/02_preencher_vinculos.sql` preenche `focos_incendios.bioma_id` e `municipio_id` por `ST_Intersects`.
Reexecutável: só atua nos focos ainda sem vínculo e cria colunas, índices e FKs que faltarem. Rode de novo
depois de carregar focos novos. O backend depende dessas colunas.

```bash
psql -U postgres -d coletas -v ON_ERROR_STOP=1 -f db/02_preencher_vinculos.sql
```

## O que o sistema lê

O backend depende dos vínculos criados por `db/02_preencher_vinculos.sql` e `db/01_relacionamentos.sql`.
Rode os dois antes de subir o backend (o `02` primeiro).


| Tabela / view                                  | Uso                                                                                                                          |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `focos_incendios`                              | pontos; a data vem de`datahora`, texto `AAAA/MM/DD HH:MI:SS`; `municipio_id` liga o foco ao município e `bioma_id` ao bioma |
| `municipios`                                   | limites e nomes                                                                                                              |
| `biomas`                                       | ranking de focos por bioma (`/api/ranking/biomas`), pelo `bioma_id` dos focos                                                |
| `focos_municipios`                             | `numpoints`: total de focos por município no período inteiro (ranking sem filtro de mês)                                  |
| `uc_federais`, `uc_estaduais`, `uc_municipais` | Unidades de Conservação                                                                                                    |
| `vw_foco_uc`, `vw_municipio_uc`                | foco x UC e município x UC (N:N, por`ST_Intersects`)                                                                        |

## Depois de carregar focos novos

Foco novo chega sem `municipio_id` e `bioma_id`, e o backend **não o conta em nenhum município** até os
vínculos serem preenchidos. Rode de novo, como dono da tabela:

```bash
psql -U postgres -d coletas -v ON_ERROR_STOP=1 -f db/02_preencher_vinculos.sql
```

`focos_municipios.numpoints` também não se atualiza sozinho, e o ranking de municípios sem filtro de mês
fica defasado. Para recalcular:

```sql
UPDATE focos_municipios fm
   SET numpoints = (SELECT count(*) FROM focos_incendios f WHERE f.municipio_id = fm.id);
```

Reinicie o backend depois de trocar os limites dos municípios (eles ficam em memória).

## Como ler os números

Os meses seguem a data em UTC (como vem do BDQueimadas); a contagem soma detecções de vários satélites
(um mesmo incêndio pode contar várias vezes); o primeiro e o último mês do período podem estar incompletos.
