# Dicionário de Dados — Sistema de Monitoramento de Queimadas em Minas Gerais
 
## B.1 Visão geral da base
 
| Campo | Descrição |
|---|---|
| **Título** | Sistema de monitoramento de queimadas no estado de Minas Gerais (`monitoramento_queimadas_mg`) |
| **Descrição e finalidade** | Base de dados geográficos que reúne os limites dos municípios de Minas Gerais, os focos de queimadas detectados por satélite e a delimitação dos biomas. Sua finalidade é apoiar a visualização e a análise espacial e temporal da ocorrência de focos de calor no estado, permitindo relacionar os registros aos municípios e aos biomas em que estão localizados. |
| **Fontes de dados** | **Municípios de Minas Gerais:** IBGE — Malhas Territoriais, Malha Municipal Digital (https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais/15774-malhas.html; arquivos em https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_municipais/).<br>**Focos de queimadas:** INPE — Programa Queimadas / Banco de Dados de Queimadas (BDQueimadas), dados de focos de calor detectados por satélite, disponibilizados em CSV (https://terrabrasilis.dpi.inpe.br/queimadas/bdqueimadas/).<br>**Biomas:** IBGE — base cartográfica de Biomas do Brasil (https://www.ibge.gov.br/geociencias/informacoes-ambientais/estudos-ambientais/15842-biomas.html; arquivos em https://geoftp.ibge.gov.br/informacoes_ambientais/estudos_ambientais/biomas/vetores/). |
| **Data de coleta** | Dados de municípios e focos de queimadas: 19/11/2026. Dados de biomas: 16/11/2026. |
| **Licença** | Dados obtidos de órgãos públicos e disponibilizados para uso público. Atribuição das fontes originais e observância das condições de uso indicadas nos metadados e nas páginas de cada conjunto de dados. Recomenda-se manter junto ao projeto os metadados e os termos de uso originais. |
| **Cobertura espacial** | 853 municípios do estado de Minas Gerais, Brasil. |
| **Cobertura temporal** | Focos de queimadas registrados entre 18/11/2025 e 19/11/2026. As camadas de municípios e biomas representam recortes cartográficos de referência, não uma série histórica. |
| **SRID e justificativa** | **EPSG:4674 — SIRGAS 2000.** Sistema de referência geodésico oficial do Brasil e utilizado nas bases cartográficas do IBGE. A adoção de um único sistema de referência facilita a sobreposição e a análise espacial entre as camadas. Para medidas em metros ou quilômetros, as consultas convertem para `geography` ou reprojetam para EPSG:31983 (SIRGAS 2000 / UTM 23S). |
| **Escala e precisão** | **Municípios e biomas:** malha municipal em escala de referência 1:250.000.<br>**Focos de queimadas:** são pontos derivados de pixels de imagens de satélite; portanto, não possuem escala cartográfica única equivalente à de uma carta municipal. A resolução espacial e o erro de localização variam conforme o satélite e o sensor. O INPE informa pixels com dimensões que podem variar aproximadamente de 375 m × 375 m a 5 km × 4 km, e ressalta que a imprecisão de localização também varia conforme o sensor. |
| **Codificação e nomes** | Texto em UTF-8. Nomes de tabelas e colunas em minúsculas, sem acentos e sem espaços (snake_case). |
| **Tratamentos aplicados** | 1. Organização das camadas de municípios, biomas e focos de queimadas para utilização no QGIS.<br>2. Padronização do sistema de referência espacial para EPSG:4674 (SIRGAS 2000), verificando o SRC de origem de cada camada.<br>3. Verificação da validade das geometrias com a ferramenta **Verificar validade** (*Check validity*).<br>4. Correção das geometrias identificadas como inválidas com **Corrigir geometrias** (*Fix geometries*), quando necessário.<br>5. Verificação de registros/geometrias duplicados e remoção somente quando confirmados como duplicatas.<br>6. Preparação das camadas para importação e armazenamento no PostGIS.<br>7. Relacionamento espacial dos focos com os polígonos de municípios e biomas para preencher as chaves estrangeiras `municipio_id` e `bioma_id`, identificando a unidade territorial e o bioma correspondente a cada foco. |
 
## B.2 Descrição das tabelas
 
Resumo da base: 3 tabelas espaciais (`focos_incendios`, `municipios`, `biomas`), com 2 tipos geométricos (`Point` e `MultiPolygon`), todas em SRID 4674. Total de feições: **: soma dos registros das 3 tabelas]**.
 
