package com.bancodados.queimadas.busca;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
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

class BuscaControllerTest extends PostgisTestBase {

	@Autowired
	JdbcClient jdbc;

	private ResultActions buscar(String q) throws Exception {
		return mvc.perform(get("/api/busca").param("q", q)).andExpect(status().isOk());
	}

	private void esperaVazio(ResultActions resultado) throws Exception {
		resultado.andExpect(content().json("[]", JsonCompareMode.STRICT));
	}

	private void inserirMunicipio(int id, String nome) {
		jdbc.sql("INSERT INTO municipios (id, nm_mun) VALUES (?, ?)").params(id, nome).update();
	}

	@Test
	void encontraCidadeSemAcento() throws Exception {
		buscar("unai").andExpect(content().json("""
				[{"tipo":"municipio","id":"2","nome":"Unaí","rotulo":"Cidade"}]
				""", JsonCompareMode.STRICT));
	}

	@Test
	void ignoraCaixa() throws Exception {
		buscar("PARQUE").andExpect(jsonPath("$[*].nome",
				contains("Parque Estadual Sobreposto", "Parque Nacional Teste")));
	}

	@Test
	void rotuloDaUcEhAEsfera() throws Exception {
		buscar("refugio").andExpect(content().json("""
				[{"tipo":"uc","id":"municipal-1","nome":"Refúgio Municipal Laço","rotulo":"Municipal"}]
				""", JsonCompareMode.STRICT));
	}

	@Test
	void aplicaTrim() throws Exception {
		buscar("  unai  ").andExpect(jsonPath("$[*].nome", contains("Unaí")));
	}

	@Test
	void curingasSaoLiterais() throws Exception {
		esperaVazio(buscar("%"));
		esperaVazio(buscar("_"));
		esperaVazio(buscar("\\"));
	}

	@Test
	void caractereNuloEhParametroInvalido() throws Exception {
		mvc.perform(get("/api/busca").param("q", "a\u0000b"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.erro").exists());
	}

	@Test
	void vazioBrancoOuAusenteNaoDevolveNada() throws Exception {
		esperaVazio(buscar(""));
		esperaVazio(buscar("   "));
		esperaVazio(mvc.perform(get("/api/busca")).andExpect(status().isOk()));
	}

	@Test
	void vazioBrancoOuAusenteNaoTocaNoBanco() {
		BuscaRepository repositorio = mock(BuscaRepository.class);
		BuscaController controller = new BuscaController(repositorio);
		controller.buscar(null);
		controller.buscar("");
		controller.buscar("   ");
		verifyNoInteractions(repositorio);
	}

	@Test
	@Transactional
	void encontraCuringaContidoNoNome() throws Exception {
		inserirMunicipio(1000, "Cem% Puro");
		inserirMunicipio(1001, "Sub_Linha");
		inserirMunicipio(1002, "Barra\\Invertida");
		buscar("%").andExpect(jsonPath("$[*].nome", contains("Cem% Puro")));
		buscar("_").andExpect(jsonPath("$[*].nome", contains("Sub_Linha")));
		buscar("\\").andExpect(jsonPath("$[*].nome", contains("Barra\\Invertida")));
	}

	@Test
	@Transactional
	void prefixoVemAntesEEmpateDesempataPorId() throws Exception {
		inserirMunicipio(1000, "Aaa Xyz");
		inserirMunicipio(1002, "Xyz");
		inserirMunicipio(1001, "Xyz");
		buscar("xyz").andExpect(jsonPath("$[*].id", contains("1001", "1002", "1000")));
	}

	@Test
	@Transactional
	void limitaADoze() throws Exception {
		for (int i = 0; i < 15; i++) {
			inserirMunicipio(1000 + i, "Lote " + i);
		}
		buscar("lote").andExpect(jsonPath("$", hasSize(12)));
	}

}
