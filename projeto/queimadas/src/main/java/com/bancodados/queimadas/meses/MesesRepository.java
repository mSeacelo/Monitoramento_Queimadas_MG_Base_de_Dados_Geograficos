package com.bancodados.queimadas.meses;

import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.bancodados.queimadas.filtro.FiltroSql;

@Repository
public class MesesRepository {

	private final JdbcClient jdbc;

	public MesesRepository(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	public List<String> listar() {
		return jdbc.sql("SELECT DISTINCT " + FiltroSql.mesDoFoco("f") + " FROM focos_incendios f ORDER BY 1")
				.query(String.class).list();
	}

}
