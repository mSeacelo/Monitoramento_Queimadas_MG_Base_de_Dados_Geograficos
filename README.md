# Monitoramento de Queimadas em Minas Gerais — Base de Dados Geográficos

Exercício "Coleta e Documentação de uma Base de Dados Geográficos" (CSI803 – Banco de Dados Geográficos, UFOP, Prof. Bruno R. Monteiro).

## Descrição

Base geográfica no PostGIS com os municípios de Minas Gerais, os biomas e os focos de calor detectados por satélite entre 18/11/2025 e 19/11/2026. Serve para analisar onde e quando ocorrem focos de queimadas e a que município e bioma pertencem.

- 3 tabelas espaciais: `focos_incendios` (Point), `municipios` (MultiPolygon), `biomas` (MultiPolygon)
- SRID: 4674 (SIRGAS 2000)
- Modelo e diagramas: pasta `Artefatos/` (relacionamentos atuais em `Artefatos/Relacionamentos.png`)
- Dicionário de dados completo: [DICIONARIO.md](DICIONARIO.md)

## Fontes e licença dos dados

| Dado | Fonte | Coleta | Licença |
|---|---|---|---|
| Municípios | IBGE — Malha Municipal Digital. Portal: <https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais/15774-malhas.html> · Arquivos: <https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_municipais/> | 19/11/2026 | Dados abertos; CC BY 4.0 |
| Biomas | IBGE — Biomas do Brasil. Portal: <https://www.ibge.gov.br/geociencias/informacoes-ambientais/estudos-ambientais/15842-biomas.html> · Arquivos: <https://geoftp.ibge.gov.br/informacoes_ambientais/estudos_ambientais/biomas/vetores/> | 16/11/2026 | Dados abertos; citar o IBGE |
| Focos de queimadas | INPE — Programa Queimadas / BDQueimadas: <https://terrabrasilis.dpi.inpe.br/queimadas/bdqueimadas/> | 19/11/2026 | Dados públicos; citar o INPE | 
| Unidades de conservação (municipal, estadual e federal) | Geovisualizador da IDE-Sisema/MG (Infraestrutura de Dados Espaciais do Sistema Estadual de Meio Ambiente e Recursos Hídricos de Minas Gerais) https://visualizador.idesisema.meioambiente.mg.gov.br/ | 07/12/2026 | CC BY 4.0

## Requisitos

Versões usadas nos testes (Windows):

- PostgreSQL 19.0 (x86_64-windows)
- PostGIS 3.7.0 (GEOS 3.15.0, PROJ 9.8.1)
- GDAL/OGR (`ogr2ogr`) — instalado com o QGIS (OSGeo4W Shell) ou `gdal-bin` no Linux


## Projeto prático (sistema web)

Sistema web que usa essa base para mostrar focos de queimadas, municípios e Unidades de Conservação de Minas Gerais
em um mapa, com rankings, filtros por mês, município e esfera da UC, e detalhes de cada item.

**Onde está:** pasta [`projeto/`](projeto/). Comece por [`projeto/LEIAME.md`](projeto/LEIAME.md), que traz os
comandos para preparar o banco, executar o backend e o frontend e rodar os testes.

| Parte | Caminho | Tecnologia |
|---|---|---|
| Backend (API) | [`projeto/queimadas/`](projeto/queimadas/) | Java 21, Spring Boot, SQL escrito à mão (sem ORM) |
| Frontend | [`projeto/queimadas-frontend/`](projeto/queimadas-frontend/) | React, TypeScript, MapLibre |
| Scripts do banco | [`projeto/queimadas/db/`](projeto/queimadas/db/) | vínculos dos focos e views com as UCs |

Resumo para rodar (detalhes e pré-requisitos em `projeto/LEIAME.md`):

```bash
# 1. banco: veja "Preparar o banco" em projeto/LEIAME.md
# 2. backend (porta 8080)
cd projeto/queimadas && DB_PASSWORD='SENHA_DO_POSTGRES' ./gradlew bootRun
# 3. frontend, em outro terminal (normalmente http://localhost:5173)
cd projeto/queimadas-frontend && npm install && npm run dev
```

## Estrutura do repositório

```
├── README.md
├── DICIONARIO.md                  # dicionário de dados
├── Artefatos/
│   ├── Diagrama_Relacionamento.pdf
│   ├── ER-relacional.pdf
│   ├── Mapa_tematico.pdf
│   └── Relacionamentos.png        # relacionamentos atuais do banco (FKs e views)
├── sql/
│   ├── schema.sql                 # extensão, tabelas, restrições e índices
│   └── dados.md                   # instruções de importação dos dados (ogr2ogr)
├── dados/
│   ├── brutos/                    # dados originais, como coletados
│   ├── tratados/                  # GeoPackages prontos para importação
│   └── backup/                    # dumps do pg_dump (formato custom) de cada tabela
├── projeto/                       # projeto prático (sistema web)
│   ├── LEIAME.md                  # como preparar o banco, executar e testar
│   ├── queimadas/                 # backend Java/Spring
│   │   ├── src/                   # código e testes
│   │   └── db/                    # scripts: 01_relacionamentos.sql, 02_preencher_vinculos.sql e LEIAME.md
│   └── queimadas-frontend/        # frontend React/TypeScript
├── .gitattributes
└── .gitignore
```
