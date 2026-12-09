package com.bancodados.queimadas.busca;

/** Item da busca: {@code tipo} é "uc" ou "municipio"; {@code rotulo} é a esfera da UC ou "Cidade". */
public record ResultadoBusca(String tipo, String id, String nome, String rotulo) {
}