### Tabela `focos_incendios`
 
Focos de calor detectados por satélite (INPE/BDQueimadas) em Minas Gerais. **Geometria:** Point · **SRID:** 4674 · **Registros:** -
 
| Coluna | Tipo | Tam. / Domínio | Nulo? | PK / FK | Descrição | Exemplo |
|---|---|---|---|---|---|---|
| `id` | serial (integer) | gerado | Não | PK | Identificador interno do foco. | 1 |
| `geom` | geometry | Point, 4674 | Não | | Localização do foco (centro do pixel detectado). | (geometria) |
| `datahora` | varchar | 80 · AAAA/MM/DD HH:MM:SS | Sim |  | Data e hora da detecção do foco, em texto, conforme o CSV do INPE. | 2025/11/18 00:00:00 |
| `satelite` | varchar | 100 | Sim | | Satélite/sensor que detectou o foco. | -
| `pais` | varchar | 100 | Sim | | País do foco, conforme o INPE. | - |
| `estado` | varchar | 100 | Sim | | Estado do foco, conforme o INPE. | - |
| `municipio` | varchar | 100 | Sim | | Nome do município do foco, conforme o INPE (texto original; ver `municipio_id`). | - |
| `bioma` | varchar | 100 | Sim | | Nome do bioma do foco, conforme o INPE (texto original; ver `bioma_id`). | -  |
| `diasemchuv` | integer | 0 a 120 (nos dados) | Sim |  | Número de dias sem chuva até a detecção do foco. | - |
| `precipitac` | numeric | mm · 0 a 143,18 (nos dados) | Sim |  | Precipitação acumulada no dia até o momento da detecção, em milímetros. | -|
| `riscofogo` | numeric | 0 a 1 · -999 = sem valor | Sim |  | Risco de fogo previsto para o local e o dia da detecção. O valor -999 é o código do INPE para ausência de cálculo. | - |
| `frp` | numeric | MW · 0 a 1974,8 (nos dados) | Sim |  | Potência radiativa do fogo (*Fire Radiative Power*), em megawatts. | - |
| `latitude` | numeric | graus decimais | Sim | | Latitude do foco, conforme o CSV original. | -|
| `longitude` | numeric | graus decimais | Sim | | Longitude do foco, conforme o CSV original. | - |
| `bioma_id` | integer | ref. `biomas.id` | Sim | FK | Bioma em que o foco se localiza. Referencia `biomas.id`. Preenchido por `ST_Intersects` (script `db/02_preencher_vinculos.sql`); nulo se o ponto não cai em nenhum bioma. | - |
| `municipio_id` | integer | ref. `municipios.id` | Sim | FK | Município em que o foco se localiza. Referencia `municipios.id`. Preenchido por `ST_Intersects` (script `db/02_preencher_vinculos.sql`); nulo se o ponto não cai em nenhum município. | - |
 
### Tabela `municipios`
 
Limites dos municípios de Minas Gerais (IBGE, Malha Municipal Digital). **Geometria:** MultiPolygon · **SRID:** 4674 · **Registros:**  853]
 
| Coluna | Tipo | Tam. / Domínio | Nulo? | PK / FK | Descrição | Exemplo |
|---|---|---|---|---|---|---|
| `id` | serial (integer) | gerado | Não | PK | Identificador interno do município nesta base. | 461 |
| `geom` | geometry | MultiPolygon, 4674 | Não | | Limite municipal. | (geometria) |
| `cd_mun` | varchar | 7 dígitos · único | Não | | Código do município no IBGE. | 3106200 |
| `nm_mun` | varchar | 100 | Não | | Nome do município. | Belo Horizonte |
| `cd_rgi` | varchar | 6 | Sim |  | Código da Região Geográfica Imediata. | 310001 |
| `nm_rgi` | varchar | 100 | Sim |  | Nome da Região Geográfica Imediata. | Belo Horizonte |
| `cd_rgint` | varchar | 4 | Sim |  | Código da Região Geográfica Intermediária. | 3101 |
| `nm_rgint` | varchar | 100 | Sim |  | Nome da Região Geográfica Intermediária. | Belo Horizonte |
| `cd_uf` | varchar | 2 | Sim | | Código da unidade da federação no IBGE (31 = Minas Gerais). | 31 |
| `nm_uf` | varchar | 50 | Sim | | Nome da unidade da federação. | Minas Gerais |
| `sigla_uf` | varchar | 2 | Sim | | Sigla da unidade da federação. | MG |
| `cd_regiao` | varchar | 1 | Sim | | Código da Grande Região (3 = Sudeste). | 3 |
| `nm_regiao` | varchar | 20 | Sim | | Nome da Grande Região. | Sudeste |
| `sigla_rg` | varchar | 2 | Sim | | Sigla da Grande Região. | SE |
| `cd_concurb` | varchar | 7 | Sim |  | Código da Concentração Urbana (nulo se o município não pertence a uma). | 3106200 |
| `nm_concurb` | varchar | 100 | Sim |  | Nome da Concentração Urbana. | Belo Horizonte/MG |
| `area_km2` | double precision | ≥ 0 · km² | Sim |  | Área territorial em km², conforme a malha do IBGE. | 331.337 |
 
