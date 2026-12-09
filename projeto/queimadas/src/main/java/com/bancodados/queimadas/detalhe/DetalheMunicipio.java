package com.bancodados.queimadas.detalhe;

import java.util.List;

public record DetalheMunicipio(int id, String nome, long focos, List<ItemRelacionado> ucs, List<PontoSerie> serie) {
}
