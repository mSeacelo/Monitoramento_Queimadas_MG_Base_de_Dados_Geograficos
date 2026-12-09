package com.bancodados.queimadas.detalhe;

import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.bancodados.queimadas.filtro.FiltroConsulta;
import com.bancodados.queimadas.web.ParametroInvalidoException;
import com.bancodados.queimadas.web.RecursoNaoEncontradoException;

@RestController
public class DetalheController {

	private static final Pattern ID_UC = Pattern.compile("^(federal|estadual|municipal)-\\d+$");

	private static final Set<Integer> BUFFERS_KM = Set.of(0, 3, 10);

	private final DetalheRepository repositorio;

	public DetalheController(DetalheRepository repositorio) {
		this.repositorio = repositorio;
	}

	@GetMapping("/api/ucs/{id}")
	public DetalheUc uc(@PathVariable String id, @RequestParam(required = false) String mes,
			@RequestParam(defaultValue = "0") int buffer) {
		if (!ID_UC.matcher(id).matches()) {
			throw new ParametroInvalidoException("Id de UC inválido: '" + id + "'");
		}
		if (!BUFFERS_KM.contains(buffer)) {
			throw new ParametroInvalidoException("Parâmetro buffer inválido: " + buffer + " (use 0, 3 ou 10)");
		}
		return repositorio.uc(id, FiltroConsulta.de(mes, null, null, null), buffer)
				.orElseThrow(() -> new RecursoNaoEncontradoException("UC não encontrada: " + id));
	}

	@GetMapping("/api/municipios/{id}")
	public DetalheMunicipio municipio(@PathVariable int id, @RequestParam(required = false) String mes,
			@RequestParam(required = false) String esferas, @RequestParam(required = false) String grupo) {
		return repositorio.municipio(FiltroConsulta.de(mes, id, esferas, grupo))
				.orElseThrow(() -> new RecursoNaoEncontradoException("Município não encontrado: " + id));
	}

}
