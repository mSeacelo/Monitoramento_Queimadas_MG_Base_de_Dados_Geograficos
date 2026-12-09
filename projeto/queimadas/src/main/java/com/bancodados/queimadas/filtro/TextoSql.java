package com.bancodados.queimadas.filtro;

/** Expressões SQL de texto. */
public final class TextoSql {

	private TextoSql() {
	}

	/** Minúsculas e sem acentos. {@code expressao} vem sempre do código, nunca do usuário. */
	public static String normalizado(String expressao) {
		return "lower(translate(" + expressao + ", "
				+ "'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ', "
				+ "'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn'))";
	}

}