### Tabela `biomas`
 
Limites dos seis biomas brasileiros (IBGE, Biomas do Brasil), em recorte nacional: a camada não foi cortada para Minas Gerais. **Geometria:** MultiPolygon · **SRID:** 4674 · **Registros:** 6
 
| Coluna | Tipo | Tam. / Domínio | Nulo? | PK / FK | Descrição | Exemplo |
|---|---|---|---|---|---|---|
| `id` | serial (integer) | gerado | Não | PK | Identificador interno do bioma nesta base. | 1 |
| `geom` | geometry | MultiPolygon, 4674 | Não | | Limite do bioma. | (geometria) |
| `cd_bioma` | varchar | 1 · único | Não |  | Código do bioma no IBGE. | 1 |
| `nm_bioma` | varchar | 100 | Não |  | Nome do bioma. | Amazônia |
| `area_km2` | numeric | (14,3) · ≥ 0 · km² | Sim |  | Área do bioma em km², calculada com `ST_Area` sobre `geography`. | 4215443.665 |
 
### Tabela `uc_municipais`

Unidades de Conservação (UC), com informações sobre categoria, grupo, ato legal de criação, área e abrangência. **Geometria:** MultiPolygon · **SRID:** 4674 · **Registros:** 192

| Coluna | Tipo | Tam. / Domínio | Nulo? | PK / FK | Descrição | Exemplo |
|---|---|---|---|---|---|---|
| `id` | serial (integer) | gerado | Não | PK | Identificador interno do registro nesta base. | 1 |
| `geom` | geometry | MultiPolygon, 4674 | Sim | | Geometria dos limites. | (geometria) |
| `nome_uc` | texto | 254 | Sim | | Nome da UC instituído no ato legal de criação. | APA Municipal Aguas do Leme |
| `categoria` | texto | categorias da Lei nº 9.985/2000 | Sim | | Categoria de criação e manejo da UC, conforme a Lei nº 9.985/2000. | APA |
| `grupo` | texto | Proteção Integral; Uso Sustentável | Sim | | Grupo correspondente à tipologia de proteção da UC. | Uso Sustentavel |
| `ato_legal` | texto | 254 | Sim | | Ato legal de criação da UC. | LEI Nº 522/2019 |
| `area_ofic` | numeric | ha | Sim | | Área oficial da UC, conforme ato legal e memorial descritivo. | 14178 |
| `area_geo` | numeric | ha | Sim | | Área da UC, calculada em ambiente SIG. | 14178.071422865698 |
| `municipios` | texto | 254 | Sim | | Município(s) abrangido(s) pela UC. | Leme do Prado |
| `bioma` | texto | 254 | Sim | | Bioma(s) abrangido(s) pela UC. | Cerrado |
| `esfera` | texto | Federal; Estadual; Municipal | Sim | | Esfera administrativa de implantação da UC. | Municipal |
| `reg_ief` | texto | 254 | Sim | | Regional(is) do IEF abrangida(s) pela UC. | Alto Jequitinhonha |
| `id_uc` | texto | código único | Sim | | Código de identificação único da UC. | 1280 |
| `v_atual` | texto | 254 | Sim | | Versão da base na qual a UC foi adicionada e/ou ajustada. | Área alterada pela Lei Municipal 918, de 01/07/2022 |

### Tabela `uc_estaduais`

Unidades de Conservação estaduais, com informações sobre categoria, grupo de proteção, ato legal de instituição, área e localização. **Geometria:** MultiPolygon · **SRID:** 4674 · **Registros:** 94

