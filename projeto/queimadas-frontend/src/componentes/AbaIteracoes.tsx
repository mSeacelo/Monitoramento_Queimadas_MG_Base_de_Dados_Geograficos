const ITERACOES = [
  ['1. Base atual', 'Municípios, biomas e focos no PostGIS (repositório)', 'carga reproduzível'],
  ['2. Unidades de conservação', 'Importação do CNUC, tabelas novas, análises', 'contagens conferidas no QGIS'],
  ['3. Protótipo', 'Busca, filtros por esfera, grupo, mês e cidade, listas e CSV', 'usuários validam as perguntas'],
  ['4. API', 'Endpoints sobre as funções SQL, usuário somente leitura', 'respostas iguais às do banco'],
  ['5. Sistema web', 'MapLibre ou Leaflet, vector tiles (ST_AsMVT)', 'mapa fluido com todos os focos'],
  ['6. Operação', 'Atualização periódica do BDQueimadas, alertas por UC', 'carga automática sem duplicatas'],
]

export function AbaIteracoes() {
  return (
    <div className="card">
      <table>
        <thead>
          <tr>
            <th>Iteração</th>
            <th>Entrega</th>
            <th>Pronto quando</th>
          </tr>
        </thead>
        <tbody>
          {ITERACOES.map(([iteracao, entrega, pronto]) => (
            <tr key={iteracao}>
              <td>{iteracao}</td>
              <td>{entrega}</td>
              <td>{pronto}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
