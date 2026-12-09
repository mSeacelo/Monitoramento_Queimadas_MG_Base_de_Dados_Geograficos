package com.bancodados.queimadas.busca;

import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.bancodados.queimadas.filtro.TextoSql;
import com.bancodados.queimadas.filtro.UcSql;

@Repository
public class BuscaRepository {

	private static final String SQL = """
			SELECT tipo, id, nome, rotulo FROM (
			  SELECT 'uc' tipo, id, nome, esfera rotulo, %1$s n FROM %3$s u
			  UNION ALL
			  SELECT 'municipio', id::text, nm_mun, 'Cidade', %2$s FROM municipios) s
			WHERE n LIKE '%%' || %4$s || '%%' ESCAPE '\\'
			ORDER BY (n LIKE %4$s || '%%' ESCAPE '\\') DESC, nome, id
			LIMIT 12
			""".formatted(TextoSql.normalizado("nome"), TextoSql.normalizado("nm_mun"), UcSql.TODAS,
			TextoSql.normalizado(":q"));

	private final JdbcClient jdbc;

	public BuscaRepository(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	public List<ResultadoBusca> buscar(String termo) {
		return jdbc.sql(SQL).param("q", escaparLike(termo)).query(ResultadoBusca.class).list();
	}

	/** Torna literais os caracteres especiais do LIKE; a barra vem primeiro para não escapar o próprio escape. */
	private static String escaparLike(String termo) {
		return termo.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
	}

}
