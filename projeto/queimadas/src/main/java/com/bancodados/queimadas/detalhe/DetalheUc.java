package com.bancodados.queimadas.detalhe;

import java.util.List;

public record DetalheUc(String id, String nome, String esfera, String grupo, String categoria, long focos,
		Long focosEntorno, List<ItemRelacionado> municipios, List<PontoSerie> serie) {
}
