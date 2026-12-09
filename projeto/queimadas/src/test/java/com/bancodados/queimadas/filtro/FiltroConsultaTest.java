package com.bancodados.queimadas.filtro;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.bancodados.queimadas.web.ParametroInvalidoException;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;

class FiltroConsultaTest {

	@Test
	void semParametrosUsaTodasAsEsferas() {
		var f = FiltroConsulta.de(null, null, null, null);
		assertThat(f.esferas()).containsExactlyInAnyOrder(Esfera.values());
		assertThat(f.mes()).isNull();
		assertThat(f.grupo()).isNull();
	}

	@Test
	void esferasVaziaSignificaNenhuma() {
		assertThat(FiltroConsulta.de(null, null, "", null).esferas()).isEmpty();
		assertThat(FiltroConsulta.de(null, null, "   ", null).esferas()).isEmpty();
	}

	@Test
	void esferasAceitaEspacosMaiusculasEItensVazios() {
		assertThat(FiltroConsulta.de(null, null, " Federal , estadual ", null).esferas())
			.containsExactlyInAnyOrder(Esfera.FEDERAL, Esfera.ESTADUAL);
		assertThat(FiltroConsulta.de(null, null, "federal,,estadual", null).esferas())
			.containsExactlyInAnyOrder(Esfera.FEDERAL, Esfera.ESTADUAL);
	}

	@Test
	void grupoVazioEhAusente() {
		assertThat(FiltroConsulta.de(null, null, null, "").grupo()).isNull();
		assertThat(FiltroConsulta.de(null, null, null, "uso-sustentavel").grupo()).isEqualTo(Grupo.USO_SUSTENTAVEL);
	}

	@Test
	void rejeitaMesInvalido() {
		assertThatThrownBy(() -> FiltroConsulta.de("2026-13", null, null, null))
			.isInstanceOf(ParametroInvalidoException.class)
			.hasMessageContaining("mes")
			.hasMessageContaining("2026-13");
	}

	@Test
	void rejeitaEsferaDesconhecida() {
		assertThatThrownBy(() -> FiltroConsulta.de(null, null, "federal,xyz", null))
			.isInstanceOf(ParametroInvalidoException.class)
			.hasMessageContaining("esferas")
			.hasMessageContaining("xyz");
	}

	@Test
	void rejeitaGrupoDesconhecido() {
		assertThatThrownBy(() -> FiltroConsulta.de(null, null, null, "foo"))
			.isInstanceOf(ParametroInvalidoException.class)
			.hasMessageContaining("grupo")
			.hasMessageContaining("foo");
	}

	@Test
	void sqlDeFocosFiltraMesECidade() {
		var p = new MapSqlParameterSource();
		var s = FiltroSql.focos(FiltroConsulta.de("2025-12", 2, null, null), "f", p);
		assertThat(s).contains("f.datahora >= :ini").contains("f.datahora < :fim")
			.contains("f.municipio_id = :municipioId");
		// datahora é texto AAAA/MM/DD HH:MI:SS; dezembro termina em janeiro do ano seguinte
		assertThat(p.getValue("ini")).isEqualTo("2025/12/01");
		assertThat(p.getValue("fim")).isEqualTo("2026/01/01");
		assertThat(p.getValue("municipioId")).isEqualTo(2);
	}

	@Test
	void sqlDeFocosSemFiltrosEhVerdadeiro() {
		var p = new MapSqlParameterSource();
		var s = FiltroSql.focos(FiltroConsulta.de(null, null, null, null), "f", p);
		assertThat(s).isEqualTo("TRUE");
		assertThat(p.getValues()).isEmpty();
	}

	@Test
	void sqlDeUcsSemEsferasEhFalso() {
		assertThat(FiltroSql.ucs(FiltroConsulta.de(null, null, "", null), "u", new MapSqlParameterSource(), true))
			.isEqualTo("FALSE");
	}

	@Test
	void sqlDeUcsComMunicipioUsaAViewMunicipioUc() {
		var p = new MapSqlParameterSource();
		var s = FiltroSql.ucs(FiltroConsulta.de(null, 1, "federal", "protecao-integral"), "u", p, true);
		assertThat(s).contains("u.esfera IN (:esferas)").contains("u.grupo = :grupo")
			.contains("FROM vw_municipio_uc mu WHERE mu.esfera = u.chave_esfera AND mu.uc_id = u.numero")
			.contains("mu.municipio_id = :municipioId");
		assertThat(p.getValue("esferas")).isEqualTo(List.of("Federal"));
		assertThat(p.getValue("grupo")).isEqualTo("Proteção Integral");
		assertThat(p.getValue("municipioId")).isEqualTo(1);
	}

	@Test
	void sqlDeUcsSemIncluirMunicipioOuSemMunicipioIdNaoFiltraMunicipio() {
		var f = FiltroConsulta.de(null, 1, "federal", null);
		assertThat(FiltroSql.ucs(f, "u", new MapSqlParameterSource(), false)).doesNotContain("municipioId");
		var g = FiltroConsulta.de(null, null, "federal", null);
		assertThat(FiltroSql.ucs(g, "u", new MapSqlParameterSource(), true)).doesNotContain("municipioId");
	}
}
