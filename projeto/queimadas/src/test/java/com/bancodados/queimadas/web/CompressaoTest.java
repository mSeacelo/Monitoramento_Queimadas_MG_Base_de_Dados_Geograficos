package com.bancodados.queimadas.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import com.bancodados.queimadas.PostgisTestBase;

// o tamanho mínimo é reduzido porque as respostas da fixture são pequenas
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
		properties = "server.compression.min-response-size=1B")
class CompressaoTest extends PostgisTestBase {

	@LocalServerPort
	int porta;

	@Test
	void respostaJsonSaiComGzip() throws Exception {
		HttpRequest pedido = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + "/api/geo/ucs"))
				.header("Accept-Encoding", "gzip").build();

		HttpResponse<byte[]> resposta = HttpClient.newHttpClient().send(pedido, HttpResponse.BodyHandlers.ofByteArray());

		assertThat(resposta.headers().firstValue("Content-Encoding")).contains("gzip");
	}

}
