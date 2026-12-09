import { describe, expect, test } from 'vitest'
import type { RankingMunicipio } from '../api/tipos.ts'
import { estadoMunicipio, limites } from './mapa.ts'

const unai: RankingMunicipio = { id: 2, nome: 'Unaí', focos: 3, temUc: false }
const semFiltro = { minFocos: 0, soComUc: false, cidade: null }

describe('estadoMunicipio', () => {
  test.each([
    ['sem filtros', {}, false],
    ['abaixo do mínimo', { minFocos: 4 }, true],
    ['igual ao mínimo', { minFocos: 3 }, false],
    ['sem UC com "só com UC"', { soComUc: true }, true],
    ['outra cidade selecionada', { cidade: 9 }, true],
    ['a própria cidade selecionada', { cidade: 2 }, false],
  ])('%s', (_, filtro, fora) => {
    expect(estadoMunicipio(unai, { ...semFiltro, ...filtro })).toEqual({ focos: 3, fora })
  })
})

describe('limites', () => {
  test('envolve todas as partes das geometrias com margem de 0,15 grau', () => {
    const caixa = limites([
      { type: 'Polygon', coordinates: [[[-46, -17], [-45, -16], [-46, -17]]] },
      { type: 'MultiPolygon', coordinates: [[[[-44, -20], [-43, -19], [-44, -20]]]] },
    ])!
    expect(caixa.flat().map((n) => Number(n.toFixed(2)))).toEqual([-46.15, -20.15, -42.85, -15.85])
  })

  test('sem geometria não há limites', () => expect(limites([])).toBeNull())
})
