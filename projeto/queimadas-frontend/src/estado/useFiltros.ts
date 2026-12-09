// Separado do provider para que o arquivo .tsx exporte só componentes (react-refresh).
import { createContext, useContext, type Dispatch } from 'react'
import type { Acao, EstadoFiltros } from './filtros.ts'

export interface ValorFiltros {
  estado: EstadoFiltros
  despachar: Dispatch<Acao>
}

export const FiltrosContext = createContext<ValorFiltros | null>(null)

export function useFiltros(): ValorFiltros {
  const valor = useContext(FiltrosContext)
  if (!valor) throw new Error('useFiltros deve ser usado dentro de <FiltrosProvider>')
  return valor
}
