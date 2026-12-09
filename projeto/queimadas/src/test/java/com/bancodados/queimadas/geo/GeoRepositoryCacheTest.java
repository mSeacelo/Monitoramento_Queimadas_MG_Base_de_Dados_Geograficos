package com.bancodados.queimadas.geo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;

class GeoRepositoryCacheTest {

	private final JdbcClient jdbc = mock(JdbcClient.class);
	private final JdbcClient.StatementSpec consulta = mock(JdbcClient.StatementSpec.class, RETURNS_DEEP_STUBS);
	private final GeoRepository repositorio = new GeoRepository(jdbc);

	@Test
	void municipiosConsultaOBancoUmaVezSo() {
		when(jdbc.sql(anyString())).thenReturn(consulta);
		when(consulta.param("casas", 5).query(String.class).single()).thenReturn("geojson");

		assertThat(repositorio.municipios()).isEqualTo("geojson");
		assertThat(repositorio.municipios()).isEqualTo("geojson");

		verify(jdbc, times(1)).sql(anyString());
	}

	@Test
	void falhaNaoFicaEmCache() {
		when(jdbc.sql(anyString())).thenThrow(new IllegalStateException("banco fora")).thenReturn(consulta);
		when(consulta.param("casas", 5).query(String.class).single()).thenReturn("geojson");

		assertThatThrownBy(repositorio::municipios).isInstanceOf(IllegalStateException.class);
		assertThat(repositorio.municipios()).isEqualTo("geojson");
	}

}
