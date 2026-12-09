import { api } from '../api/cliente.ts'
import type { DetalheMunicipio, DetalheUc } from '../api/tipos.ts'
import { useApi } from '../api/useApi.ts'
import { paraFiltroApi } from './filtros.ts'
import { useFiltros } from './useFiltros.ts'

export type Detalhe = { tipo: 'uc'; dados: DetalheUc } | { tipo: 'municipio'; dados: DetalheMunicipio }

/**
 * Detalhe da seleção atual. Enquanto carrega, `detalhe` fica `undefined`:
 * o resultado anterior seria de outra seleção ou de outros filtros.
 */
export function useDetalhe() {
  const { estado } = useFiltros()
  const { selecao, bufferKm } = estado
  const filtro = paraFiltroApi(estado)
  const ehUc = selecao?.tipo === 'uc'

  // A UC depende de mês e entorno; a cidade, de mês, esferas e grupo.
  const { dados, erro, carregando } = useApi<Detalhe | undefined>(
    async (s) => {
      if (selecao?.tipo === 'uc') {
        return { tipo: 'uc', dados: await api.detalheUc(selecao.id, filtro, bufferKm, s) }
      }
      if (selecao) return { tipo: 'municipio', dados: await api.detalheMunicipio(selecao.id, filtro, s) }
      return undefined
    },
    [selecao?.tipo, selecao?.id, filtro.mes, ehUc ? bufferKm : filtro.esferas.join(','), ehUc ? null : filtro.grupo],
  )

  return { detalhe: carregando ? undefined : dados, erro, carregando }
}
