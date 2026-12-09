-- Mesma estrutura do banco coletas (das UCs, só as colunas que o sistema usa).
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE biomas (
    id serial PRIMARY KEY,
    geom geometry(MultiPolygon,4674),
    cd_bioma varchar(1),
    nm_bioma varchar(100)
);
CREATE INDEX sidx_biomas_geom ON biomas USING gist (geom);

CREATE TABLE municipios (
    id serial PRIMARY KEY,
    geom geometry(MultiPolygon,4674),
    cd_mun varchar(7),
    nm_mun varchar(100),
    cd_rgi varchar(6),
    nm_rgi varchar(100),
    cd_rgint varchar(4),
    nm_rgint varchar(100),
    cd_uf varchar(2),
    nm_uf varchar(50),
    sigla_uf varchar(2),
    cd_regiao varchar(1),
    nm_regiao varchar(20),
    sigla_rg varchar(2),
    cd_concurb varchar(7),
    nm_concurb varchar(100),
    area_km2 double precision
);
CREATE INDEX sidx_municipios_geom ON municipios USING gist (geom);

CREATE TABLE focos_incendios (
    id serial PRIMARY KEY,
    geom geometry(Point,4674),
    datahora varchar(80),
    satelite varchar(100),
    pais varchar(100),
    estado varchar(100),
    municipio varchar(100),
    bioma varchar(100),
    diasemchuv integer,
    precipitac numeric,
    riscofogo numeric,
    frp numeric,
    latitude numeric,
    longitude numeric
);
CREATE INDEX sidx_focos_incendios_geom ON focos_incendios USING gist (geom);

CREATE TABLE focos_municipios (
    id serial PRIMARY KEY,
    geom geometry(MultiPolygon,4674),
    cd_mun varchar(7),
    nm_mun varchar(100),
    cd_rgi varchar(6),
    nm_rgi varchar(100),
    cd_rgint varchar(4),
    nm_rgint varchar(100),
    cd_uf varchar(2),
    nm_uf varchar(50),
    sigla_uf varchar(2),
    cd_regiao varchar(1),
    nm_regiao varchar(20),
    sigla_rg varchar(2),
    cd_concurb varchar(7),
    nm_concurb varchar(100),
    area_km2 double precision,
    numpoints double precision
);
CREATE INDEX sidx_focos_municipios_geom ON focos_municipios USING gist (geom);

CREATE TABLE uc_federais (
    id serial PRIMARY KEY,
    geom geometry(MultiPolygon,4674),
    nome_uc varchar(254),
    categoria varchar(254),
    grupo varchar(254),
    esfera varchar(254)
);
CREATE INDEX sidx_uc_federais_geom ON uc_federais USING gist (geom);

CREATE TABLE uc_estaduais (
    id serial PRIMARY KEY,
    geom geometry(MultiPolygon,4674),
    nome_uc varchar(254),
    categoria varchar(254),
    grupo varchar(254),
    esfera varchar(254)
);
CREATE INDEX sidx_uc_estaduais_geom ON uc_estaduais USING gist (geom);

CREATE TABLE uc_municipais (
    id serial PRIMARY KEY,
    geom geometry(MultiPolygon,4674),
    nome_uc varchar(254),
    categoria varchar(254),
    grupo varchar(254),
    esfera varchar(254)
);
CREATE INDEX sidx_uc_municipais_geom ON uc_municipais USING gist (geom);
