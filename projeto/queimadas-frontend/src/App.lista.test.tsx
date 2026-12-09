import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import App from './App.tsx'
import { FiltrosProvider } from './estado/FiltrosContext.tsx'
import { fetchFalso } from './test/fetchFalso.ts'

const APA = {
  id: 'estadual-7',
  nome: 'APA Sete',
  esfera: 'Estadual',
  grupo: 'Uso Sustentável',
  categoria: null,
  focos: 2,
  focosEntorno: 0,
  municipios: [{ id: '2', nome: 'Unaí', esfera: 'Cidade', focos: 3 }],
  serie: [{ mes: '2026-08', focos: 2 }],
}

function montar(responder: (url: string) => Response | undefined = () => undefined) {
  fetchFalso(
    (url) =>
      responder(url) ??
      (url.startsWith('/api/ucs/estadual-7')
        ? Response.json(APA)
        : url.startsWith('/api/municipios/2')
          ? Response.json({
              id: 2,
              nome: 'Unaí',
              focos: 3,
              ucs: [{ id: 'estadual-7', nome: 'APA Sete', esfera: 'Estadual', focos: 2 }],
              serie: [],
            })
          : undefined),
  )
  render(
    <FiltrosProvider>
      <App />
    </FiltrosProvider>,
  )
  return userEvent.setup()
}

const enquadramento = () => {
  const { enquadrar, enquadrarN } = document.getElementById('area-mapa')!.dataset
  return [enquadrar, Number(enquadrarN)]
}
const detalhes = () => within(document.getElementById('det')!)

describe('App com lista e detalhes', () => {
  test('escolher na lista e nos botões do detalhe enquadra; o chip usa o nome fora do ranking', async () => {
    const usuario = montar()
    await usuario.click(screen.getByRole('button', { name: 'Cidades' }))
    await usuario.click(await screen.findByRole('row', { name: /Unaí/ }))
    expect(enquadramento()).toEqual(['municipio:2', 1])
    expect(await detalhes().findByText('Cidade · 3 focos no período')).toBeInTheDocument()
    expect(detalhes().getByText('Série mensal ago/2026 a set/2026 (máx. 0)')).toBeInTheDocument()

    await usuario.click(detalhes().getByRole('button', { name: 'APA Sete · 2' }))
    expect(await screen.findByText('UC: APA Sete')).toBeInTheDocument()
    expect(enquadramento()).toEqual(['uc:estadual-7', 2])
    expect(screen.getByText('Cidade: Unaí')).toBeInTheDocument()

    await usuario.click(await detalhes().findByRole('button', { name: 'Unaí · 3' }))
    expect(enquadramento()).toEqual(['municipio:2', 3])
  })

  test('o erro do detalhe vai para o aviso', async () => {
    const usuario = montar((url) =>
      url.startsWith('/api/municipios/') ? Response.json({ erro: 'erro do detalhe' }, { status: 500 }) : undefined,
    )
    await usuario.click(screen.getByRole('button', { name: 'Cidades' }))
    await usuario.click(await screen.findByRole('row', { name: /Unaí/ }))
    await waitFor(() => expect(document.getElementById('aviso')).toHaveTextContent('erro do detalhe'))
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(document.getElementById('aviso')).not.toBeVisible()
  })
})
