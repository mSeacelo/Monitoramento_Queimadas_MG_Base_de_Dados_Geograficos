import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { RESUMO } from '../test/fetchFalso.ts'
import { Kpis } from './Kpis.tsx'

const valorDe = (rotulo: string) => screen.getByText(rotulo).previousElementSibling?.textContent

describe('Kpis', () => {
  test('mostra os 4 indicadores e o total por esfera', () => {
    render(<Kpis resumo={RESUMO} />)
    expect(valorDe('focos no período')).toBe('8')
    expect(valorDe('focos dentro de UCs')).toBe('5')
    expect(valorDe('do total em UCs')).toBe('62,5%')
    expect(valorDe('UCs exibidas')).toBe('4')
    expect(screen.getByText('Dentro de UCs: federal 3 · estadual 3 · municipal 1')).toBeInTheDocument()
  })

  test('com cidade o primeiro indicador cita o nome', () => {
    render(<Kpis resumo={RESUMO} nomeCidade="Unaí" />)
    expect(valorDe('focos em Unaí')).toBe('8')
  })

  test('sem resumo mostra travessões', () => {
    render(<Kpis />)
    expect(valorDe('focos no período')).toBe('–')
    expect(screen.getByText('Dentro de UCs: federal – · estadual – · municipal –')).toBeInTheDocument()
  })
})
