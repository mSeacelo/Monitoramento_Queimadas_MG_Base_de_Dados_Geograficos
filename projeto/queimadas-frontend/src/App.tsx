import { useState } from 'react'
import { api } from './api/cliente.ts'
import type { RankingMunicipio, RankingUc } from './api/tipos.ts'
import { useApi } from './api/useApi.ts'
import { AbaBanco } from './componentes/AbaBanco.tsx'
import { AbaIteracoes } from './componentes/AbaIteracoes.tsx'
import { Busca } from './componentes/Busca.tsx'
import { Chips } from './componentes/Chips.tsx'
import { Detalhes } from './componentes/Detalhes.tsx'
import { Kpis } from './componentes/Kpis.tsx'
import { Lista } from './componentes/Lista.tsx'
import { Mapa } from './componentes/Mapa.tsx'
import { PainelFiltros } from './componentes/PainelFiltros.tsx'
import { paraFiltroApi, type Selecao } from './estado/filtros.ts'
import { useDescartarUcForaDoFiltro } from './estado/useDescartarUcForaDoFiltro.ts'
import { useDetalhe } from './estado/useDetalhe.ts'
import { useEscolher } from './estado/useEscolher.ts'
import { useFiltros } from './estado/useFiltros.ts'
import { useUltimoErro } from './estado/useUltimoErro.ts'

const ABAS = [
  ['mapa', 'Mapa e pesquisa'],
  ['banco', 'Banco de dados'],
  ['plano', 'Iterações até o sistema web'],
] as const

// Referências estáveis enquanto os rankings não chegam.
const SEM_MUNICIPIOS: RankingMunicipio[] = []
const SEM_UCS: RankingUc[] = []

export default function App() {
  const [aba, setAba] = useState<(typeof ABAS)[number][0]>('mapa')
  const { estado } = useFiltros()

  // Buscas compartilhadas entre as telas. Nas deps vão só primitivos.
  const filtro = paraFiltroApi(estado)
  const { mes, municipioId, grupo } = filtro
  const esferas = filtro.esferas.join(',')
  const meses = useApi((s) => api.meses(s), [])
  const resumo = useApi((s) => api.resumo(filtro, s), [mes, municipioId, esferas, grupo])
  const municipios = useApi((s) => api.rankingMunicipios(filtro, s), [mes, esferas, grupo])
  const ucs = useApi((s) => api.rankingUcs(filtro, s), [mes, municipioId, esferas, grupo])

  const { escolher, cancelar, enquadrar, enquadrarEstado, erro: erroEscolha, ucEscolhida } = useEscolher()
  const { detalhe, erro: erroDetalhe, carregando: carregandoDetalhe } = useDetalhe()
  const [erroBusca, setErroBusca] = useState<string | null>(null)

  const [erroMapa, setErroMapa] = useState<string | null>(null)

  const erro = useUltimoErro([
    meses.erro,
    resumo.erro,
    municipios.erro,
    ucs.erro,
    erroBusca,
    erroEscolha,
    erroDetalhe,
    erroMapa,
  ])
  useDescartarUcForaDoFiltro(ucs.dados, ucs.carregando)

  const nomeCidade = municipios.dados?.find((m) => m.id === estado.cidade)?.nome
  const ucId = estado.selecao?.tipo === 'uc' ? estado.selecao.id : null
  const nomeUc =
    ucs.dados?.find((u) => u.id === ucId)?.nome ??
    (detalhe?.tipo === 'uc' ? detalhe.dados.nome : undefined) ??
    (ucEscolhida?.id === ucId ? ucEscolhida?.nome : undefined)
  const alvo = enquadrar.alvo
  const escolherEEnquadrar = (s: NonNullable<Selecao>) => escolher(s, { enquadrar: true })

  return (
    <>
      <header>
        <h1>Queimadas e Unidades de Conservação em Minas Gerais</h1>
        <div id="aviso" role="status" hidden={!erro}>
          {erro}
        </div>
        <nav id="abas">
          {ABAS.map(([id, rotulo]) => (
            <button type="button" key={id} aria-selected={aba === id} onClick={() => setAba(id)}>
              {rotulo}
            </button>
          ))}
        </nav>
      </header>
      <main>
        <section id="mapa" hidden={aba !== 'mapa'}>
          <Busca
            onErro={setErroBusca}
            onEscolher={(r) =>
              escolherEEnquadrar(r.tipo === 'uc' ? { tipo: 'uc', id: r.id } : { tipo: 'municipio', id: Number(r.id) })
            }
          />
          <Chips nomeCidade={nomeCidade} nomeUc={nomeUc} onRemoverCidade={enquadrarEstado} />
          <div className="layout">
            <PainelFiltros
              meses={meses.dados ?? []}
              onLimpar={() => {
                cancelar()
                enquadrarEstado()
              }}
            />
            <div>
              <Kpis resumo={resumo.carregando ? undefined : resumo.dados} nomeCidade={nomeCidade} />
              {/* Os data-* expõem o pedido de enquadramento aos testes, já que o mapa é um canvas. */}
              <div
                id="area-mapa"
                data-enquadrar={typeof alvo === 'object' && alvo ? `${alvo.tipo}:${alvo.id}` : 'estado'}
                data-enquadrar-n={enquadrar.n}
              >
                <Mapa
                  municipios={municipios.dados ?? SEM_MUNICIPIOS}
                  ucsVisiveis={ucs.dados ?? SEM_UCS}
                  enquadrar={enquadrar}
                  onEscolher={(s) => escolher(s, { enquadrar: false })}
                  onEnquadrarEstado={enquadrarEstado}
                  onErro={setErroMapa}
                />
              </div>
            </div>
            <aside>
              <Detalhes
                detalhe={detalhe}
                carregando={carregandoDetalhe}
                nome={estado.selecao?.tipo === 'municipio' ? nomeCidade : nomeUc}
                meses={meses.dados ?? []}
                onEscolher={escolherEEnquadrar}
              />
              <Lista ucs={ucs.dados} municipios={municipios.dados} onEscolher={escolherEEnquadrar} />
            </aside>
          </div>
        </section>
        <section id="banco" hidden={aba !== 'banco'}>
          <AbaBanco />
        </section>
        <section id="plano" hidden={aba !== 'plano'}>
          <AbaIteracoes />
        </section>
      </main>
    </>
  )
}
