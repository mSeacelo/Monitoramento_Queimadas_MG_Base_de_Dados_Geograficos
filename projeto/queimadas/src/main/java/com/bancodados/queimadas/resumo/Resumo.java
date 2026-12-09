package com.bancodados.queimadas.resumo;

import java.util.Map;

public record Resumo(long totalFocos, long focosEmUcs, double percentualEmUcs, long ucsExibidas,
		Map<String, Long> focosEmUcsPorEsfera) {
}
