import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import App from '../App.tsx'
import { FiltrosProvider } from '../estado/FiltrosContext.tsx'
import { useFiltros } from '../estado/useFiltros.ts'
import { fetchFalso } from '../test/fetchFalso.ts'
import { Chips } from './Chips.tsx'
import { PainelFiltros } from './PainelFiltros.tsx'

function Estado() {
  return <output>{JSON.stringify(useFiltros().estado)}</output>
}

function montar() {
  render(
    <FiltrosProvider>
      <PainelFiltros meses={['2026-08', '2026-09']} />
      <Chips />
      <Estado />
    </FiltrosProvider>,
  )
  return userEvent.setup()
}

const estado = () => JSON.parse(screen.getByRole('status').textContent!)

describe('PainelFiltros', () => {
  test('desmarcar Federal filtra a esfera e mostra o chip', async () => {
    const usuario = montar()
    await usuario.click(screen.getByRole('checkbox', { name: 'Federal' }))
    expect(screen.getByRole('checkbox', { name: 'Federal' })).not.toBeChecked()
    expect(screen.getByText('Esfera: Estadual, Municipal')).toBeInTheDocument()
  })

  test('desmarcar as três esferas mostra "Esfera: nenhuma"', async () => {
    const usuario = montar()
    for (const name of ['Federal', 'Estadual', 'Municipal']) {
      await usuario.click(screen.getByRole('checkbox', { name }))
    }
    expect(screen.getByText('Esfera: nenhuma')).toBeInTheDocument()
  })

  test('grupo, mês, mínimo, entorno, só com UC e camadas alteram o estado', async () => {
    const usuario = montar()
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Grupo' }), 'Uso Sustentável')
    await usuario.selectOptions(screen.getByRole('combobox', { name: /Mês/ }), 'set/2026')
    await usuario.selectOptions(screen.getByRole('combobox', { name: /Entorno da UC/ }), '10 km')
    const minimo = screen.getByRole('spinbutton', { name: 'Mínimo de focos por cidade' })
    await usuario.clear(minimo)
    await usuario.type(minimo, '15')
    await usuario.click(screen.getByRole('checkbox', { name: 'só cidades com UC' }))
    await usuario.click(screen.getByRole('checkbox', { name: 'focos' }))
    await usuario.click(screen.getByRole('checkbox', { name: 'UCs' }))

    expect(minimo).toHaveProperty('value', '15')
    expect(estado()).toMatchObject({
      grupo: 'uso-sustentavel',
      mes: '2026-09',
      bufferKm: 10,
      minFocos: 15,
      soComUc: true,
      camadas: { focos: false, ucs: false },
    })
  })

  test('Limpar filtros volta ao estado inicial', async () => {
    const usuario = montar()
    await usuario.selectOptions(screen.getByRole('combobox', { name: /Mês/ }), 'ago/2026')
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(estado()).toMatchObject({ mes: null, bufferKm: 3 })
    expect(screen.getByRole('combobox', { name: /Mês/ })).toHaveValue('')
  })

  test('o select de mês lista os meses de /api/meses rotulados', async () => {
    fetchFalso()
    render(
      <FiltrosProvider>
        <App />
      </FiltrosProvider>,
    )
    const select = screen.getByRole('combobox', { name: /Mês/ })
    await within(select).findByRole('option', { name: 'set/2026' })
    expect(within(select).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Todo o período',
      'ago/2026',
      'set/2026',
    ])
  })
})
