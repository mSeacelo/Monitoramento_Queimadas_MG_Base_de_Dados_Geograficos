import { act, renderHook } from '@testing-library/react'
import { expect, test } from 'vitest'
import { FiltrosProvider } from './FiltrosContext.tsx'
import { useEscolher } from './useEscolher.ts'
import { useFiltros } from './useFiltros.ts'

const useTudo = () => ({ ...useFiltros(), ...useEscolher() })

test('sem enquadrar seleciona mas não pede enquadramento; a função é estável', () => {
  const { result } = renderHook(useTudo, { wrapper: FiltrosProvider })
  const { escolher } = result.current
  act(() => result.current.escolher({ tipo: 'municipio', id: 2 }, { enquadrar: false }))
  expect(result.current.estado.selecao).toEqual({ tipo: 'municipio', id: 2 })
  expect(result.current.enquadrar).toEqual({ alvo: 'estado', n: 0 })
  expect(result.current.escolher).toBe(escolher)
})
