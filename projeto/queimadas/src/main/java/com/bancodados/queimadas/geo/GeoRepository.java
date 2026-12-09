package com.bancodados.queimadas.geo;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.bancodados.queimadas.filtro.FiltroConsulta;
import com.bancodados.queimadas.filtro.FiltroSql;
import com.bancodados.queimadas.filtro.UcSql;

@Repository
public class GeoRepository {

	private static final String ENVELOPE_INICIO = """
			SELECT json_build_object('type','FeatureCollection',
			       'features', coalesce(json_agg(ST_AsGeoJSON(t.*, 'geom', CAST(:casas AS int))::json), '[]'::json))::text
			FROM (
			""";

	private static final String ENVELOPE_FIM = "\n) t";

	private final JdbcClient jdbc;

	/** Os limites não mudam e a simplificação leva segundos: calcula uma vez por execução. */
	private volatile String municipiosCache;

	public GeoRepository(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	public String municipios() {
		String cache = municipiosCache;
		if (cache == null) {
			synchronized (this) {
				cache = municipiosCache;
				if (cache == null) {
					// uma falha lança exceção antes da atribuição, e a próxima chamada tenta de novo
					municipiosCache = cache = consultarMunicipios();
				}
			}
		}
		return cache;
	}

	private String consultarMunicipios() {
		String sql = ENVELOPE_INICIO + """
				SELECT m.id, m.nm_mun AS nome,
				       ST_SimplifyPreserveTopology(m.geom, 0.002) AS geom
				FROM municipios m
				ORDER BY m.id""" + ENVELOPE_FIM;
		return jdbc.sql(sql).param("casas", 5).query(String.class).single();
	}

	public String ucs() {
		String sql = ENVELOPE_INICIO + """
				SELECT u.id, u.nome, u.esfera, u.grupo, u.categoria,
				       ST_SimplifyPreserveTopology(u.geom, 0.0005) AS geom
				FROM %s u
				ORDER BY u.id""".formatted(UcSql.TODAS) + ENVELOPE_FIM;
		return jdbc.sql(sql).param("casas", 5).query(String.class).single();
	}

	public String focos(FiltroConsulta filtro) {
		MapSqlParameterSource p = new MapSqlParameterSource();
		String where = FiltroSql.focos(filtro, "f", p);
		p.addValue("casas", 4);
		String sql = ENVELOPE_INICIO + """
				SELECT f.id, m.id AS "municipioId",
				       %s AS mes, f.geom
				FROM focos_incendios f
				JOIN municipios m ON ST_Intersects(f.geom, m.geom)
				WHERE %s
				ORDER BY f.id""".formatted(FiltroSql.mesDoFoco("f"), where) + ENVELOPE_FIM;
		return jdbc.sql(sql).paramSource(p).query(String.class).single();
	}

}
