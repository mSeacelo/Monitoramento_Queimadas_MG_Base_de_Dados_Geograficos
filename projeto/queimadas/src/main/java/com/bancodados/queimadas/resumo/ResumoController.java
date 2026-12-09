package com.bancodados.queimadas.resumo;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.bancodados.queimadas.filtro.FiltroConsulta;

@RestController
public class ResumoController {

	private final ResumoRepository repositorio;

	public ResumoController(ResumoRepository repositorio) {
		this.repositorio = repositorio;
	}

	@GetMapping("/api/resumo")
	public Resumo resumo(@RequestParam(required = false) String mes,
			@RequestParam(required = false) Integer municipio, @RequestParam(required = false) String esferas,
			@RequestParam(required = false) String grupo) {
		return repositorio.consultar(FiltroConsulta.de(mes, municipio, esferas, grupo));
	}

}
