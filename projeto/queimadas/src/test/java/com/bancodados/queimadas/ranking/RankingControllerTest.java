package com.bancodados.queimadas.ranking;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.bancodados.queimadas.PostgisTestBase;

// JsonCompareMode.STRICT também confere a ordem das listas
class RankingControllerTest extends PostgisTestBase {

	@Autowired
	private JdbcClient jdbc;

	@Test
	void municipiosSemFiltro() throws Exception {
		verificar("/api/ranking/municipios", """
				[{"id":1,"nome":"Alfa","focos":4,"temUc":true},
				 {"id":2,"nome":"Unaí","focos":4,"temUc":true}]""");
	}

	@Test
	void municipiosPorMes() throws Exception {
		verificar("/api/ranking/municipios?mes=2026-09", """
				[{"id":1,"nome":"Alfa","focos":1,"temUc":true},
				 {"id":2,"nome":"Unaí","focos":1,"temUc":true}]""");
	}

	@Test
	void municipiosTemUcRespeitaEsfera() throws Exception {
		verificar("/api/ranking/municipios?esferas=federal", """
				[{"id":1,"nome":"Alfa","focos":4,"temUc":true},
				 {"id":2,"nome":"Unaí","focos":4,"temUc":false}]""");
	}

	@Test
	void municipiosTemUcRespeitaGrupo() throws Exception {
		verificar("/api/ranking/municipios?grupo=protecao-integral", """
				[{"id":1,"nome":"Alfa","focos":4,"temUc":true},
				 {"id":2,"nome":"Unaí","focos":4,"temUc":false}]""");
	}

	@Test
	void municipiosSemEsferas() throws Exception {
		verificar("/api/ranking/municipios?esferas=", """
				[{"id":1,"nome":"Alfa","focos":4,"temUc":false},
				 {"id":2,"nome":"Unaí","focos":4,"temUc":false}]""");
	}

	@Test
	void municipiosSemFocosNoMesContinuamNaLista() throws Exception {
		verificar("/api/ranking/municipios?mes=2020-01", """
				[{"id":1,"nome":"Alfa","focos":0,"temUc":true},
				 {"id":2,"nome":"Unaí","focos":0,"temUc":true}]""");
	}

	@Test
	@Transactional // dados extras são desfeitos ao final: o banco é compartilhado entre os testes
	void municipiosOrdenadosPorFocosDepoisNome() throws Exception {
		jdbc.sql("INSERT INTO municipios (id, nm_mun) VALUES (99, 'Beta')").update();
		jdbc.sql("UPDATE focos_municipios SET numpoints = 9 WHERE id = 2")
				.update();
		verificar("/api/ranking/municipios", """
				[{"id":2,"nome":"Unaí","focos":9,"temUc":true},
				 {"id":1,"nome":"Alfa","focos":4,"temUc":true},
				 {"id":99,"nome":"Beta","focos":0,"temUc":false}]""");
	}

	@Test
	void ucsSemFiltro() throws Exception {
		verificar("/api/ranking/ucs", """
				[{"id":"federal-1","nome":"Parque Nacional Teste","esfera":"Federal","grupo":"Proteção Integral","focos":3},
				 {"id":"estadual-2","nome":"Parque Estadual Sobreposto","esfera":"Estadual","grupo":"Proteção Integral","focos":2},
				 {"id":"estadual-1","nome":"APA Estadual Divisa","esfera":"Estadual","grupo":"Uso Sustentável","focos":1},
				 {"id":"municipal-1","nome":"Refúgio Municipal Laço","esfera":"Municipal","grupo":"Uso Sustentável","focos":1}]""");
	}

	@Test
	void ucsPorCidade() throws Exception {
		verificar("/api/ranking/ucs?municipio=2", """
				[{"id":"estadual-1","nome":"APA Estadual Divisa","esfera":"Estadual","grupo":"Uso Sustentável","focos":1},
				 {"id":"municipal-1","nome":"Refúgio Municipal Laço","esfera":"Municipal","grupo":"Uso Sustentável","focos":1}]""");
	}

	@Test
	void ucsSemFocosContinuamNaLista() throws Exception {
		verificar("/api/ranking/ucs?mes=2026-09", """
				[{"id":"estadual-1","nome":"APA Estadual Divisa","esfera":"Estadual","grupo":"Uso Sustentável","focos":1},
				 {"id":"estadual-2","nome":"Parque Estadual Sobreposto","esfera":"Estadual","grupo":"Proteção Integral","focos":1},
				 {"id":"federal-1","nome":"Parque Nacional Teste","esfera":"Federal","grupo":"Proteção Integral","focos":1},
				 {"id":"municipal-1","nome":"Refúgio Municipal Laço","esfera":"Municipal","grupo":"Uso Sustentável","focos":0}]""");
	}

	@Test
	void ucsSemEsferas() throws Exception {
		verificar("/api/ranking/ucs?esferas=", "[]");
	}

	@Test
	void biomasSemFiltro() throws Exception {
		verificar("/api/ranking/biomas", """
				[{"id":1,"nome":"Cerrado","focos":6},
				 {"id":2,"nome":"Mata Atlântica","focos":2}]""");
	}

	@Test
	void biomasPorMes() throws Exception {
		verificar("/api/ranking/biomas?mes=2026-08", """
				[{"id":1,"nome":"Cerrado","focos":4},
				 {"id":2,"nome":"Mata Atlântica","focos":2}]""");
	}

	@Test
	void biomasPorCidadeMantemBiomasSemFoco() throws Exception {
		verificar("/api/ranking/biomas?municipio=1", """
				[{"id":1,"nome":"Cerrado","focos":4},
				 {"id":2,"nome":"Mata Atlântica","focos":0}]""");
	}

	@Test
	void parametroInvalidoDa400() throws Exception {
		for (String url : new String[] { "/api/ranking/municipios?mes=x", "/api/ranking/ucs?esferas=x",
				"/api/ranking/biomas?mes=x" }) {
			mvc.perform(get(url)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.erro").exists());
		}
	}

	private ResultActions verificar(String url, String json) throws Exception {
		return mvc.perform(get(url)).andExpect(status().isOk())
				.andExpect(content().json(json, JsonCompareMode.STRICT));
	}

}
