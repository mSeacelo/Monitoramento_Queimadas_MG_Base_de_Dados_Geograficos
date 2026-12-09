INSERT INTO biomas (id, cd_bioma, nm_bioma, geom) VALUES
 (1, '1', 'Cerrado', ST_Multi(ST_GeomFromText('POLYGON((-45 -20,-43.5 -20,-43.5 -19,-45 -19,-45 -20))', 4674))),
 (2, '2', 'Mata Atlântica', ST_Multi(ST_GeomFromText('POLYGON((-43.5 -20,-43 -20,-43 -19,-43.5 -19,-43.5 -20))', 4674)));
SELECT setval('biomas_id_seq', 2);

INSERT INTO municipios (id, cd_mun, nm_mun, geom) VALUES
 (1, '3100001', 'Alfa', ST_Multi(ST_GeomFromText('POLYGON((-45 -20,-44 -20,-44 -19,-45 -19,-45 -20))', 4674))),
 (2, '3100002', 'Unaí', ST_Multi(ST_GeomFromText('POLYGON((-44 -20,-43 -20,-43 -19,-44 -19,-44 -20))', 4674)));
SELECT setval('municipios_id_seq', 2);

INSERT INTO uc_federais (id, nome_uc, grupo, esfera, categoria, geom) VALUES
 (1, 'Parque Nacional Teste', 'Proteção Integral', 'Federal', 'Parque Nacional',
  ST_Multi(ST_GeomFromText('POLYGON((-44.8 -19.8,-44.6 -19.8,-44.6 -19.6,-44.8 -19.6,-44.8 -19.8))', 4674)));
INSERT INTO uc_estaduais (id, nome_uc, grupo, esfera, categoria, geom) VALUES
 (1, 'APA Estadual Divisa', 'Uso Sustentavel', 'Estadual', 'APA',
  ST_Multi(ST_GeomFromText('POLYGON((-44.1 -19.5,-43.9 -19.5,-43.9 -19.4,-44.1 -19.4,-44.1 -19.5))', 4674))),
 (2, 'Parque Estadual Sobreposto', 'Protecao Integral', 'Estadual', 'Parque Estadual',
  ST_Multi(ST_GeomFromText('POLYGON((-44.75 -19.75,-44.65 -19.75,-44.65 -19.65,-44.75 -19.65,-44.75 -19.75))', 4674)));
INSERT INTO uc_municipais (id, nome_uc, grupo, esfera, categoria, geom) VALUES
 (1, 'Refúgio Municipal Laço', 'Uso sustentável', 'Municipal', 'Refúgio',
  ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_GeomFromText('POLYGON((-43.6 -19.6,-43.4 -19.4,-43.4 -19.6,-43.6 -19.4,-43.6 -19.6))', 4674)), 3)));

INSERT INTO focos_incendios (id, geom, datahora) VALUES
 (1, ST_SetSRID(ST_MakePoint(-44.70, -19.70), 4674), '2026/08/10 14:00:00'),
 (2, ST_SetSRID(ST_MakePoint(-44.62, -19.62), 4674), '2026/08/11 14:00:00'),
 (3, ST_SetSRID(ST_MakePoint(-44.70, -19.70), 4674), '2026/09/01 10:00:00'),
 (4, ST_SetSRID(ST_MakePoint(-44.58, -19.70), 4674), '2026/08/12 10:00:00'),
 (5, ST_SetSRID(ST_MakePoint(-43.95, -19.45), 4674), '2026/09/05 10:00:00'),
 (6, ST_SetSRID(ST_MakePoint(-43.20, -19.20), 4674), '2026/08/20 10:00:00'),
 (7, ST_SetSRID(ST_MakePoint(-43.30, -19.30), 4674), '2026/08/21 10:00:00'),
 (9, ST_SetSRID(ST_MakePoint(-43.55, -19.50), 4674), '2026/08/23 10:00:00');
SELECT setval('focos_incendios_id_seq', 9);

-- total de focos por município, como calculado no QGIS
INSERT INTO focos_municipios (id, nm_mun, numpoints) VALUES (1, 'Alfa', 4), (2, 'Unaí', 4);
