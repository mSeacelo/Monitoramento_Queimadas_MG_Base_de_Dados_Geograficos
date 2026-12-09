import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { quebras } from '../util/cores.ts'
import { Legenda } from './Legenda.tsx'

test('mostra as faixas de focos e os contornos de UC', () => {
  render(<Legenda quebras={quebras(0)} />)
  for (const texto of [
    'Focos por cidade',
    'sem foco',
    '1 - 5',
    '6 - 15',
    '16 - 30',
    '31 - 60',
    'acima de 60',
    'UC federal',
    'UC estadual',
    'UC municipal',
  ]) {
    expect(screen.getByText(texto)).toBeInTheDocument()
  }
})
