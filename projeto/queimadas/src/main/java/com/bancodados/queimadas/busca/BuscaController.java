package com.bancodados.queimadas.busca;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.bancodados.queimadas.web.ParametroInvalidoException;

@RestController
public class BuscaController {

	private final BuscaRepository repositorio;

	public BuscaController(BuscaRepository repositorio) {
		this.repositorio = repositorio;
	}

	@GetMapping("/api/busca")
	public List<ResultadoBusca> buscar(@RequestParam(required = false) String q) {
		if (q == null || q.isBlank()) {
			return List.of();
		}
		// O PostgreSQL não aceita NUL em texto.
		if (q.indexOf('\0') >= 0) {
			throw new ParametroInvalidoException("Parâmetro inválido: q");
		}
		return repositorio.buscar(q.strip());
	}

}
