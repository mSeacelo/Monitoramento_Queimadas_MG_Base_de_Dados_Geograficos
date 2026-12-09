import { useEffect, useRef } from 'react'
import type { RankingUc } from '../api/tipos.ts'
import { useFiltros } from './useFiltros.ts'

/**
 * Desfaz a seleção quando a UC sai do ranking (mudança de esfera ou grupo).
 * Uma UC que nunca apareceu no ranking é mantida: foi escolhida assim de propósito.
 */
export function useDescartarUcForaDoFiltro(ranking: RankingUc[] | undefined, carregando: boolean) {
  const { estado, despachar } = useFiltros()
  const id = estado.selecao?.tipo === 'uc' ? estado.selecao.id : null
  const vista = useRef<string | null>(null)

  useEffect(() => {
    if (id === null) {
      vista.current = null
      return
    }
    // Durante a recarga o ranking ainda é o do filtro anterior.
    if (carregando || !ranking) return
    if (ranking.some((uc) => uc.id === id)) vista.current = id
    else if (vista.current === id) despachar({ t: 'ucForaDoFiltro', id })
  }, [id, ranking, carregando, despachar])
}
