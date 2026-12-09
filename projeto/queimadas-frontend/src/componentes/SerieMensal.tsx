import type { PontoSerie } from '../api/tipos.ts'
import { numero, rotuloMes } from '../util/formatacao.ts'

/** `meses` é o período completo: a série da API omite os meses sem foco. */
export function SerieMensal({ serie, meses }: { serie: PontoSerie[]; meses: string[] }) {
  if (meses.length === 0) return null
  const porMes = new Map(serie.map((p) => [p.mes, p.focos]))
  const valores = meses.map((mes) => ({ mes, focos: porMes.get(mes) ?? 0 }))
  const maximo = Math.max(...valores.map((v) => v.focos))

  return (
    <>
      <div className="meses" style={{ marginTop: 8 }}>
        {valores.map(({ mes, focos }) => (
          // A altura mínima de 1px vem do CSS.
          <div key={mes} title={`${rotuloMes(mes)}: ${numero(focos)}`} style={{ height: `${(focos / (maximo || 1)) * 100}%` }} />
        ))}
      </div>
      <div className="mut">
        {`Série mensal ${rotuloMes(meses[0])} a ${rotuloMes(meses[meses.length - 1])} (máx. ${numero(maximo)})`}
      </div>
    </>
  )
}