| Coluna | Tipo | Tam. / Domínio | Nulo? | PK / FK | Descrição | Exemplo |
|---|---|---|---|---|---|---|
| `id` | integer | único · 1 a 95 | Não | PK | Identificador interno do registro nesta base. | 1 |
| `geom` | geometry | MultiPolygon, 4674 | Sim | | Geometria dos limites. | (geometria) |
| `nome_uc` | texto | 254 | Sim | | Nome da UC. | Parque Estadual da Serra do Cipo |
| `categoria` | texto | categorias da Lei nº 9.985/2000 (SNUC) | Sim | | Categoria da UC, conforme a Lei nº 9.985/2000 (SNUC). | PAR |
| `grupo` | texto | Proteção Integral; Uso Sustentável | Sim | | Grupo de proteção da UC, conforme a Lei nº 9.985/2000 (SNUC). | Protecao Integral |
| `ato_legal` | texto | 254 | Sim | | Ato legal que instituiu a UC (lei, decreto, portaria etc.). | Decreto 19278/78 |
| `area_ofic` | numérico decimal | hectares (ha) | Sim | | Área territorial da UC descrita no memorial. | 27600 |
| `area_geo` | numérico decimal | hectares (ha) | Sim | | Área territorial da UC, calculada em ambiente SIG. | 31378.894491603984 |
| `municipios` | texto | 254 | Sim | | Município(s) onde a UC se localiza. | Jaboticatubas/Itabira/Itambe do Mato Dentro/Santana do Riacho |
| `bioma` | texto | 254 | Sim | | Bioma(s) onde a UC se localiza. | Cerrado |
| `esfera` | texto | Federal; Estadual; Municipal | Sim | | Esfera administrativa da UC. | Estadual |
| `reg_ief` | texto | 254 | Sim | | Unidade Regional de Florestas e Biodiversidade (URFBio) onde se localiza a UC. | Centro Norte |
| `id_uc` | texto | código único | Sim | | Código de identificação único da UC. | 1399 |
| `v_atual` | texto | 254 | Sim | | Versão da base de dados da camada. | Processo SEI: 2100.01.0002756/2019-05 |

### Tabela `uc_federais`

Unidades de Conservação federais, com identificação, atos legais, gestão, classificação, localização e área por bioma. Descrições baseadas no dicionário de dados do CNUC/MMA. **Geometria:** MultiPolygon · **SRID:** 4674 · **Registros:** 95

