package com.bancodados.queimadas.detalhe;

import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.bancodados.queimadas.filtro.FiltroConsulta;
import com.bancodados.queimadas.filtro.FiltroSql;
import com.bancodados.queimadas.filtro.FocosPorMunicipio;
import com.bancodados.queimadas.filtro.UcSql;
import com.bancodados.queimadas.filtro.Vinculos;

@Repository
public class DetalheRepository {

	private final JdbcClient jdbc;

	public DetalheRepository(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	private record Uc(String id, String nome, String esfera, String grupo, String categoria) {
	}

	/** Do filtro, só o mês é considerado. A série cobre todo o período. */
	public Optional<DetalheUc> uc(String id, FiltroConsulta filtro, int bufferKm) {
		return jdbc.sql("SELECT id, nome, esfera, grupo, categoria FROM " + UcSql.TODAS + " u WHERE id = :id")
				.param("id", id)
				.query(Uc.class)
				.optional()
				.map(u -> new DetalheUc(u.id(), u.nome(), u.esfera(), u.grupo(), u.categoria(),
						focosNaUc(id, filtro), bufferKm == 0 ? null : focosNoEntorno(id, filtro, bufferKm),
						municipiosDaUc(id, filtro), serieDaUc(id)));
	}

	/** O filtro deve trazer a cidade em {@code municipioId}. */
	public Optional<DetalheMunicipio> municipio(FiltroConsulta filtro) {
		int id = filtro.municipioId();
		return jdbc.sql("SELECT nm_mun FROM municipios WHERE id = :id")
				.param("id", id)
				.query(String.class)
				.optional()
				.map(nome -> new DetalheMunicipio(id, nome, focosDoMunicipio(filtro), ucsDoMunicipio(filtro),
						serieDoMunicipio(id)));
	}

	private long focosNaUc(String id, FiltroConsulta filtro) {
		MapSqlParameterSource p = new MapSqlParameterSource("id", id);
		String sql = """
				SELECT count(*)
				  FROM %s u
				  JOIN %s
				  JOIN focos_incendios f ON f.id = fu.foco_id
				 WHERE u.id = :id AND %s
				""".formatted(UcSql.TODAS, Vinculos.focoUc("fu", "u"), FiltroSql.focos(filtro, "f", p));
		return jdbc.sql(sql).paramSource(p).query(Long.class).single();
	}

	/** Focos fora da UC a até {@code bufferKm} do limite. */
	private long focosNoEntorno(String id, FiltroConsulta filtro, int bufferKm) {
		MapSqlParameterSource p = new MapSqlParameterSource("id", id);
		// pré-filtro em graus (usa o GiST): em MG 1 grau > 100 km, então a caixa cobre todo o buffer
		p.addValue("graus", bufferKm / 100.0);
		p.addValue("metros", bufferKm * 1000.0);
		String sql = """
				SELECT count(*)
				  FROM focos_incendios f, %s u
				 WHERE u.id = :id AND %s
				   AND f.geom && ST_Expand(u.geom, :graus)
				   AND ST_DWithin(f.geom::geography, u.geom::geography, :metros)
				   AND NOT ST_Intersects(f.geom, u.geom)
				""".formatted(UcSql.TODAS, FiltroSql.focos(filtro, "f", p));
		return jdbc.sql(sql).paramSource(p).query(Long.class).single();
	}

	private List<ItemRelacionado> municipiosDaUc(String id, FiltroConsulta filtro) {
		MapSqlParameterSource p = new MapSqlParameterSource("id", id);
		String sql = FocosPorMunicipio.sql(filtro, p, "m.id::text AS id, m.nm_mun AS nome, 'Cidade' AS esfera",
				"JOIN " + UcSql.TODAS + " u ON u.id = :id JOIN " + Vinculos.municipioUc("mu", "u")
						+ " AND mu.municipio_id = m.id")
				+ " ORDER BY focos DESC, nome";
		return jdbc.sql(sql).paramSource(p).query(ItemRelacionado.class).list();
	}

	private List<PontoSerie> serieDaUc(String id) {
		MapSqlParameterSource p = new MapSqlParameterSource("id", id);
		FiltroConsulta todoPeriodo = FiltroConsulta.de(null, null, null, null);
		String sql = """
				SELECT %s AS mes, count(*) AS focos
				  FROM %s u
				  JOIN %s
				  JOIN focos_incendios f ON f.id = fu.foco_id
				 WHERE u.id = :id AND %s
				 GROUP BY 1
				 ORDER BY 1
				""".formatted(FiltroSql.mesDoFoco("f"), UcSql.TODAS, Vinculos.focoUc("fu", "u"),
				FiltroSql.focos(todoPeriodo, "f", p));
		return jdbc.sql(sql).paramSource(p).query(PontoSerie.class).list();
	}

	private long focosDoMunicipio(FiltroConsulta filtro) {
		MapSqlParameterSource p = new MapSqlParameterSource();
		String sql = "SELECT count(*) FROM focos_incendios f WHERE " + FiltroSql.focos(filtro, "f", p);
		return jdbc.sql(sql).paramSource(p).query(Long.class).single();
	}

	private List<ItemRelacionado> ucsDoMunicipio(FiltroConsulta filtro) {
		MapSqlParameterSource p = new MapSqlParameterSource("municipioId", filtro.municipioId());
		// as condições dos focos (inclusive a cidade) ficam no ON para manter UCs com zero focos
		String sql = """
				SELECT u.id, u.nome, u.esfera, count(f.id) AS focos
				  FROM %s u
				  JOIN %s AND mu.municipio_id = :municipioId
				  LEFT JOIN %s
				  LEFT JOIN focos_incendios f ON f.id = fu.foco_id AND %s
				 WHERE %s
				 GROUP BY u.id, u.nome, u.esfera
				 ORDER BY focos DESC, nome
				""".formatted(UcSql.TODAS, Vinculos.municipioUc("mu", "u"), Vinculos.focoUc("fu", "u"),
				FiltroSql.focos(filtro, "f", p), FiltroSql.ucs(filtro, "u", p, false));
		return jdbc.sql(sql).paramSource(p).query(ItemRelacionado.class).list();
	}

	private List<PontoSerie> serieDoMunicipio(int id) {
		MapSqlParameterSource p = new MapSqlParameterSource();
		FiltroConsulta cidade = FiltroConsulta.de(null, id, null, null);
		String sql = "SELECT " + FiltroSql.mesDoFoco("f") + " AS mes, count(*) AS focos FROM focos_incendios f WHERE "
				+ FiltroSql.focos(cidade, "f", p) + " GROUP BY 1 ORDER BY 1";
		return jdbc.sql(sql).paramSource(p).query(PontoSerie.class).list();
	}

}
