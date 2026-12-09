package com.bancodados.queimadas.ranking;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.bancodados.queimadas.filtro.FiltroConsulta;

@RestController
public class RankingController {

	private final RankingRepository repositorio;

	public RankingController(RankingRepository repositorio) {
		this.repositorio = repositorio;
	}

	@GetMapping("/api/ranking/municipios")
	public List<RankingMunicipio> municipios(@RequestParam(required = false) String mes,
			@RequestParam(required = false) String esferas, @RequestParam(required = false) String grupo) {
		return repositorio.municipios(FiltroConsulta.de(mes, null, esferas, grupo));
	}

	@GetMapping("/api/ranking/ucs")
	public List<RankingUc> ucs(@RequestParam(required = false) String mes,
			@RequestParam(required = false) Integer municipio, @RequestParam(required = false) String esferas,
			@RequestParam(required = false) String grupo) {
		return repositorio.ucs(FiltroConsulta.de(mes, municipio, esferas, grupo));
	}

	/** Focos por bioma; o município (opcional) restringe aos focos dele. */
	@GetMapping("/api/ranking/biomas")
	public List<RankingBioma> biomas(@RequestParam(required = false) String mes,
			@RequestParam(required = false) Integer municipio) {
		return repositorio.biomas(FiltroConsulta.de(mes, municipio, null, null));
	}

}
