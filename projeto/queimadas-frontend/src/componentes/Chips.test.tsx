import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { estadoInicial, type EstadoFiltros } from '../estado/filtros.ts'
import { FiltrosContext } from '../estado/useFiltros.ts'
import { Chips } from './Chips.tsx'

function montar(parcial: Partial<EstadoFiltros>, nomes: { nomeCidade?: string; nomeUc?: string } = {}) {
  const despachar = vi.fn()
  render(
    <FiltrosContext.Provider value={{ estado: { ...estadoInicial, ...parcial }, despachar }}>
      <Chips {...nomes} />
    </FiltrosContext.Provider>,
  )
  return despachar
}

describe('Chips', () => {
  test('sem filtros mostra a orientação', () => {
    montar({})
    expect(screen.getByText('Nenhum filtro ativo. Pesquise acima ou clique no mapa.')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  test.each([
    [{ cidade: 2 }, 'Cidade: Unaí', { t: 'removerCidade' }],
    [{ selecao: { tipo: 'uc', id: 'federal-1' } }, 'UC: Parque Teste', { t: 'removerSelecaoUc' }],
    [{ mes: '2026-08' }, 'Mês: ago/2026', { t: 'definirMes', mes: null }],
    [{ grupo: 'protecao-integral' }, 'Proteção Integral', { t: 'definirGrupo', grupo: null }],
    [{ esferas: ['Estadual'] }, 'Esfera: Estadual', { t: 'todasEsferas' }],
    [{ minFocos: 1500 }, '≥ 1.500 focos', { t: 'definirMin', min: 0 }],
  ] as const)('o × do chip %j despacha a remoção', async (parcial, texto, acao) => {
    const despachar = montar(parcial as Partial<EstadoFiltros>, { nomeCidade: 'Unaí', nomeUc: 'Parque Teste' })
    expect(screen.getByText(texto)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: `Remover filtro ${texto}` }))
    expect(despachar).toHaveBeenCalledExactlyOnceWith(acao)
  })

  test('sem os nomes mostra os ids', () => {
    montar({ cidade: 2, selecao: { tipo: 'uc', id: 'federal-1' } })
    expect(screen.getByText('Cidade: 2')).toBeInTheDocument()
    expect(screen.getByText('UC: federal-1')).toBeInTheDocument()
  })
})
