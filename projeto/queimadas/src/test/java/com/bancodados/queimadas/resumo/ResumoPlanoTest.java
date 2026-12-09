package com.bancodados.queimadas.resumo;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.JdbcClient;

import com.bancodados.queimadas.PostgisTestBase;
import com.bancodados.queimadas.filtro.FiltroConsulta;

class ResumoPlanoTest extends PostgisTestBase {

	@Autowired
	private JdbcClient jdbc;

	@Test
	void focosEUcsNaoSaoMaterializadosParaAJuncaoUsarOsIndicesEspaciais() {
		MapSqlParameterSource p = new MapSqlParameterSource();
		String sql = ResumoRepository.sql(FiltroConsulta.de(null, null, null, null), p);

		String plano = String.join("\n", jdbc.sql("EXPLAIN " + sql).paramSource(p).query(String.class).list());

		// com os dados reais (104 mil focos) a materialização leva a consulta de 0,5 s a vários minutos
		assertThat(plano).doesNotContainPattern("CTE (f|u)\\b").doesNotContainPattern("CTE Scan on (f|u)\\b");
	}

}
