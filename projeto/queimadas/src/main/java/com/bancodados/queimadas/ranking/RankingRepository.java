package com.bancodados.queimadas.ranking;

import java.util.List;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.bancodados.queimadas.filtro.FiltroConsulta;
import com.bancodados.queimadas.filtro.FiltroSql;
import com.bancodados.queimadas.filtro.FocosPorMunicipio;
import com.bancodados.queimadas.filtro.UcSql;
import com.bancodados.queimadas.filtro.Vinculos;

@Repository
public class RankingRepository {

	private final JdbcClient jdbc;

	public RankingRepository(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	/** Todos os municípios, inclusive os sem foco (o frontend usa a lista no coroplético). */
	public List<RankingMunicipio> municipios(FiltroConsulta filtro) {
		MapSqlParameterSource p = new MapSqlParameterSource();
		String temUc = "EXISTS (SELECT 1 FROM " + UcSql.TODAS + " u JOIN " + Vinculos.municipioUc("mu", "u")
				+ " WHERE mu.municipio_id = m.id AND " + FiltroSql.ucs(filtro, "u", p, false) + ")";
		String sql = FocosPorMunicipio.sql(filtro, p, "m.id AS id, m.nm_mun AS nome, " + temUc + " AS tem_uc", "")
				+ " ORDER BY focos DESC, nome, m.id";
		return jdbc.sql(sql).paramSource(p).query(RankingMunicipio.class).list();
	}

	public List<RankingUc> ucs(FiltroConsulta filtro) {
		MapSqlParameterSource p = new MapSqlParameterSource();
		// as condições dos focos ficam no ON para manter UCs com zero focos
		String sql = """
				SELECT u.id, u.nome, u.esfera, u.grupo, count(f.id) AS focos
				  FROM %s u
				  LEFT JOIN %s
				  LEFT JOIN focos_incendios f ON f.id = fu.foco_id AND %s
				 WHERE %s
				 GROUP BY u.id, u.nome, u.esfera, u.grupo
				 ORDER BY focos DESC, nome, u.id
				""".formatted(UcSql.TODAS, Vinculos.focoUc("fu", "u"), FiltroSql.focos(filtro, "f", p),
				FiltroSql.ucs(filtro, "u", p, true));
		return jdbc.sql(sql).paramSource(p).query(RankingUc.class).list();
	}

	/** Todos os biomas, inclusive os sem foco, com os focos vinculados a cada um (focos_incendios.bioma_id). */
	public List<RankingBioma> biomas(FiltroConsulta filtro) {
		MapSqlParameterSource p = new MapSqlParameterSource();
		// as condições dos focos ficam no ON para manter biomas com zero focos
		String sql = """
				SELECT b.id, b.nm_bioma AS nome, count(f.id) AS focos
				  FROM biomas b
				  LEFT JOIN focos_incendios f ON f.bioma_id = b.id AND %s
				 GROUP BY b.id, b.nm_bioma
				 ORDER BY focos DESC, nome, b.id
				""".formatted(FiltroSql.focos(filtro, "f", p));
		return jdbc.sql(sql).paramSource(p).query(RankingBioma.class).list();
	}

}
