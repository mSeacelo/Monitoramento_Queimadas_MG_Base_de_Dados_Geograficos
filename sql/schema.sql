-- Estrutura do banco coletas (referência). Para criar com os dados, restaure dados/backup (sql/dados.md).

CREATE DATABASE coletas;
-- conectado ao banco coletas:
CREATE EXTENSION postgis;

CREATE TABLE public.biomas (
    id integer NOT NULL,
    geom public.geometry(MultiPolygon,4674),
    cd_bioma character varying(1),
    nm_bioma character varying(100)
);

CREATE SEQUENCE public.biomas_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.biomas_id_seq OWNED BY public.biomas.id;

ALTER TABLE ONLY public.biomas ALTER COLUMN id SET DEFAULT nextval('public.biomas_id_seq'::regclass);

ALTER TABLE ONLY public.biomas
    ADD CONSTRAINT biomas_pkey PRIMARY KEY (id);

CREATE INDEX sidx_biomas_geom ON public.biomas USING gist (geom);

CREATE TABLE public.municipios (
    id integer NOT NULL,
    geom public.geometry(MultiPolygon,4674),
    cd_mun character varying(7),
    nm_mun character varying(100),
    cd_rgi character varying(6),
    nm_rgi character varying(100),
    cd_rgint character varying(4),
    nm_rgint character varying(100),
    cd_uf character varying(2),
    nm_uf character varying(50),
    sigla_uf character varying(2),
    cd_regiao character varying(1),
    nm_regiao character varying(20),
    sigla_rg character varying(2),
    cd_concurb character varying(7),
    nm_concurb character varying(100),
    area_km2 double precision
);

CREATE SEQUENCE public.municipios_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.municipios_id_seq OWNED BY public.municipios.id;

ALTER TABLE ONLY public.municipios ALTER COLUMN id SET DEFAULT nextval('public.municipios_id_seq'::regclass);

ALTER TABLE ONLY public.municipios
    ADD CONSTRAINT municipios_pkey PRIMARY KEY (id);

CREATE INDEX sidx_municipios_geom ON public.municipios USING gist (geom);

CREATE TABLE public.focos_incendios (
    id integer NOT NULL,
    geom public.geometry(Point,4674),
    datahora character varying(80),
    satelite character varying(100),
    pais character varying(100),
    estado character varying(100),
    municipio character varying(100),
    bioma character varying(100),
    diasemchuv integer,
    precipitac numeric,
    riscofogo numeric,
    frp numeric,
    latitude numeric,
    longitude numeric,
    bioma_id integer,
    municipio_id integer
);

CREATE SEQUENCE public.focos_incendios_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.focos_incendios_id_seq OWNED BY public.focos_incendios.id;

ALTER TABLE ONLY public.focos_incendios ALTER COLUMN id SET DEFAULT nextval('public.focos_incendios_id_seq'::regclass);

ALTER TABLE ONLY public.focos_incendios
    ADD CONSTRAINT focos_incendios_pkey PRIMARY KEY (id);

CREATE INDEX sidx_focos_incendios_geom ON public.focos_incendios USING gist (geom);

CREATE INDEX idx_focos_incendios_bioma_id ON public.focos_incendios USING btree (bioma_id);

CREATE INDEX idx_focos_incendios_municipio_id ON public.focos_incendios USING btree (municipio_id);

ALTER TABLE ONLY public.focos_incendios
    ADD CONSTRAINT fk_focos_bioma FOREIGN KEY (bioma_id) REFERENCES public.biomas (id);

ALTER TABLE ONLY public.focos_incendios
    ADD CONSTRAINT fk_focos_municipio FOREIGN KEY (municipio_id) REFERENCES public.municipios (id);

