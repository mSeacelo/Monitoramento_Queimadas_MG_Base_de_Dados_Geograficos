package com.bancodados.queimadas.filtro;

import com.bancodados.queimadas.web.ParametroInvalidoException;
import java.util.Locale;

public enum Grupo {

	PROTECAO_INTEGRAL("protecao-integral", "Proteção Integral"), USO_SUSTENTAVEL("uso-sustentavel", "Uso Sustentável");

	private final String param;

	private final String rotulo;

	Grupo(String param, String rotulo) {
		this.param = param;
		this.rotulo = rotulo;
	}

	public String param() {
		return param;
	}

	public String rotulo() {
		return rotulo;
	}

	public static Grupo doParam(String valor) {
		String v = valor == null ? "" : valor.trim().toLowerCase(Locale.ROOT);
		for (Grupo g : values()) {
			if (g.param.equals(v)) {
				return g;
			}
		}
		throw new ParametroInvalidoException("Parâmetro grupo inválido: '" + valor + "'");
	}

}
