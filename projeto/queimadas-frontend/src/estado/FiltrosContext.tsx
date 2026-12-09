import { useMemo, useReducer, type ReactNode } from 'react'
import { estadoInicial, reduzir } from './filtros.ts'
import { FiltrosContext } from './useFiltros.ts'

export function FiltrosProvider({ children }: { children: ReactNode }) {
  const [estado, despachar] = useReducer(reduzir, estadoInicial)
  const valor = useMemo(() => ({ estado, despachar }), [estado])
  return <FiltrosContext.Provider value={valor}>{children}</FiltrosContext.Provider>
}
