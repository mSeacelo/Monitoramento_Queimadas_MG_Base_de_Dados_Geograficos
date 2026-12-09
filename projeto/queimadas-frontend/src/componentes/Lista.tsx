import type { RankingMunicipio, RankingUc } from '../api/tipos.ts'
import type { Selecao } from '../estado/filtros.ts'
import { useFiltros } from '../estado/useFiltros.ts'
import { baixarCsv, gerarCsv } from '../util/csv.ts'
import { numero } from '../util/formatacao.ts'

const ABAS = [
  ['ucs', 'UCs'],
  ['cidades', 'Cidades'],
] as const

/** Sem os dados da aba (primeira carga ou erro) a tabela fica vazia e o CSV, desabilitado. */
export function Lista({
  ucs,
  municipios,
  onEscolher,
}: {
  ucs?: RankingUc[]
  municipios?: RankingMunicipio[]
  onEscolher: (selecao: NonNullable<Selecao>) => void
}) {
  const { estado, despachar } = useFiltros()
  const { abaLista, minFocos, soComUc, cidade, selecao } = estado

  const linhas =
    abaLista === 'ucs'
      ? ucs?.map((u) => ({ alvo: { tipo: 'uc' as const, id: u.id }, nome: u.nome, esfera: u.esfera, focos: u.focos }))
      : municipios
          ?.filter((m) => m.focos >= minFocos && (!soComUc || m.temUc) && (cidade === null || m.id === cidade))
          .sort((a, b) => b.focos - a.focos)
          .map((m) => ({
            alvo: { tipo: 'municipio' as const, id: m.id },
            nome: m.nome,
            esfera: 'Cidade' as const,
            focos: m.focos,
          }))

  return (
    <div className="card">
      <div className="tabs">
        {ABAS.map(([aba, rotulo]) => (
          <button
            type="button"
            key={aba}
            aria-selected={abaLista === aba}
            onClick={() => despachar({ t: 'definirAbaLista', aba })}
          >
            {rotulo}
          </button>
        ))}
        <button
          type="button"
          title="Baixar a lista em CSV"
          disabled={!linhas}
          onClick={() => linhas && baixarCsv(`${abaLista}_focos.csv`, gerarCsv(linhas))}
        >
          CSV
        </button>
      </div>
      <div className="lista">
        <table>
          <tbody>
            {linhas?.map(({ alvo, nome, esfera, focos }) => (
              <tr
                key={alvo.id}
                className={selecao?.tipo === alvo.tipo && selecao.id === alvo.id ? 'cl sel' : 'cl'}
                tabIndex={0}
                onClick={() => onEscolher(alvo)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onEscolher(alvo)
                }}
              >
                <td>
                  {nome}
                  {esfera !== 'Cidade' && (
                    <>
                      {' '}
                      <span className={`tag ${esfera}`}>{esfera}</span>
                    </>
                  )}
                </td>
                <td className="n">{numero(focos)}</td>
              </tr>
            ))}
            {linhas?.length === 0 && (
              <tr>
                <td className="mut">Nenhum resultado com estes filtros.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
