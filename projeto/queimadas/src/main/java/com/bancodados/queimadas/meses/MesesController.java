package com.bancodados.queimadas.meses;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MesesController {

	private final MesesRepository repositorio;

	public MesesController(MesesRepository repositorio) {
		this.repositorio = repositorio;
	}

	@GetMapping("/api/meses")
	public List<String> meses() {
		return repositorio.listar();
	}

}
