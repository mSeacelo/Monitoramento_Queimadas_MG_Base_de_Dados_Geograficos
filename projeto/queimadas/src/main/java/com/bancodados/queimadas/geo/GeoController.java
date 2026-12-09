package com.bancodados.queimadas.geo;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.bancodados.queimadas.filtro.FiltroConsulta;

@RestController
public class GeoController {

	private final GeoRepository repositorio;

	public GeoController(GeoRepository repositorio) {
		this.repositorio = repositorio;
	}

	@GetMapping(path = "/api/geo/municipios", produces = MediaType.APPLICATION_JSON_VALUE)
	public String municipios() {
		return repositorio.municipios();
	}

	@GetMapping(path = "/api/geo/ucs", produces = MediaType.APPLICATION_JSON_VALUE)
	public String ucs() {
		return repositorio.ucs();
	}

	@GetMapping(path = "/api/geo/focos", produces = MediaType.APPLICATION_JSON_VALUE)
	public String focos(@RequestParam(required = false) String mes) {
		return repositorio.focos(FiltroConsulta.de(mes, null, null, null));
	}

}