| Coluna | Tipo | Tam. / Domínio | Nulo? | PK / FK | Descrição | Exemplo |
|---|---|---|---|---|---|---|
| `id` | integer | único · 1 a 95 | Não | PK | Identificador interno do registro nesta base.* | 1 |
| `geom` | geometry | MultiPolygon, 4674 | Sim | | Geometria dos limites.* | (geometria) |
| `docleg_id` | varchar | 254 | Sim | | Identificador do documento legal.* | 16 |
| `uc_id` | varchar | 254 | Sim | | Últimos 4 dígitos do código da UC no CNUC. | 11 |
| `cd_cnuc` | varchar | 254 | Sim | | Código de identificação da UC no CNUC. | 0000.00.0011 |
| `wdpa_pid` | varchar | 254 | Sim | | Código da UC na base mundial de áreas protegidas (WDPA). | 555600306 |
| `nome_uc` | varchar | 254 | Sim | | Nome da UC. | ÁREA DE PROTEÇÃO AMBIENTAL SERRA DA MANTIQUEIRA |
| `cria_ano` | varchar | 254 | Sim | | Ano do ato legal de criação. | 06-06-1985 |
| `cria_ato` | varchar | 254 | Sim | | Ato legal de criação. | Decreto 91304 de 03-06-1985 |
| `outro_ato` | varchar | 254 | Sim | | Atos posteriores que alteram a UC (limites, categoria, nome etc.). | Decreto Nº 94.984 de 30-09-1987 Convalidação de Ato Legal pretérito |
| `pl_manejo` | varchar | 254 · Sim; Não | Sim | | Indica se há plano de manejo concluído. | Sim |
| `co_gestor` | varchar | 254 · Sim; Não | Sim | | Indica se há conselho gestor reconhecido por portaria. | Sim |
| `quali_pol` | varchar | 254 | Sim | | Qualidade do polígono: conforme memorial descritivo, estimado ou esquemático. | Polígono corresponde ao memorial descritivo |
| `ppgr` | varchar | 254 | Sim | | Programa, projeto, gestão integrada ou reconhecimento internacional em que a UC está cadastrada. | Mosaico Mantiqueira |
| `ha_total` | varchar | 254 · ha | Sim | | Área da UC, obtida preferencialmente por geoprocessamento. | 437517.1 |
| `ha_ato` | varchar | 254 · ha | Sim | | Área informada no ato legal. | 411184 |
| `esfera` | varchar | 254 · Federal; Estadual; Municipal | Sim | | Esfera administrativa da UC. | Federal |
| `uf` | varchar | 254 | Sim | | UF(s) abrangida(s) pela UC. | MINAS GERAIS, RIO DE JANEIRO, SÃO PAULO |
| `municipio` | varchar | 254 | Sim | | Município(s) abrangido(s) e respectiva UF. | AIURUOCA (MG), ALAGOA (MG), BAEPENDI (MG), BOCAINA DE MINAS (MG), CAMPOS DO JORDÃO (SP), CRUZEIRO (SP), DELFIM MOREIRA (MG), GUARATINGUETÁ (SP), ITAMONTE (MG), ITANHANDU (MG), ITATIAIA (RJ), LAVRIN... |
| `org_gestor` | varchar | 254 | Sim | | Órgão gestor responsável pelas informações no CNUC. | INSTITUTO CHICO MENDES DE CONSERVAÇÃO DA BIODIVERSIDADE |
| `grupo` | varchar | 254 · Proteção Integral; Uso Sustentável | Sim | | Grupo de proteção da UC. | Uso Sustentável |
| `categoria` | varchar | 254 · categorias de manejo | Sim | | Categoria de manejo, conforme a Lei nº 9.985/2000. | Área de Proteção Ambiental |
| `cat_iucn` | varchar | 254 · Ia; Ib; II; III; IV; V; VI | Sim | | Categoria equivalente na IUCN. | Category V |
| `amazonia` | varchar | 254 · ha | Sim | | Área da UC no bioma Amazônia. | (vazio em todos os registros) |
| `caatinga` | varchar | 254 · ha | Sim | | Área da UC no bioma Caatinga. | 147.54 |
| `cerrado` | varchar | 254 · ha | Sim | | Área da UC no bioma Cerrado. | 31331.71 |
| `matlantica` | varchar | 254 · ha | Sim | | Área da UC no bioma Mata Atlântica. | 437517.1 |
| `pampa` | varchar | 254 · ha | Sim | | Área da UC no bioma Pampa. | (vazio em todos os registros) |
| `pantanal` | varchar | 254 · ha | Sim | | Área da UC no bioma Pantanal. | (vazio em todos os registros) |
| `marinho` | varchar | 254 · ha | Sim | | Área da UC na porção marinha. | (vazio em todos os registros) |
| `situacao` | varchar | 254 | Sim | | Situação do cadastro (nos dados publicados, "Ativo"). | Ativo |
| `limite` | varchar | 254 · UC; ZA | Sim | | Indica se o polígono representa a UC ou a zona de amortecimento (ZA). | uc |

\* Descrição inferida: a coluna não consta no dicionário do CNUC.

## B.3 Relacionamentos
 
| Origem | Destino | Tipo | Descrição |
|---|---|---|---|
| `focos_incendios.municipio_id` | `municipios.id` | FK 1:N | Cada foco pertence a um município; um município tem vários focos. |
| `focos_incendios.bioma_id` | `biomas.id` | FK 1:N | Cada foco pertence a um bioma; um bioma tem vários focos. |
| `focos_incendios.geom` | `municipios.geom` | Espacial | `ST_Intersects(focos_incendios.geom, municipios.geom)`: o ponto está no município; é a regra que preenche e permite validar `municipio_id` (ponto na divisa fica com o menor `id`). |
| `focos_incendios.geom` | `biomas.geom` | Espacial | `ST_Intersects(focos_incendios.geom, biomas.geom)`: o ponto está no bioma; é a regra que preenche e permite validar `bioma_id` (ponto na divisa fica com o menor `id`). |
| `municipios.geom` | `biomas.geom` | Espacial N:N | `ST_Intersects`: um município pode ocupar mais de um bioma, e um bioma abrange vários municípios. |

 
## B.4 Domínios e códigos
 