CREATE TABLE public.focos_municipios (
    id integer NOT NULL,
    geom public.geometry(MultiPolygon,4674),
    cd_mun character varying(7),
    nm_mun character varying(100),
    cd_rgi character varying(6),
    nm_rgi character varying(100),
    cd_rgint character varying(4),
    nm_rgint character varying(100),
    cd_uf character varying(2),
    nm_uf character varying(50),
    sigla_uf character varying(2),
    cd_regiao character varying(1),
    nm_regiao character varying(20),
    sigla_rg character varying(2),
    cd_concurb character varying(7),
    nm_concurb character varying(100),
    area_km2 double precision,
    numpoints double precision
);

CREATE SEQUENCE public.focos_municipios_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.focos_municipios_id_seq OWNED BY public.focos_municipios.id;

ALTER TABLE ONLY public.focos_municipios ALTER COLUMN id SET DEFAULT nextval('public.focos_municipios_id_seq'::regclass);

ALTER TABLE ONLY public.focos_municipios
    ADD CONSTRAINT focos_municipios_pkey PRIMARY KEY (id);

CREATE INDEX sidx_focos_municipios_geom ON public.focos_municipios USING gist (geom);

CREATE TABLE public.uc_federais (
    id integer NOT NULL,
    geom public.geometry(MultiPolygon,4674),
    docleg_id character varying(254),
    uc_id character varying(254),
    cd_cnuc character varying(254),
    wdpa_pid character varying(254),
    nome_uc character varying(254),
    cria_ano character varying(254),
    cria_ato character varying(254),
    outro_ato character varying(254),
    pl_manejo character varying(254),
    co_gestor character varying(254),
    quali_pol character varying(254),
    ppgr character varying(254),
    ha_total character varying(254),
    ha_ato character varying(254),
    esfera character varying(254),
    uf character varying(254),
    municipio character varying(254),
    org_gestor character varying(254),
    grupo character varying(254),
    categoria character varying(254),
    cat_iucn character varying(254),
    amazonia character varying(254),
    caatinga character varying(254),
    cerrado character varying(254),
    matlantica character varying(254),
    pampa character varying(254),
    pantanal character varying(254),
    marinho character varying(254),
    situacao character varying(254),
    limite character varying(254)
);

ALTER TABLE ONLY public.uc_federais
    ADD CONSTRAINT uc_federais_pkey PRIMARY KEY (id);

CREATE INDEX sidx_uc_federais_geom ON public.uc_federais USING gist (geom);

CREATE TABLE public.uc_estaduais (
    id integer NOT NULL,
    geom public.geometry(MultiPolygon,4674),
    nome_uc character varying(254),
    categoria character varying(254),
    grupo character varying(254),
    ato_legal character varying(254),
    area_ofic numeric,
    area_geo numeric,
    municipios character varying(254),
    bioma character varying(254),
    esfera character varying(254),
    reg_ief character varying(254),
    id_uc character varying(254),
    v_atual character varying(254)
);

ALTER TABLE ONLY public.uc_estaduais
    ADD CONSTRAINT uc_estaduais_pkey PRIMARY KEY (id);

CREATE INDEX sidx_uc_estaduais_geom ON public.uc_estaduais USING gist (geom);

CREATE TABLE public.uc_municipais (
    id integer NOT NULL,
    geom public.geometry(MultiPolygon,4674),
    nome_uc character varying(254),
    categoria character varying(254),
    grupo character varying(254),
    ato_legal character varying(254),
    area_ofic numeric,
    area_geo numeric,
    municipios character varying(254),
    bioma character varying(254),
    esfera character varying(254),
    reg_ief character varying(254),
    id_uc character varying(254),
    v_atual character varying(254)
);

CREATE SEQUENCE public.uc_municipais_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.uc_municipais_id_seq OWNED BY public.uc_municipais.id;

ALTER TABLE ONLY public.uc_municipais ALTER COLUMN id SET DEFAULT nextval('public.uc_municipais_id_seq'::regclass);

ALTER TABLE ONLY public.uc_municipais
    ADD CONSTRAINT uc_municipais_pkey PRIMARY KEY (id);

CREATE INDEX sidx_uc_municipais_geom ON public.uc_municipais USING gist (geom);
