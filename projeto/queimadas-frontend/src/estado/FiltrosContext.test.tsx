import { act, renderHook } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { estadoInicial } from './filtros.ts'
import { FiltrosProvider } from './FiltrosContext.tsx'
import { useFiltros } from './useFiltros.ts'

test('fornece o estado e aplica as ações', () => {
  const { result } = renderHook(() => useFiltros(), { wrapper: FiltrosProvider })
  expect(result.current.estado).toBe(estadoInicial)
  act(() => result.current.despachar({ t: 'selecionarMunicipio', id: 2 }))
  expect(result.current.estado.cidade).toBe(2)
})

test('o valor do contexto é estável entre renders sem mudança de estado', () => {
  const { result, rerender } = renderHook(() => useFiltros(), { wrapper: FiltrosProvider })
  const antes = result.current
  rerender()
  expect(result.current).toBe(antes)
})

test('useFiltros fora do provider lança erro claro', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  expect(() => renderHook(() => useFiltros())).toThrow('useFiltros deve ser usado dentro de <FiltrosProvider>')
  vi.restoreAllMocks()
})
