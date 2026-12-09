package com.bancodados.queimadas;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.Container.ExecResult;
import org.testcontainers.images.builder.Transferable;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

@SpringBootTest
@AutoConfigureMockMvc
public abstract class PostgisTestBase {

	@ServiceConnection
	static final PostgreSQLContainer POSTGIS = new PostgreSQLContainer(
			DockerImageName.parse("postgis/postgis:17-3.5").asCompatibleSubstituteFor("postgres"));

	static {
		POSTGIS.start();
		try {
			// estrutura e dados de teste, depois os scripts reais de db/ (o backend depende deles)
			for (Path origem : List.of(Path.of("src/test/resources/db/00_base_teste.sql"),
					Path.of("src/test/resources/db/01_dados_teste.sql"),
					Path.of("db/02_preencher_vinculos.sql"), Path.of("db/01_relacionamentos.sql"))) {
				String arquivo = origem.getFileName().toString();
				String destino = "/tmp/" + arquivo;
				POSTGIS.copyFileToContainer(Transferable.of(Files.readAllBytes(origem)), destino);
				ExecResult r = POSTGIS.execInContainer("psql", "-v", "ON_ERROR_STOP=1", "-U", POSTGIS.getUsername(),
						"-d", POSTGIS.getDatabaseName(), "-f", destino);
				if (r.getExitCode() != 0) {
					throw new IllegalStateException("psql falhou em " + arquivo + ": " + r.getStderr());
				}
			}
		}
		catch (IOException | InterruptedException e) {
			throw new IllegalStateException("Falha ao preparar o banco de teste", e);
		}
	}

	@Autowired
	protected MockMvc mvc;

}
