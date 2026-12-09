import type { ItemRelacionado } from '../api/tipos.ts'
import type { Selecao } from '../estado/filtros.ts'
import type { Detalhe } from '../estado/useDetalhe.ts'
import { useFiltros } from '../estado/useFiltros.ts'
import { numero } from '../util/formatacao.ts'
import { SerieMensal } from './SerieMensal.tsx'

function resumo(detalhe: Detalhe, bufferKm: number): string {
  const focos = `${numero(detalhe.dados.focos)} focos no período`
  if (detalhe.tipo === 'municipio') return `Cidade · ${focos}`
  const { esfera, grupo, focosEntorno } = detalhe.dados
  const entorno =
    bufferKm > 0 && focosEntorno !== null ? ` · ${numero(focosEntorno)} no entorno de ${bufferKm} km` : ''
  return `${esfera} · ${grupo ?? 'grupo não informado'} · ${focos}${entorno}`
}

/** Painel da seleção. `detalhe` e `carregando` vêm de `useDetalhe`; `nome` titula o painel antes de ele chegar. */
export function Detalhes({
  detalhe,
  carregando,
  nome,
  meses,
  onEscolher,
}: {
  detalhe?: Detalhe
  carregando: boolean
  nome?: string
  meses: string[]
  onEscolher: (selecao: NonNullable<Selecao>) => void
}) {
  const { selecao, bufferKm } = useFiltros().estado

  if (!selecao) {
    return (
      <div className="card" id="det">
        <h2>Detalhes</h2>
        <p className="mut">
          Pesquise ou clique em uma cidade ou UC. Em uma cidade, o filtro mostra só os focos e as UCs dela.
        </p>
      </div>
    )
  }

  const relacionados: ItemRelacionado[] =
    detalhe?.tipo === 'uc' ? detalhe.dados.municipios : (detalhe?.dados.ucs ?? [])
  const alvo = ({ id }: ItemRelacionado): NonNullable<Selecao> =>
    detalhe?.tipo === 'uc' ? { tipo: 'municipio', id: Number(id) } : { tipo: 'uc', id }

  return (
    <div className="card" id="det">
      <h2>{nome ?? detalhe?.dados.nome ?? 'Detalhes'}</h2>
      {carregando && <p className="mut">Carregando…</p>}
      {detalhe && (
        <>
          <p>{resumo(detalhe, bufferKm)}</p>
          <div className="mut">
            {detalhe.tipo === 'uc'
              ? 'Cidades que a UC abrange (focos na cidade):'
              : 'UCs que tocam a cidade (focos na UC):'}
          </div>
          <div>
            {relacionados.map((item) => (
              <button
                type="button"
                key={item.id}
                style={{ margin: '2px 4px 2px 0', padding: '2px 8px', fontSize: 12 }}
                onClick={() => onEscolher(alvo(item))}
              >
                {`${item.nome} · ${numero(item.focos)}`}
              </button>
            ))}
            {relacionados.length === 0 && 'nenhuma encontrada'}
          </div>
          <SerieMensal serie={detalhe.dados.serie} meses={meses} />
        </>
      )}
    </div>
  )
}
