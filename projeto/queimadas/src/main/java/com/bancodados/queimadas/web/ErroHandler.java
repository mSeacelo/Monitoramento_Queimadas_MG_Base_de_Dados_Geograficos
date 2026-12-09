package com.bancodados.queimadas.web;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class ErroHandler {

	@ExceptionHandler(ParametroInvalidoException.class)
	ResponseEntity<Map<String, String>> parametroInvalido(ParametroInvalidoException e) {
		return resposta(HttpStatus.BAD_REQUEST, e.getMessage());
	}

	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	ResponseEntity<Map<String, String>> tipoInvalido(MethodArgumentTypeMismatchException e) {
		return resposta(HttpStatus.BAD_REQUEST, "Parâmetro inválido: " + e.getName());
	}

	@ExceptionHandler(MissingServletRequestParameterException.class)
	ResponseEntity<Map<String, String>> parametroAusente(MissingServletRequestParameterException e) {
		return resposta(HttpStatus.BAD_REQUEST, "Parâmetro obrigatório ausente: " + e.getParameterName());
	}

	@ExceptionHandler(RecursoNaoEncontradoException.class)
	ResponseEntity<Map<String, String>> naoEncontrado(RecursoNaoEncontradoException e) {
		return resposta(HttpStatus.NOT_FOUND, e.getMessage());
	}

	private static ResponseEntity<Map<String, String>> resposta(HttpStatus status, String msg) {
		return ResponseEntity.status(status).body(Map.of("erro", msg));
	}

}
