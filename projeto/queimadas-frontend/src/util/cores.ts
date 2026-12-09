// Cores e faixas do protótipo, usadas pelo mapa e pela legenda.
import type { Esfera } from '../api/tipos.ts'
import { numero } from './formatacao.ts'

export const COR_ESFERA: Record<Esfera, string> = { Federal: '#167a3e', Estadual: '#1565c0', Municipal: '#8e24aa' }
export const PALETA = ['#fff5f0', '#fcbba1', '#fb6a4a', '#cb181d', '#67000d'] as const
export const COR_SEM_FOCO = '#ae11cc'

export type Quebras = [number, number, number, number]

// Constantes: a mesma faixa devolve sempre o mesmo array, que pode ir nas deps de um efeito.
const ALTAS: Quebras = [150, 500, 1000, 1750]
const MEDIAS: Quebras = [15, 50, 150, 300]
const BAIXAS: Quebras = [5, 15, 30, 60]

/** Limites superiores das faixas, conforme o maior número de focos entre os municípios. */
export function quebras(max: number): Quebras {
  return max > 500 ? ALTAS : max > 60 ? MEDIAS : BAIXAS
}

export function corPorFocos(n: number, q: Quebras): string {
  if (n === 0) return COR_SEM_FOCO
  const faixa = q.findIndex((limite) => n <= limite)
  return PALETA[faixa < 0 ? q.length : faixa]
}

/** Um rótulo por cor: sem foco e depois a ordem de `PALETA`. */
export function rotulosLegenda(q: Quebras): string[] {
  return [
    'sem foco',
    ...q.map((limite, i) => `${numero((q[i - 1] ?? 0) + 1)} - ${numero(limite)}`),
    `acima de ${numero(q[3])}`,
  ]
}
