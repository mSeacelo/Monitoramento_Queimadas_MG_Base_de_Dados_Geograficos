package com.bancodados.queimadas.geo;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import com.bancodados.queimadas.PostgisTestBase;

class GeoControllerTest extends PostgisTestBase {

	@Test
	void municipios() throws Exception {
		mvc.perform(get("/api/geo/municipios")).andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(jsonPath("$.type").value("FeatureCollection"))
				.andExpect(jsonPath("$.features.length()").value(2))
				.andExpect(jsonPath("$.features[?(@.properties.nome=='Unaí')].properties.id").value(2));
	}

	@Test
	void ucs() throws Exception {
		mvc.perform(get("/api/geo/ucs")).andExpect(status().isOk())
				.andExpect(jsonPath("$.features.length()").value(4))
				.andExpect(jsonPath("$.features[?(@.properties.id=='municipal-1')].properties.grupo")
						.value("Uso Sustentável"));
	}

	@Test
	void focos() throws Exception {
		mvc.perform(get("/api/geo/focos")).andExpect(status().isOk())
				.andExpect(jsonPath("$.features.length()").value(8))
				.andExpect(jsonPath("$.features[0].properties.mes").exists())
				.andExpect(jsonPath("$.features[0].properties.municipioId").exists());
	}

	@Test
	void focosPorMes() throws Exception {
		mvc.perform(get("/api/geo/focos").param("mes", "2026-09")).andExpect(status().isOk())
				.andExpect(jsonPath("$.features.length()").value(2))
				.andExpect(jsonPath("$.features[0].properties.mes").value("2026-09"));
	}

	@Test
	void focosMesInvalido() throws Exception {
		mvc.perform(get("/api/geo/focos").param("mes", "abc")).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.erro").exists());
	}

}
