package com.bancodados.queimadas.resumo;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.bancodados.queimadas.filtro.FiltroConsulta;
import com.bancodados.queimadas.filtro.FiltroSql;
import com.bancodados.queimadas.filtro.UcSql;

@Repository
public class ResumoRepository {

	private final JdbcClient jdbc;

	public ResumoRepository(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	public Resumo consultar(FiltroConsulta filtro) {
		MapSqlParameterSource p = new MapSqlParameterSource();
		return jdbc.sql(sql(filtro, p)).paramSource(p).query((rs, linha) -> mapear(rs)).single();
	}

	static String sql(FiltroConsulta filtro, MapSqlParameterSource p) {
		// UCs se sobrepõem: as contagens usam focos distintos.
		// NOT MATERIALIZED: f e u são lidas duas vezes e, materializadas, a junção perde os índices GiST
		return """
				WITH f AS NOT MATERIALIZED (SELECT id, geom FROM focos_incendios f WHERE %s),
				     u AS NOT MATERIALIZED (SELECT id, esfera, geom FROM %s u WHERE %s),
				     fu AS (SELECT DISTINCT f.id, u.esfera FROM f JOIN u ON ST_Intersects(f.geom, u.geom))
				SELECT (SELECT count(*) FROM f)                                       AS total,
				       (SELECT count(DISTINCT id) FROM fu)                           AS em_ucs,
				       (SELECT count(*) FROM u)                                       AS ucs,
				       (SELECT count(DISTINCT id) FROM fu WHERE esfera='Federal')    AS fed,
				       (SELECT count(DISTINCT id) FROM fu WHERE esfera='Estadual')   AS est,
				       (SELECT count(DISTINCT id) FROM fu WHERE esfera='Municipal')  AS mun
				""".formatted(FiltroSql.focos(filtro, "f", p), UcSql.TODAS, FiltroSql.ucs(filtro, "u", p, true));
	}

	private static Resumo mapear(ResultSet rs) throws SQLException {
		long total = rs.getLong("total");
		long emUcs = rs.getLong("em_ucs");
		Map<String, Long> porEsfera = new LinkedHashMap<>();
		porEsfera.put("Federal", rs.getLong("fed"));
		porEsfera.put("Estadual", rs.getLong("est"));
		porEsfera.put("Municipal", rs.getLong("mun"));
		return new Resumo(total, emUcs, percentual(emUcs, total), rs.getLong("ucs"), porEsfera);
	}

	private static double percentual(long parte, long total) {
		if (total == 0) {
			return 0;
		}
		return BigDecimal.valueOf(parte * 100).divide(BigDecimal.valueOf(total), 1, RoundingMode.HALF_UP).doubleValue();
	}

}
