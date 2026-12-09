package com.bancodados.queimadas.filtro;

import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;

/**
 * Gera expressões booleanas para WHERE. Só nomes de parâmetros fixos entram no texto SQL;
 * valores vão sempre em {@link MapSqlParameterSource}. O alias é fornecido pelo código chamador.
 */
public final class FiltroSql {

	private FiltroSql() {
	}

	public static String focos(FiltroConsulta f, String alias, MapSqlParameterSource p) {
		List<String> c = new ArrayList<>();
		if (f.mes() != null) {
			// datahora é texto 'AAAA/MM/DD HH:MI:SS': a ordem alfabética é a cronológica
			c.add(alias + ".datahora >= :ini");
			c.add(alias + ".datahora < :fim");
			p.addValue("ini", inicioDoMes(f.mes()));
			p.addValue("fim", inicioDoMes(f.mes().plusMonths(1)));
		}
		if (f.municipioId() != null) {
			c.add(alias + ".municipio_id = :municipioId");
			p.addValue("municipioId", f.municipioId());
		}
		return c.isEmpty() ? "TRUE" : String.join(" AND ", c);
	}

	/** Expressão do mês ('AAAA-MM') de um foco. */
	public static String mesDoFoco(String alias) {
		return "replace(left(" + alias + ".datahora, 7), '/', '-')";
	}

	private static String inicioDoMes(YearMonth mes) {
		return "%04d/%02d/01".formatted(mes.getYear(), mes.getMonthValue());
	}

	public static String ucs(FiltroConsulta f, String alias, MapSqlParameterSource p, boolean incluirMunicipio) {
		if (f.esferas().isEmpty()) {
			return "FALSE";
		}
		List<String> c = new ArrayList<>();
		c.add(alias + ".esfera IN (:esferas)");
		p.addValue("esferas", Arrays.stream(Esfera.values()).filter(f.esferas()::contains).map(Esfera::rotulo).toList());
		if (f.grupo() != null) {
			c.add(alias + ".grupo = :grupo");
			p.addValue("grupo", f.grupo().rotulo());
		}
		if (incluirMunicipio && f.municipioId() != null) {
			c.add("EXISTS (SELECT 1 FROM vw_municipio_uc mu WHERE mu.esfera = " + alias + ".chave_esfera AND mu.uc_id = "
					+ alias + ".numero AND mu.municipio_id = :municipioId)");
			p.addValue("municipioId", f.municipioId());
		}
		return String.join(" AND ", c);
	}

}
