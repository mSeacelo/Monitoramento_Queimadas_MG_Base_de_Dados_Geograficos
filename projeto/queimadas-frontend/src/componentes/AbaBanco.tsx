const MODELO = [
  ['biomas', 'MultiPolygon', 'existe', 'espacial com focos (ST_Intersects)'],
  ['municipios', 'MultiPolygon', 'existe', 'espacial com focos e UCs (ST_Intersects)'],
  ['focos_incendios', 'Point', 'existe', 'espacial com municipios (ST_Intersects)'],
  ['focos_municipios', 'MultiPolygon', 'existe', 'total de focos por município (QGIS)'],
  ['uc_federais', 'MultiPolygon', 'existe', 'espacial com focos e municípios (ST_Intersects)'],
  ['uc_estaduais', 'MultiPolygon', 'existe', 'espacial com focos e municípios (ST_Intersects)'],
  ['uc_municipais', 'MultiPolygon', 'existe', 'espacial com focos e municípios (ST_Intersects)'],
]

const CONSULTAS = `-- Focos dentro de cada UC federal
SELECT u.id, u.nome_uc, count(f.id) AS focos
FROM uc_federais u
LEFT JOIN focos_incendios f ON ST_Intersects(f.geom, u.geom)
GROUP BY u.id, u.nome_uc ORDER BY focos DESC;

-- Focos no entorno de 3 km (fora da UC)
SELECT count(*)
FROM uc_federais u
JOIN focos_incendios f ON ST_DWithin(f.geom::geography, u.geom::geography, 3000)
WHERE u.id = 1 AND NOT ST_Intersects(f.geom, u.geom);`

export function AbaBanco() {
  return (
    <>
      <div className="card">
        <h2>Modelo (SRID 4674)</h2>
        <table>
          <thead>
            <tr>
              <th>Tabela</th>
              <th>Geometria</th>
              <th>Situação</th>
              <th>Relação</th>
            </tr>
          </thead>
          <tbody>
            {MODELO.map(([tabela, ...colunas]) => (
              <tr key={tabela}>
                <td>{tabela}</td>
                {colunas.map((coluna, i) => (
                  <td key={i}>{coluna}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card">
        <h2>Consultas espaciais principais</h2>
        <pre>{CONSULTAS}</pre>
        <p className="mut">Busca no banco: procura UCs e cidades sem diferenciar acentos.</p>
        <p className="mut">UCs podem se sobrepor: some focos distintos, não as linhas do ranking.</p>
      </div>
    </>
  )
}
