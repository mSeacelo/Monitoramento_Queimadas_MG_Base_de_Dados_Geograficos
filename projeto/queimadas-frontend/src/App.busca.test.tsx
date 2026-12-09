import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import App from './App.tsx'
import { FiltrosProvider } from './estado/FiltrosContext.tsx'
import { fetchFalso } from './test/fetchFalso.ts'

const CIDADE = { tipo: 'municipio', id: '2', nome: 'Unaí', rotulo: 'Cidade' }
const UC = { tipo: 'uc', id: 'estadual-7', nome: 'APA da Busca', rotulo: 'Estadual' }

const detalhe = (municipios: string[] = ['2']) =>
  Response.json({
    id: 'estadual-7',
    nome: 'APA do Detalhe',
    esfera: 'Estadual',
    grupo: null,
    focos: 0,
    focosEntorno: 0,
    municipios: municipios.map((id) => ({ id, nome: 'x', esfera: 'Cidade', focos: 0 })),
    serie: [],
  })

function montar(detalheUc: () => Response | Promise<Response> = () => detalhe()) {
  const falso = fetchFalso((url) => {
    if (url.startsWith('/api/busca')) return Response.json([CIDADE, UC])
    if (url.startsWith('/api/ucs/')) return detalheUc()
  })
  render(
    <FiltrosProvider>
      <App />
    </FiltrosProvider>,
  )
  const usuario = userEvent.setup()
  const escolher = async (nome: RegExp) => {
    await usuario.type(screen.getByRole('combobox', { name: /Pesquisar/ }), 'a')
    await usuario.click(await screen.findByRole('option', { name: nome }))
  }
  return { falso, usuario, escolher }
}

/** O pedido de enquadramento entregue ao mapa. */
const enquadramento = () => {
  const { enquadrar, enquadrarN } = document.getElementById('area-mapa')!.dataset
  return [enquadrar, Number(enquadrarN)]
}

describe('App com busca', () => {
  test('escolher cidade seleciona e pede enquadramento a cada escolha', async () => {
    const { escolher } = montar()
    expect(enquadramento()).toEqual(['estado', 0])
    await escolher(/Unaí/)
    expect(screen.getByText('Cidade: Unaí')).toBeInTheDocument()
    expect(enquadramento()).toEqual(['municipio:2', 1])
    await escolher(/Unaí/)
    expect(enquadramento()).toEqual(['municipio:2', 2])
  })

  test('escolher UC usa o detalhe: mantém a cidade que ela toca e nomeia o chip fora do ranking', async () => {
    const { falso, escolher } = montar()
    await escolher(/Unaí/)
    await escolher(/APA/)
    expect(await screen.findByText('UC: APA do Detalhe')).toBeInTheDocument()
    expect(screen.getByText('Cidade: Unaí')).toBeInTheDocument()
    expect(enquadramento()).toEqual(['uc:estadual-7', 2])
    expect(falso).toHaveBeenCalledWith('/api/ucs/estadual-7?buffer=0', expect.anything())
  })

  test('escolher UC fora da cidade limpa a cidade', async () => {
    const { escolher } = montar(() => detalhe(['9']))
    await escolher(/Unaí/)
    await escolher(/APA/)
    expect(await screen.findByText('UC: APA do Detalhe')).toBeInTheDocument()
    expect(screen.queryByText(/^Cidade:/)).not.toBeInTheDocument()
  })

  test('falha no detalhe vai para o aviso e não seleciona', async () => {
    const { escolher } = montar(() => Response.json({ erro: 'UC não encontrada' }, { status: 404 }))
    await escolher(/APA/)
    await waitFor(() => expect(document.getElementById('aviso')).toHaveTextContent('UC não encontrada'))
    expect(screen.queryByText(/^UC:/)).not.toBeInTheDocument()
    expect(enquadramento()).toEqual(['estado', 0])
    await escolher(/Unaí/)
    expect(document.getElementById('aviso')).not.toBeVisible()
  })

  test.each(['outra escolha', 'limpar filtros'])('ignora o detalhe que chega depois de %s', async (depois) => {
    let responder!: () => void
    const { usuario, escolher } = montar(
      () =>
        new Promise<Response>((r) => {
          responder = () => r(detalhe())
        }),
    )
    if (depois === 'limpar filtros') await escolher(/Unaí/)
    await escolher(/APA/)
    if (depois === 'limpar filtros') await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    else await escolher(/Unaí/)
    const antes = enquadramento()
    await act(async () => responder())
    expect(screen.queryByText(/^UC:/)).not.toBeInTheDocument()
    expect(enquadramento()).toEqual(antes)
  })

  test.each(['Estado', 'Remover filtro Cidade: Unaí', 'Limpar filtros'])(
    'o botão "%s" pede o enquadramento do estado',
    async (botao) => {
      const { usuario, escolher } = montar()
      await escolher(/Unaí/)
      await usuario.click(screen.getByRole('button', { name: botao }))
      expect(enquadramento()).toEqual(['estado', 2])
    },
  )

  test.each(['municipios', 'ucs', 'focos'])('o erro de geo/%s aparece no aviso', async (camada) => {
    fetchFalso((url) =>
      url === `/api/geo/${camada}` ? Response.json({ erro: `erro de ${camada}` }, { status: 500 }) : undefined,
    )
    render(
      <FiltrosProvider>
        <App />
      </FiltrosProvider>,
    )
    await waitFor(() => expect(document.getElementById('aviso')).toHaveTextContent(`erro de ${camada}`))
  })

  test('o erro da busca aparece no aviso', async () => {
    fetchFalso((url) =>
      url.startsWith('/api/busca') ? Response.json({ erro: 'erro da busca' }, { status: 500 }) : undefined,
    )
    render(
      <FiltrosProvider>
        <App />
      </FiltrosProvider>,
    )
    await userEvent.setup().type(screen.getByRole('combobox', { name: /Pesquisar/ }), 'a')
    await waitFor(() => expect(document.getElementById('aviso')).toHaveTextContent('erro da busca'))
  })

  test.each(['chega depois', 'falha'])(
    'Limpar filtros sem seleção prévia cancela o detalhe pendente (%s)',
    async (caso) => {
      let responder!: () => void
      const resposta = () =>
        caso === 'falha' ? Response.json({ erro: 'UC não encontrada' }, { status: 404 }) : detalhe()
      const { usuario, escolher } = montar(
        () =>
          new Promise<Response>((r) => {
            responder = () => r(resposta())
          }),
      )
      await escolher(/APA/)
      await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
      await act(async () => responder())
      expect(screen.queryByText(/^UC:/)).not.toBeInTheDocument()
      expect(enquadramento()).toEqual(['estado', 1])
      expect(document.getElementById('aviso')).not.toBeVisible()
    },
  )

  test('Limpar filtros apaga o erro de um detalhe que já tinha falhado', async () => {
    const { usuario, escolher } = montar(() => Response.json({ erro: 'UC não encontrada' }, { status: 404 }))
    await escolher(/APA/)
    await waitFor(() => expect(document.getElementById('aviso')).toHaveTextContent('UC não encontrada'))
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(document.getElementById('aviso')).not.toBeVisible()
  })
})
