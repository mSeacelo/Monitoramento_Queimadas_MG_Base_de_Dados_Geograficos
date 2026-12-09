package com.bancodados.queimadas.detalhe;

/** Linha da lista de relacionados: UC de uma cidade, ou cidade de uma UC (esfera = "Cidade"). */
public record ItemRelacionado(String id, String nome, String esfera, long focos) {
}
