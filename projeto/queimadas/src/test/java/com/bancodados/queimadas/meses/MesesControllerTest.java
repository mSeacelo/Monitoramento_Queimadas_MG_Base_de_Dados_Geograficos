package com.bancodados.queimadas.meses;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.test.json.JsonCompareMode;

import com.bancodados.queimadas.PostgisTestBase;

class MesesControllerTest extends PostgisTestBase {

	@Test
	void listaMesesDisponiveis() throws Exception {
		mvc.perform(get("/api/meses")).andExpect(status().isOk())
				.andExpect(content().json("[\"2026-08\",\"2026-09\"]", JsonCompareMode.STRICT));
	}

}
