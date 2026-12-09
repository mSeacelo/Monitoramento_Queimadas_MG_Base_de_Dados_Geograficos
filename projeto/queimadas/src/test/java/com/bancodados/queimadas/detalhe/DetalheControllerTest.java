package com.bancodados.queimadas.detalhe;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.ResultActions;

import com.bancodados.queimadas.PostgisTestBase;

// JsonCompareMode.STRICT também confere a ordem das listas
class DetalheControllerTest extends PostgisTestBase {

	private static final String SERIE_FEDERAL = """
			[{"mes":"2026-08","focos":2},{"mes":"2026-09","focos":1}]""";

	@Test
	void ucComEntorno() throws Exception {
		// o foco 4 fica a ~2,1 km do limite: entra no buffer de 3 km
		verificar("/api/ucs/federal-1?buffer=3", ucFederal(3, "1", 4));
		verificar("/api/ucs/federal-1?buffer=10", ucFederal(3, "1", 4));
	}

	@Test
	void ucSemBufferNaoCalculaEntorno() throws Exception {
		verificar("/api/ucs/federal-1?buffer=0", ucFederal(3, "null", 4));
		verificar("/api/ucs/federal-1", ucFederal(3, "null", 4));
	}

	@Test
	void ucPorMesNaoAlteraSerie() throws Exception {
		verificar("/api/ucs/federal-1?mes=2026-09&buffer=3", ucFederal(1, "0", 1));
	}

	@Test
	void ucComGeometriaCorrigida() throws Exception {
		mvc.perform(get("/api/ucs/municipal-1")).andExpect(status().isOk()).andExpect(jsonPath("$.focos").value(1));
	}

	@Test
	void ucEmDuasCidadesOrdenaPorNomeNoEmpate() throws Exception {
		verificar("/api/ucs/estadual-1", """
				{"id":"estadual-1","nome":"APA Estadual Divisa","esfera":"Estadual","grupo":"Uso Sustentável",
				 "categoria":"APA","focos":1,"focosEntorno":null,
				 "municipios":[{"id":"1","nome":"Alfa","esfera":"Cidade","focos":4},
				               {"id":"2","nome":"Unaí","esfera":"Cidade","focos":4}],
				 "serie":[{"mes":"2026-09","focos":1}]}""");
	}

	@Test
	void ucInvalidaOuInexistente() throws Exception {
		erro("/api/ucs/foo", 400);
		erro("/api/ucs/federal-1x", 400);
		erro("/api/ucs/federal-999", 404);
		erro("/api/ucs/federal-1?buffer=7", 400);
		erro("/api/ucs/federal-1?buffer=x", 400);
		erro("/api/ucs/federal-1?mes=x", 400);
	}

	@Test
	void municipio() throws Exception {
		verificar("/api/municipios/2", """
				{"id":2,"nome":"Unaí","focos":4,
				 "ucs":[{"id":"estadual-1","nome":"APA Estadual Divisa","esfera":"Estadual","focos":1},
				        {"id":"municipal-1","nome":"Refúgio Municipal Laço","esfera":"Municipal","focos":1}],
				 "serie":[{"mes":"2026-08","focos":3},{"mes":"2026-09","focos":1}]}""");
	}

	@Test
	void municipioContaSoFocosDaCidadeEMantemUcSemFoco() throws Exception {
		// o foco 5 está na estadual-1, mas pertence a Unaí
		verificar("/api/municipios/1", """
				{"id":1,"nome":"Alfa","focos":4,
				 "ucs":[{"id":"federal-1","nome":"Parque Nacional Teste","esfera":"Federal","focos":3},
				        {"id":"estadual-2","nome":"Parque Estadual Sobreposto","esfera":"Estadual","focos":2},
				        {"id":"estadual-1","nome":"APA Estadual Divisa","esfera":"Estadual","focos":0}],
				 "serie":[{"mes":"2026-08","focos":3},{"mes":"2026-09","focos":1}]}""");
	}

	@Test
	void municipioPorMesEFiltrosDeUc() throws Exception {
		verificar("/api/municipios/1?mes=2026-09&esferas=estadual&grupo=protecao-integral", """
				{"id":1,"nome":"Alfa","focos":1,
				 "ucs":[{"id":"estadual-2","nome":"Parque Estadual Sobreposto","esfera":"Estadual","focos":1}],
				 "serie":[{"mes":"2026-08","focos":3},{"mes":"2026-09","focos":1}]}""");
		verificar("/api/municipios/2?mes=2020-01&esferas=", """
				{"id":2,"nome":"Unaí","focos":0,"ucs":[],
				 "serie":[{"mes":"2026-08","focos":3},{"mes":"2026-09","focos":1}]}""");
	}

	@Test
	void municipioInvalidoOuInexistente() throws Exception {
		erro("/api/municipios/999", 404);
		erro("/api/municipios/abc", 400);
		erro("/api/municipios/1?grupo=x", 400);
	}

	private static String ucFederal(int focos, String entorno, int focosCidade) {
		return """
				{"id":"federal-1","nome":"Parque Nacional Teste","esfera":"Federal","grupo":"Proteção Integral",
				 "categoria":"Parque Nacional","focos":%d,"focosEntorno":%s,
				 "municipios":[{"id":"1","nome":"Alfa","esfera":"Cidade","focos":%d}],
				 "serie":%s}""".formatted(focos, entorno, focosCidade, SERIE_FEDERAL);
	}

	private ResultActions verificar(String url, String json) throws Exception {
		return mvc.perform(get(url)).andExpect(status().isOk())
				.andExpect(content().json(json, JsonCompareMode.STRICT));
	}

	private void erro(String url, int codigo) throws Exception {
		mvc.perform(get(url)).andExpect(status().is(codigo)).andExpect(jsonPath("$.erro").exists());
	}

}
