import { describe, expect, test } from 'vitest'
import { corPorFocos, quebras, rotulosLegenda } from './cores.ts'

describe('cores', () => {
  test.each([
    [0, [5, 15, 30, 60]],
    [60, [5, 15, 30, 60]],
    [61, [15, 50, 150, 300]],
    [500, [15, 50, 150, 300]],
    [501, [150, 500, 1000, 1750]],
  ])('quebras(%i)', (max, q) => expect(quebras(max)).toEqual(q))

  test('cor por faixa', () => {
    const q = quebras(0)
    expect(corPorFocos(0, q)).toBe('#ae11cc')
    expect(corPorFocos(5, q)).toBe('#fff5f0')
    expect(corPorFocos(6, q)).toBe('#fcbba1')
    expect(corPorFocos(61, q)).toBe('#67000d')
  })

  test('rótulos da legenda', () => {
    expect(rotulosLegenda(quebras(0))).toEqual(['sem foco', '1 - 5', '6 - 15', '16 - 30', '31 - 60', 'acima de 60'])
    expect(rotulosLegenda(quebras(501))[5]).toBe('acima de 1.750')
  })
})
