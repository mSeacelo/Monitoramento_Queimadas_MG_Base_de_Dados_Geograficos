package com.bancodados.queimadas.filtro;

import com.bancodados.queimadas.web.ParametroInvalidoException;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.Collections;
import java.util.EnumSet;
import java.util.Set;

public record FiltroConsulta(YearMonth mes, Integer municipioId, Set<Esfera> esferas, Grupo grupo) {

	public static FiltroConsulta de(String mes, Integer municipio, String esferas, String grupo) {
		return new FiltroConsulta(parseMes(mes), municipio, parseEsferas(esferas), parseGrupo(grupo));
	}

	private static YearMonth parseMes(String mes) {
		if (mes == null) {
			return null;
		}
		try {
			return YearMonth.parse(mes.trim());
		}
		catch (DateTimeParseException e) {
			throw new ParametroInvalidoException("Parâmetro mes inválido: '" + mes + "' (use AAAA-MM)");
		}
	}

	private static Set<Esfera> parseEsferas(String esferas) {
		if (esferas == null) {
			return Collections.unmodifiableSet(EnumSet.allOf(Esfera.class));
		}
		EnumSet<Esfera> r = EnumSet.noneOf(Esfera.class);
		for (String item : esferas.split(",")) {
			if (!item.isBlank()) {
				r.add(Esfera.doParam(item));
			}
		}
		return Collections.unmodifiableSet(r);
	}

	private static Grupo parseGrupo(String grupo) {
		return grupo == null || grupo.isBlank() ? null : Grupo.doParam(grupo);
	}

}
