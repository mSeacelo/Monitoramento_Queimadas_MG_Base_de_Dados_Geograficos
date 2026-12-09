package com.bancodados.queimadas.filtro;

/**
 * Junções com os relacionamentos nomeados do banco: as views vw_foco_uc e vw_municipio_uc (N:N com as UCs) e
 * as colunas focos_incendios.municipio_id e bioma_id (N:1). Os dois lados da junção com a view são colunas
 * simples, então o planejador a resolve por laço aninhado com os índices das tabelas de UC.
 */
public final class Vinculos {

	private Vinculos() {
	}

	/** {@code JOIN vw_foco_uc fu} do foco com a UC {@code uc} (alias de {@link UcSql#TODAS}). */
	public static String focoUc(String fu, String uc) {
		return "vw_foco_uc " + fu + " ON " + fu + ".esfera = " + uc + ".chave_esfera AND " + fu + ".uc_id = " + uc
				+ ".numero";
	}

	/** {@code JOIN vw_municipio_uc mu} do município com a UC {@code uc}. */
	public static String municipioUc(String mu, String uc) {
		return "vw_municipio_uc " + mu + " ON " + mu + ".esfera = " + uc + ".chave_esfera AND " + mu + ".uc_id = " + uc
				+ ".numero";
	}

}
