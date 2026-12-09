import type { Acao } from '../estado/filtros.ts'
import { useFiltros } from '../estado/useFiltros.ts'
import { numero, rotuloMes } from '../util/formatacao.ts'

const GRUPOS = { 'protecao-integral': 'Proteção Integral', 'uso-sustentavel': 'Uso Sustentável' }

/** Sem o nome (ainda carregando ou fora do ranking) o chip mostra o id. */
export function Chips({
  nomeCidade,
  nomeUc,
  onRemoverCidade,
}: {
  nomeCidade?: string
  nomeUc?: string
  onRemoverCidade?: () => void
}) {
  const { estado, despachar } = useFiltros()
  const { cidade, selecao, mes, grupo, esferas, minFocos } = estado

  const chips: [texto: string, remover: Acao][] = []
  if (cidade !== null) chips.push([`Cidade: ${nomeCidade ?? cidade}`, { t: 'removerCidade' }])
  if (selecao?.tipo === 'uc') chips.push([`UC: ${nomeUc ?? selecao.id}`, { t: 'removerSelecaoUc' }])
  if (mes) chips.push([`Mês: ${rotuloMes(mes)}`, { t: 'definirMes', mes: null }])
  if (grupo) chips.push([GRUPOS[grupo], { t: 'definirGrupo', grupo: null }])
  if (esferas.length < 3) chips.push([`Esfera: ${esferas.join(', ') || 'nenhuma'}`, { t: 'todasEsferas' }])
  if (minFocos > 0) chips.push([`≥ ${numero(minFocos)} focos`, { t: 'definirMin', min: 0 }])

  return (
    <div className="chips" id="chips" aria-label="Filtros ativos">
      {chips.length === 0 && <span className="mut">Nenhum filtro ativo. Pesquise acima ou clique no mapa.</span>}
      {chips.map(([texto, remover]) => (
        <span className="chip" key={remover.t}>
          <span>{texto}</span>
          <button
            type="button"
            aria-label={`Remover filtro ${texto}`}
            onClick={() => {
              despachar(remover)
              if (remover.t === 'removerCidade') onRemoverCidade?.()
            }}
          >
            ×
          </button>
        </span>
      ))}
    </div>
  )
}
