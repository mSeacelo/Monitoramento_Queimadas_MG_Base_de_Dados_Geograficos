import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import App from './App.tsx'
import { FiltrosProvider } from './estado/FiltrosContext.tsx'
import type { Acao } from './estado/filtros.ts'
import { useFiltros } from './estado/useFiltros.ts'
import { fetchFalso, RESUMO } from './test/fetchFalso.ts'

/** Faz o papel das telas que ainda vão selecionar cidade e UC. */
function Disparar({ rotulo, acao }: { rotulo: string; acao: Acao }) {
  const { despachar } = useFiltros()
  return <button onClick={() => despachar(acao)}>{rotulo}</button>
}

function montar() {
  render(
    <FiltrosProvider>
      <App />
      <Disparar rotulo="escolher UC" acao={{ t: 'selecionarUc', id: 'federal-1', municipiosDaUc: [] }} />
      <Disparar rotulo="escolher cidade" acao={{ t: 'selecionarMunicipio', id: 2 }} />
    </FiltrosProvider>,
  )
  return userEvent.setup()
}

describe('App', () => {
  test('as abas trocam a seção visível', async () => {
    fetchFalso()
    const usuario = montar()
    expect(screen.getByRole('button', { name: 'Mapa e pesquisa' })).toHaveAttribute('aria-selected', 'true')
    expect(document.getElementById('banco')).not.toBeVisible()

    await usuario.click(screen.getByRole('button', { name: 'Banco de dados' }))
    expect(screen.getByRole('button', { name: 'Banco de dados' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: 'Mapa e pesquisa' })).toHaveAttribute('aria-selected', 'false')
    expect(document.getElementById('banco')).toBeVisible()
    expect(document.getElementById('mapa')).not.toBeVisible()
    expect(screen.getByRole('cell', { name: 'focos_municipios' })).toBeVisible()

    await usuario.click(screen.getByRole('button', { name: 'Iterações até o sistema web' }))
    expect(screen.getByRole('cell', { name: '6. Operação' })).toBeVisible()
  })

  test('usa os rankings para nomear a cidade nos chips e nos KPIs', async () => {
    const falso = fetchFalso()
    const usuario = montar()
    await usuario.click(screen.getByRole('button', { name: 'escolher cidade' }))
    expect(await screen.findByText('Cidade: Unaí')).toBeInTheDocument()
    expect(screen.getByText('focos em Unaí')).toBeInTheDocument()
    expect(falso).toHaveBeenCalledWith('/api/resumo?municipio=2', expect.anything())
  })

  test('enquanto o resumo recarrega os KPIs mostram travessões, não os números antigos', async () => {
    let responder!: () => void
    fetchFalso((url) =>
      url === '/api/resumo?municipio=2'
        ? new Promise<Response>((r) => {
            responder = () => r(Response.json({ ...RESUMO, totalFocos: 3 }))
          })
        : undefined,
    )
    const usuario = montar()
    const valorDe = (rotulo: string) => screen.getByText(rotulo).previousElementSibling?.textContent
    await waitFor(() => expect(valorDe('focos no período')).toBe('8'))

    await usuario.click(screen.getByRole('button', { name: 'escolher cidade' }))
    expect(await screen.findByText('focos em Unaí')).toBeInTheDocument()
    expect(valorDe('focos em Unaí')).toBe('–')
    expect(valorDe('focos dentro de UCs')).toBe('–')

    await act(async () => responder())
    await waitFor(() => expect(valorDe('focos em Unaí')).toBe('3'))
  })

  test('o aviso fica oculto sem erro e mostra a falha de uma busca', async () => {
    fetchFalso((url) =>
      url.startsWith('/api/resumo?mes') ? Response.json({ erro: 'mês inválido' }, { status: 400 }) : undefined,
    )
    const usuario = montar()
    const aviso = document.getElementById('aviso')!
    await screen.findByRole('option', { name: 'ago/2026' })
    expect(aviso).not.toBeVisible()

    await usuario.selectOptions(screen.getByRole('combobox', { name: /Mês/ }), 'ago/2026')
    await waitFor(() => expect(aviso).toHaveTextContent('mês inválido'))
    expect(aviso).toBeVisible()

    await usuario.selectOptions(screen.getByRole('combobox', { name: /Mês/ }), '')
    await waitFor(() => expect(aviso).not.toBeVisible())
  })

  test('o aviso mostra o erro mais recente', async () => {
    let falharMeses!: () => void
    fetchFalso((url) => {
      if (url === '/api/meses') {
        return new Promise<Response>((r) => {
          falharMeses = () => r(Response.json({ erro: 'erro dos meses' }, { status: 500 }))
        })
      }
      if (url === '/api/resumo') return Response.json({ erro: 'erro do resumo' }, { status: 500 })
    })
    montar()
    const aviso = document.getElementById('aviso')!
    await waitFor(() => expect(aviso).toHaveTextContent('erro do resumo'))
    await act(async () => falharMeses())
    await waitFor(() => expect(aviso).toHaveTextContent('erro dos meses'))
  })

  test('descarta a UC selecionada só depois que o novo ranking chega sem ela', async () => {
    let responder!: () => void
    fetchFalso((url) =>
      url === '/api/ranking/ucs?esferas=estadual,municipal'
        ? new Promise<Response>((r) => {
            responder = () => r(Response.json([]))
          })
        : undefined,
    )
    const usuario = montar()
    await usuario.click(screen.getByRole('button', { name: 'escolher UC' }))
    expect(await screen.findByText('UC: Parque Teste')).toBeInTheDocument()

    await usuario.click(screen.getByRole('checkbox', { name: 'Federal' }))
    expect(screen.getByText('UC: Parque Teste')).toBeInTheDocument()

    await act(async () => responder())
    await waitFor(() => expect(screen.queryByText(/^UC:/)).not.toBeInTheDocument())
  })

  test('mantém a UC escolhida que nunca esteve no ranking, nomeada pelo detalhe', async () => {
    const falso = fetchFalso((url) => (url.startsWith('/api/ranking/ucs') ? Response.json([]) : undefined))
    const usuario = montar()
    await screen.findByRole('option', { name: 'ago/2026' })
    await usuario.click(screen.getByRole('button', { name: 'escolher UC' }))
    expect(falso).toHaveBeenCalledWith('/api/ranking/ucs', expect.anything())
    expect(await screen.findByText('UC: Parque Teste')).toBeInTheDocument()
  })

  test('sem nome no ranking nem no detalhe o chip mostra o id', async () => {
    fetchFalso((url) => {
      if (url.startsWith('/api/ranking/ucs')) return Response.json([])
      if (url.startsWith('/api/ucs/')) return Response.json({ erro: 'falhou' }, { status: 500 })
    })
    const usuario = montar()
    await usuario.click(screen.getByRole('button', { name: 'escolher UC' }))
    expect(await screen.findByText('UC: federal-1')).toBeInTheDocument()
  })
})
