import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { fetchFalso } from '../test/fetchFalso.ts'
import { Busca } from './Busca.tsx'

const ITENS = [
  { tipo: 'municipio', id: '2', nome: 'Unaí', rotulo: 'Cidade' },
  { tipo: 'uc', id: 'federal-1', nome: 'Parque Nacional Teste', rotulo: 'Federal' },
]

function montar(responder: (url: string) => Response | Promise<Response> = () => Response.json(ITENS)) {
  const falso = fetchFalso(responder)
  const onEscolher = vi.fn()
  const onErro = vi.fn()
  render(<Busca onEscolher={onEscolher} onErro={onErro} />)
  const campo = screen.getByRole('combobox')
  return { falso, onEscolher, onErro, campo, usuario: userEvent.setup() }
}

const esperarDebounce = () => act(() => new Promise((r) => setTimeout(r, 300)))

describe('Busca', () => {
  test('o campo vem fechado, com os atributos do protótipo', () => {
    const { campo } = montar()
    expect(campo).toHaveAttribute('type', 'search')
    expect(campo).toHaveAttribute('placeholder', 'Pesquisar unidade de conservação ou cidade (ex.: parque, Unaí, APA)…')
    expect(campo).toHaveAttribute('aria-expanded', 'false')
    expect(campo).toHaveAttribute('aria-controls', 'sug')
  })

  test('após o debounce faz uma só requisição e mostra as opções com a tag', async () => {
    const { falso, campo, usuario } = montar()
    await usuario.type(campo, 'una')
    expect(falso).not.toHaveBeenCalled()

    const opcoes = await screen.findAllByRole('option')
    expect(opcoes).toHaveLength(2)
    expect(campo).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('listbox')).toBeVisible()
    expect(opcoes[0]).toHaveTextContent('Unaí')
    expect(screen.getByText('Cidade')).toHaveClass('tag', 'Cidade')
    expect(screen.getByText('Federal')).toHaveClass('tag', 'Federal')
    expect(falso).toHaveBeenCalledTimes(1)
    expect(falso).toHaveBeenCalledWith('/api/busca?q=una', expect.anything())
  })

  test('setas movem o item ativo e Enter o escolhe, limpando o campo', async () => {
    const { onEscolher, campo, usuario } = montar()
    await usuario.type(campo, 'una')
    const opcoes = await screen.findAllByRole('option')

    await usuario.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
    expect(opcoes[1]).toHaveClass('on')
    expect(opcoes[1]).toHaveAttribute('aria-selected', 'true')
    expect(campo).toHaveAttribute('aria-activedescendant', opcoes[1].id)
    await usuario.keyboard('{ArrowUp}')
    expect(opcoes[0]).toHaveClass('on')
    expect(opcoes[1]).not.toHaveClass('on')

    await usuario.keyboard('{ArrowDown}{Enter}')
    expect(onEscolher).toHaveBeenCalledExactlyOnceWith(ITENS[1])
    expect(campo).toHaveValue('')
    expect(campo).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
  })

  test('Enter sem item ativo escolhe o primeiro', async () => {
    const { onEscolher, campo, usuario } = montar()
    await usuario.type(campo, 'una')
    await screen.findAllByRole('option')
    await usuario.keyboard('{Enter}')
    expect(onEscolher).toHaveBeenCalledExactlyOnceWith(ITENS[0])
  })

  test('clicar numa opção a escolhe sem que o blur cancele', async () => {
    const { onEscolher, campo, usuario } = montar()
    await usuario.type(campo, 'una')
    await usuario.click(await screen.findByRole('option', { name: /Parque/ }))
    expect(onEscolher).toHaveBeenCalledExactlyOnceWith(ITENS[1])
    expect(campo).toHaveValue('')
    expect(campo).toHaveFocus()
  })

  test('Escape fecha a lista sem apagar o texto; a seta reabre', async () => {
    const { onEscolher, campo, usuario } = montar()
    await usuario.type(campo, 'una')
    await screen.findAllByRole('option')
    await usuario.keyboard('{Escape}')
    expect(campo).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
    expect(campo).toHaveValue('una')

    await usuario.keyboard('{Enter}')
    expect(onEscolher).not.toHaveBeenCalled()
    await usuario.keyboard('{ArrowDown}')
    expect(screen.getAllByRole('option')).toHaveLength(2)
  })

  test('o blur fecha a lista e o foco a reabre', async () => {
    const { campo, usuario } = montar()
    await usuario.type(campo, 'una')
    await screen.findAllByRole('option')
    fireEvent.blur(campo)
    expect(campo).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
    fireEvent.focus(campo)
    expect(screen.getAllByRole('option')).toHaveLength(2)
  })

  test('sem resultados mostra "Nada encontrado."', async () => {
    const { campo, usuario } = montar(() => Response.json([]))
    await usuario.type(campo, 'xyz')
    expect(await screen.findByText('Nada encontrado.')).toBeVisible()
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
  })

  test('texto em branco não consulta a API', async () => {
    const { falso, campo, usuario } = montar()
    await usuario.type(campo, '   ')
    await esperarDebounce()
    expect(falso).not.toHaveBeenCalled()
    expect(campo).toHaveAttribute('aria-expanded', 'false')
  })

  test('aborta a requisição antiga e ignora a resposta dela', async () => {
    let responderAntiga!: () => void
    const { falso, campo, usuario } = montar((url) =>
      url === '/api/busca?q=un'
        ? new Promise<Response>((r) => {
            responderAntiga = () => r(Response.json([ITENS[0]]))
          })
        : Response.json([ITENS[1]]),
    )
    await usuario.type(campo, 'un')
    await esperarDebounce()
    const sinal = (falso.mock.calls[0] as unknown as [string, RequestInit])[1].signal!
    expect(sinal.aborted).toBe(false)

    await usuario.type(campo, 'a')
    expect(sinal.aborted).toBe(true)
    expect(await screen.findByRole('option', { name: /Parque/ })).toBeInTheDocument()
    await act(async () => responderAntiga())
    expect(screen.queryByRole('option', { name: /Unaí/ })).not.toBeInTheDocument()
  })

  test('informa o erro da API e o retira quando o texto muda', async () => {
    const { onErro, campo, usuario } = montar(() => Response.json({ erro: 'termo inválido' }, { status: 400 }))
    await usuario.type(campo, 'una')
    await esperarDebounce()
    expect(onErro).toHaveBeenLastCalledWith('termo inválido')
    expect(campo).toHaveAttribute('aria-expanded', 'false')

    await usuario.clear(campo)
    expect(onErro).toHaveBeenLastCalledWith(null)
  })
})
