import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/cliente.ts'
import type { Selecao } from './filtros.ts'
import { useFiltros } from './useFiltros.ts'

/** Pedido de enquadramento para o mapa; `n` muda a cada pedido, mesmo com o alvo repetido. */
export interface Enquadramento {
  alvo: 'estado' | Selecao
  n: number
}

export type Escolher = (selecao: NonNullable<Selecao>, opcoes: { enquadrar: boolean }) => void

/** Escolha de cidade ou UC (busca, mapa, lista e detalhes). Use uma única instância, no App. */
export function useEscolher() {
  const { estado, despachar } = useFiltros()
  const [enquadrar, setEnquadrar] = useState<Enquadramento>({ alvo: 'estado', n: 0 })
  const [erro, setErro] = useState<string | null>(null)
  /** Nome da última UC escolhida: ela pode não estar no ranking filtrado. */
  const [ucEscolhida, setUcEscolhida] = useState<{ id: string; nome: string }>()
  const pendente = useRef<AbortController>(null)

  // Se a seleção ou a cidade mudarem por outro caminho, o detalhe em andamento perde a validade.
  useEffect(() => () => pendente.current?.abort(), [estado.selecao, estado.cidade])

  const escolher = useCallback<Escolher>(
    (selecao, opcoes) => {
      pendente.current?.abort()
      setErro(null)
      const pedirEnquadramento = () => {
        if (opcoes.enquadrar) setEnquadrar((e) => ({ alvo: selecao, n: e.n + 1 }))
      }

      if (selecao.tipo === 'municipio') {
        despachar({ t: 'selecionarMunicipio', id: selecao.id })
        pedirEnquadramento()
        return
      }

      const controle = new AbortController()
      pendente.current = controle
      // Só interessam o nome e as cidades, que não dependem de mês nem de entorno.
      const semFiltro = { mes: null, municipioId: null, esferas: [], grupo: null }
      api.detalheUc(selecao.id, semFiltro, 0, controle.signal).then(
        (uc) => {
          if (controle.signal.aborted) return
          setUcEscolhida({ id: selecao.id, nome: uc.nome })
          despachar({ t: 'selecionarUc', id: selecao.id, municipiosDaUc: uc.municipios.map((m) => Number(m.id)) })
          pedirEnquadramento()
        },
        (e: unknown) => {
          if (!controle.signal.aborted) setErro(e instanceof Error ? e.message : String(e))
        },
      )
    },
    [despachar],
  )

  /** Desiste do detalhe em andamento e apaga o erro dele (a seleção pode nem ter mudado). */
  const cancelar = useCallback(() => {
    pendente.current?.abort()
    setErro(null)
  }, [])

  const enquadrarEstado = useCallback(() => setEnquadrar((e) => ({ alvo: 'estado', n: e.n + 1 })), [])

  return { escolher, cancelar, enquadrar, enquadrarEstado, erro, ucEscolhida }
}
