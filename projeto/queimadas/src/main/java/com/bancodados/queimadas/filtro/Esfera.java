package com.bancodados.queimadas.filtro;

import com.bancodados.queimadas.web.ParametroInvalidoException;
import java.util.Locale;

public enum Esfera {

	FEDERAL("federal", "Federal"), ESTADUAL("estadual", "Estadual"), MUNICIPAL("municipal", "Municipal");

	private final String param;

	private final String rotulo;

	Esfera(String param, String rotulo) {
		this.param = param;
		this.rotulo = rotulo;
	}

	public String param() {
		return param;
	}

	public String rotulo() {
		return rotulo;
	}

	public static Esfera doParam(String valor) {
		String v = valor == null ? "" : valor.trim().toLowerCase(Locale.ROOT);
		for (Esfera e : values()) {
			if (e.param.equals(v)) {
				return e;
			}
		}
		throw new ParametroInvalidoException("Parâmetro esferas inválido: '" + valor + "'");
	}

}
