import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { RankingMunicipio, RankingUc } from '../api/tipos.ts'
import type { Acao } from '../estado/filtros.ts'
import { FiltrosProvider } from '../estado/FiltrosContext.tsx'
import { useFiltros } from '../estado/useFiltros.ts'
import * as csv from '../util/csv.ts'
import { Lista } from './Lista.tsx'

const UCS: RankingUc[] = [
  { id: 'federal-1', nome: 'Parque Teste', esfera: 'Federal', grupo: null, focos: 1200 },
  { id: 'estadual-2', nome: 'APA Dois', esfera: 'Estadual', grupo: null, focos: 0 },
]
const CIDADES: RankingMunicipio[] = [
  { id: 2, nome: 'Unaí', focos: 3, temUc: true },
  { id: 1, nome: 'Alfa', focos: 4, temUc: false },
  { id: 3, nome: 'Beta', focos: 9, temUc: true },
]

function Disparar({ acoes }: { acoes: Acao[] }) {
  const { despachar } = useFiltros()
  return <button onClick={() => acoes.forEach(despachar)}>preparar</button>
}

async function montar(acoes: Acao[] = [], ucs?: RankingUc[], municipios?: RankingMunicipio[]) {
  const onEscolher = vi.fn()
  render(
    <FiltrosProvider>
      <Disparar acoes={acoes} />
      <Lista ucs={ucs} municipios={municipios} onEscolher={onEscolher} />
    </FiltrosProvider>,
  )
  const usuario = userEvent.setup()
  await usuario.click(screen.getByRole('button', { name: 'preparar' }))
  return { usuario, onEscolher }
}

const linhas = () => screen.queryAllByRole('row').map((r) => r.textContent)
const VAZIO = 'Nenhum resultado com estes filtros.'
const ABA_CIDADES: Acao = { t: 'definirAbaLista', aba: 'cidades' }

afterEach(() => vi.restoreAllMocks())

describe('Lista', () => {
  test('aba UCs mostra nome, esfera e focos; clique e Enter escolhem', async () => {
    const { usuario, onEscolher } = await montar([], UCS, CIDADES)
    expect(screen.getByRole('button', { name: 'UCs' })).toHaveAttribute('aria-selected', 'true')
    expect(linhas()).toEqual(['Parque Teste Federal1.200', 'APA Dois Estadual0'])
    expect(screen.getByText('Federal')).toHaveClass('tag', 'Federal')
    expect(screen.getByRole('cell', { name: '1.200' })).toHaveClass('n')

    const [primeira, segunda] = screen.getAllByRole('row')
    expect(primeira).toHaveClass('cl')
    expect(primeira).toHaveAttribute('tabindex', '0')
    await usuario.click(primeira)
    expect(onEscolher).toHaveBeenLastCalledWith({ tipo: 'uc', id: 'federal-1' })
    segunda.focus()
    await usuario.keyboard('{Enter}')
    expect(onEscolher).toHaveBeenLastCalledWith({ tipo: 'uc', id: 'estadual-2' })
  })

  test('aba Cidades filtra pelo mínimo, ordena por focos e Enter escolhe', async () => {
    const { usuario, onEscolher } = await montar([{ t: 'definirMin', min: 4 }], UCS, CIDADES)
    await usuario.click(screen.getByRole('button', { name: 'Cidades' }))
    expect(screen.getByRole('button', { name: 'Cidades' })).toHaveAttribute('aria-selected', 'true')
    expect(linhas()).toEqual(['Beta9', 'Alfa4'])
    screen.getByRole('row', { name: /Alfa/ }).focus()
    await usuario.keyboard('{Enter}')
    expect(onEscolher).toHaveBeenCalledWith({ tipo: 'municipio', id: 1 })
  })

  test('filtra por "só com UC"', async () => {
    await montar([ABA_CIDADES, { t: 'definirSoComUc', v: true }], UCS, CIDADES)
    expect(linhas()).toEqual(['Beta9', 'Unaí3'])
  })

  test('com cidade selecionada mostra só ela, marcada', async () => {
    await montar([ABA_CIDADES, { t: 'selecionarMunicipio', id: 2 }], UCS, CIDADES)
    expect(linhas()).toEqual(['Unaí3'])
    expect(screen.getByRole('row')).toHaveClass('sel')
  })

  test('marca a UC selecionada', async () => {
    await montar([{ t: 'selecionarUc', id: 'estadual-2', municipiosDaUc: [] }], UCS, CIDADES)
    const [primeira, segunda] = screen.getAllByRole('row')
    expect(primeira).not.toHaveClass('sel')
    expect(segunda).toHaveClass('sel')
  })

  test.each([
    ['UCs', []],
    ['Cidades', [ABA_CIDADES]],
  ] as [string, Acao[]][])('lista de %s vazia mostra a mensagem', async (_aba, acoes) => {
    await montar(acoes, [], [])
    expect(screen.getByText(VAZIO)).toBeInTheDocument()
  })

  test('sem dados ainda não afirma que não há resultado nem permite baixar', async () => {
    await montar()
    expect(screen.queryByText(VAZIO)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'CSV' })).toBeDisabled()
  })

  test('o botão CSV baixa a lista da aba atual', async () => {
    const baixar = vi.spyOn(csv, 'baixarCsv').mockImplementation(() => {})
    const { usuario } = await montar([{ t: 'definirMin', min: 4 }], UCS, CIDADES)
    await usuario.click(screen.getByRole('button', { name: 'CSV' }))
    expect(baixar).toHaveBeenLastCalledWith(
      'ucs_focos.csv',
      '\uFEFFnome;esfera;focos\n"Parque Teste";"Federal";1200\n"APA Dois";"Estadual";0',
    )
    await usuario.click(screen.getByRole('button', { name: 'Cidades' }))
    await usuario.click(screen.getByRole('button', { name: 'CSV' }))
    expect(baixar).toHaveBeenLastCalledWith(
      'cidades_focos.csv',
      '\uFEFFnome;esfera;focos\n"Beta";"Cidade";9\n"Alfa";"Cidade";4',
    )
  })
})