| Coluna | Valor | Significado |
|---|---|---|
| `municipios.cd_uf` | 31 | Minas Gerais |
| `municipios.cd_regiao` | 3 | Sudeste |
| `municipios.sigla_rg` | SE | Sudeste |
| `biomas.cd_bioma` | 1 | Amazônia |
| | 2 | Caatinga |
| | 3 | Cerrado |
| | 4 | Mata Atlântica |
| | 5 | Pampa |
| | 6 | Pantanal |
| `focos_incendios.riscofogo` | -999 | Sem valor calculado (código do INPE) |
| | 0 a 1 | Risco de fogo previsto |
| `focos_incendios.satelite` |
 
## B.5 Qualidade e limitações
 
- **Foco de calor não é queimada confirmada:** cada ponto indica a detecção de calor em um pixel de imagem de satélite; um mesmo incêndio pode gerar vários focos, e queimadas pequenas ou curtas podem não ser detectadas.
- **Precisão posicional:** a localização do foco é a do pixel, com erro que varia conforme o satélite e o sensor (de centenas de metros a alguns quilômetros).
- **Nomes de município e bioma em texto:** `focos_incendios.municipio` e `focos_incendios.bioma` vêm do INPE e podem divergir da grafia ou do limite das tabelas `municipios` e `biomas` (veja a divergência de bioma abaixo); para análises, prefira os campos `municipio_id` e `bioma_id`.
- **Focos sem vínculo:** depois de `db/02_preencher_vinculos.sql`, os 104.744 focos têm `municipio_id` e `bioma_id` preenchidos (0 nulos). Um foco fora de todos os polígonos ficaria nulo; foco na divisa de dois polígonos fica com o de menor `id`.
- **Divergência entre o bioma calculado e o texto do INPE:** `bioma_id` vem da interseção do ponto com os polígonos de `biomas` (IBGE); `focos_incendios.bioma` é o texto do INPE, que provavelmente segue outro limite cartográfico (causa não verificada). Nos dados restaurados, **13.017 focos (12,4%)** têm os dois valores diferentes. As maiores diferenças estão na fronteira Cerrado, Caatinga e Mata Atlântica:

  | Bioma por `bioma_id` (IBGE) | Texto `bioma` (INPE) | Focos |
  |---|---|---:|
  | Caatinga | Cerrado | 7.612 |
  | Cerrado | Mata Atlântica | 4.016 |
  | Mata Atlântica | Cerrado | 1.286 |
  | Cerrado | Caatinga | 100 |
  | Caatinga | Mata Atlântica | 3 |

  Quem usa o texto do INPE e quem usa `bioma_id` obtém contagens diferentes: por `bioma_id`, Cerrado 59.666, Mata Atlântica 32.640 e Caatinga 12.438. O sistema web (`/api/ranking/biomas`) usa `bioma_id`. Para qualquer análise por bioma, informe qual critério foi usado. Reprodução:

  ```sql
  SELECT b.nm_bioma AS bioma_id, f.bioma AS texto_inpe, count(*) AS focos
    FROM focos_incendios f JOIN biomas b ON b.id = f.bioma_id
   WHERE upper(f.bioma) <> upper(b.nm_bioma)
   GROUP BY 1, 2 ORDER BY 3 DESC;
  ```

  Para municípios, a diferença é muito menor: 50 focos (0,05%) têm `municipio` diferente de `municipios.nm_mun`, comparando em maiúsculas e sem tratar acentos; essa comparação não investiga a causa.
- **Geometrias:** nas três tabelas, 0 geometrias inválidas (`ST_IsValid`).
- **Valores ausentes:** `riscofogo` usa -999 para ausência de valor (convenção do INPE); ao calcular médias, filtre `riscofogo >= 0`. Faixas observadas: `diasemchuv` de 0 a 120, `precipitac` de 0 a 143,18 mm, `frp` de 0 a 1974,8 MW.
- **Biomas em escala nacional:** a tabela `biomas` contém os 6 biomas do Brasil e a `area_km2` é a do bioma inteiro, não só da parte em Minas Gerais.
- **Escala:** os limites municipais e de biomas (1:250.000) servem para análises regionais, não para análises cadastrais. Focos próximos à divisa podem ser atribuídos ao município ou bioma vizinho.
- **Temporalidade:** retrato de 18/11/2025 a 19/11/2026. O BDQueimadas é atualizado continuamente pelo INPE.
 