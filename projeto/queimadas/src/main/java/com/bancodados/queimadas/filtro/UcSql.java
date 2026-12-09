package com.bancodados.queimadas.filtro;

/** União das três tabelas de UC, usada como {@code FROM} no lugar de uma view no banco. */
public final class UcSql {

	private UcSql() {
	}

	/** Colunas: id ('federal-1', 'estadual-1', 'municipal-1'), nome, esfera, grupo, categoria, geom. */
	public static final String TODAS = "(" + parte("uc_federais", "federal", "Federal") + " UNION ALL "
			+ parte("uc_estaduais", "estadual", "Estadual") + " UNION ALL "
			+ parte("uc_municipais", "municipal", "Municipal") + ")";

	/** As três fontes escrevem o grupo de formas diferentes (com e sem acento, caixa variada). */
	private static String parte(String tabela, String prefixo, String esfera) {
		return "SELECT '" + prefixo + "-' || id AS id, nome_uc AS nome, '" + esfera + "'::text AS esfera, "
				+ "CASE WHEN lower(grupo) LIKE 'prote%' THEN 'Proteção Integral' "
				+ "WHEN lower(grupo) LIKE 'uso%' THEN 'Uso Sustentável' END AS grupo, "
				+ "categoria, geom FROM " + tabela;
	}

}
