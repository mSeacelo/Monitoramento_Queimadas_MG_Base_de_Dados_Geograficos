import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { useApi } from './useApi.ts'

/** Cada chamada fica pendente até o teste resolver ou rejeitar. */
function carregadorManual() {
  const chamadas: { chave: string; signal: AbortSignal; resolver: (v: string) => void; rejeitar: (e: Error) => void }[] = []
  const carregar = (chave: string) => (signal: AbortSignal) =>
    new Promise<string>((resolver, rejeitar) => chamadas.push({ chave, signal, resolver, rejeitar }))
  return { chamadas, carregar }
}

function montar() {
  const { chamadas, carregar } = carregadorManual()
  const hook = renderHook(({ chave }) => useApi(carregar(chave), [chave]), { initialProps: { chave: 'a' } })
  return { chamadas, ...hook }
}

test('começa carregando e entrega os dados', async () => {
  const { chamadas, result } = montar()
  expect(result.current).toEqual({ dados: undefined, erro: null, carregando: true })
  chamadas[0].resolver('A')
  await waitFor(() => expect(result.current).toEqual({ dados: 'A', erro: null, carregando: false }))
})

test('não recarrega quando as deps não mudam', () => {
  const { chamadas, rerender } = montar()
  rerender({ chave: 'a' })
  expect(chamadas).toHaveLength(1)
})

test('aborta a anterior, ignora a resposta atrasada e mantém os dados antigos enquanto carrega', async () => {
  const { chamadas, result, rerender } = montar()
  chamadas[0].resolver('A')
  await waitFor(() => expect(result.current.dados).toBe('A'))

  rerender({ chave: 'b' })
  expect(result.current).toEqual({ dados: 'A', erro: null, carregando: true })
  rerender({ chave: 'c' })
  expect(chamadas.map((c) => c.chave)).toEqual(['a', 'b', 'c'])
  expect(chamadas[1].signal.aborted).toBe(true)

  chamadas[2].resolver('C')
  await waitFor(() => expect(result.current.dados).toBe('C'))
  await act(async () => chamadas[1].resolver('B'))
  expect(result.current).toEqual({ dados: 'C', erro: null, carregando: false })
})

test('ignora a rejeição atrasada de uma requisição abortada', async () => {
  const { chamadas, result, rerender } = montar()
  rerender({ chave: 'b' })
  expect(chamadas[0].signal.aborted).toBe(true)

  chamadas[1].resolver('B')
  await waitFor(() => expect(result.current.dados).toBe('B'))
  await act(async () => chamadas[0].rejeitar(new Error('atrasada')))
  expect(result.current).toEqual({ dados: 'B', erro: null, carregando: false })
})

test('expõe a mensagem de erro e limpa no pedido seguinte', async () => {
  const { chamadas, result, rerender } = montar()
  chamadas[0].rejeitar(new Error('mes inválido'))
  await waitFor(() => expect(result.current).toEqual({ dados: undefined, erro: 'mes inválido', carregando: false }))
  rerender({ chave: 'b' })
  expect(result.current).toEqual({ dados: undefined, erro: null, carregando: true })
})

test('aborta ao desmontar', () => {
  const { chamadas, unmount } = montar()
  const abortar = vi.fn()
  chamadas[0].signal.addEventListener('abort', abortar)
  unmount()
  expect(abortar).toHaveBeenCalled()
})
