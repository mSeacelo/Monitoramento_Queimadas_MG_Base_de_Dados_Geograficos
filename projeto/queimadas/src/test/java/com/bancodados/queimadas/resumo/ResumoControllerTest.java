package com.bancodados.queimadas.resumo;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

import com.bancodados.queimadas.PostgisTestBase;

class ResumoControllerTest extends PostgisTestBase {

	@Test
	void resumoContaFocosDistintos() throws Exception {
		verificar("/api/resumo", 8, 5, 62.5, 4, 3, 3, 1)
				// ordem das chaves faz parte do contrato
				.andExpect(content().string(Matchers
						.containsString("\"focosEmUcsPorEsfera\":{\"Federal\":3,\"Estadual\":3,\"Municipal\":1}")));
	}

	@Test
	void resumoPorMes() throws Exception {
		verificar("/api/resumo?mes=2026-08", 6, 3, 50.0, 4, 2, 1, 1);
	}

	@Test
	void resumoSoFederal() throws Exception {
		verificar("/api/resumo?esferas=federal", 8, 3, 37.5, 1, 3, 0, 0);
	}

	@Test
	void resumoSemEsferas() throws Exception {
		verificar("/api/resumo?esferas=", 8, 0, 0.0, 0, 0, 0, 0);
	}

	@Test
	void resumoPorCidade() throws Exception {
		verificar("/api/resumo?municipio=2", 4, 2, 50.0, 2, 0, 1, 1);
	}

	@Test
	void resumoGrupoNormalizado() throws Exception {
		verificar("/api/resumo?grupo=uso-sustentavel", 8, 2, 25.0, 2, 0, 1, 1);
	}

	@Test
	void resumoArredondaPercentualParaUmaCasa() throws Exception {
		verificar("/api/resumo?mes=2026-08&municipio=1", 3, 2, 66.7, 3, 2, 1, 0);
	}

	@Test
	void resumoSemFocosTemPercentualZero() throws Exception {
		verificar("/api/resumo?mes=2020-01", 0, 0, 0.0, 4, 0, 0, 0);
	}

	private ResultActions verificar(String url, int total, int emUcs, double percentual, int ucs, int federal,
			int estadual, int municipal) throws Exception {
		return mvc.perform(get(url)).andExpect(status().isOk())
				.andExpect(jsonPath("$.totalFocos").value(total))
				.andExpect(jsonPath("$.focosEmUcs").value(emUcs))
				.andExpect(jsonPath("$.percentualEmUcs").value(percentual))
				.andExpect(jsonPath("$.ucsExibidas").value(ucs))
				.andExpect(jsonPath("$.focosEmUcsPorEsfera.length()").value(3))
				.andExpect(jsonPath("$.focosEmUcsPorEsfera.Federal").value(federal))
				.andExpect(jsonPath("$.focosEmUcsPorEsfera.Estadual").value(estadual))
				.andExpect(jsonPath("$.focosEmUcsPorEsfera.Municipal").value(municipal));
	}

}
