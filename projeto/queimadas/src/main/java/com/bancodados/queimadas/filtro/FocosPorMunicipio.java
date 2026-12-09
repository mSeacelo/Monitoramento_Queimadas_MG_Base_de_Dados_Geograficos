package com.bancodados.queimadas.filtro;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;

/** Consulta "focos de cada município", comum ao ranking e ao detalhe de UC. */
public final class FocosPorMunicipio {

	private FocosPorMunicipio() {
	}

	/**
	 * Monta o SELECT sem ORDER BY, com a coluna {@code focos}; municípios sem foco aparecem com zero.
	 * Sem mês, usa o total já calculado em focos_municipios.numpoints; com mês, conta pelos focos vinculados ao município (focos_incendios.municipio_id).
	 *
	 * @param colunas colunas de {@code municipios m} além de {@code focos}
	 * @param juncao junção extra que restringe os municípios, ou vazio
	 */
	public static String sql(FiltroConsulta filtro, MapSqlParameterSource p, String colunas, String juncao) {
		if (filtro.mes() == null) {
			return "SELECT " + colunas + ", COALESCE(fm.numpoints, 0)::bigint AS focos FROM municipios m " + juncao
					+ " LEFT JOIN focos_municipios fm ON fm.id = m.id";
		}
		// só o mês: a cidade do filtro não restringe a lista
		FiltroConsulta soMes = FiltroConsulta.de(filtro.mes().toString(), null, null, null);
		// as condições ficam no ON para não descartar municípios sem foco
		return "SELECT " + colunas + ", count(f.id) AS focos FROM municipios m " + juncao
				+ " LEFT JOIN focos_incendios f ON f.municipio_id = m.id AND " + FiltroSql.focos(soMes, "f", p)
				+ " GROUP BY m.id";
	}

}
