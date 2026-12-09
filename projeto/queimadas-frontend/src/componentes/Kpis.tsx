import type { Resumo } from '../api/tipos.ts'
import { numero, percentual } from '../util/formatacao.ts'

/** Sem `resumo` (carregando ou erro) os valores viram travessões. */
export function Kpis({ resumo, nomeCidade }: { resumo?: Resumo; nomeCidade?: string }) {
  const texto = (valor: number | undefined, formatar = numero) => (valor === undefined ? '–' : formatar(valor))
  const porEsfera = resumo?.focosEmUcsPorEsfera
  const blocos = [
    [texto(resumo?.totalFocos), nomeCidade ? `focos em ${nomeCidade}` : 'focos no período'],
    [texto(resumo?.focosEmUcs), 'focos dentro de UCs'],
    [texto(resumo?.percentualEmUcs, percentual), 'do total em UCs'],
    [texto(resumo?.ucsExibidas), 'UCs exibidas'],
  ]

  return (
    <div className="card kpi" id="kpi">
      {blocos.map(([valor, rotulo]) => (
        <div key={rotulo}>
          <b>{valor}</b>
          <span className="mut">{rotulo}</span>
        </div>
      ))}
      <div className="mut" style={{ alignSelf: 'center' }}>
        {`Dentro de UCs: federal ${texto(porEsfera?.Federal)} · estadual ${texto(porEsfera?.Estadual)} · municipal ${texto(porEsfera?.Municipal)}`}
      </div>
    </div>
  )
}
