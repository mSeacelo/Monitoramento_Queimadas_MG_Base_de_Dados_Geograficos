// Parte pura do mapa: camadas, expressões de estilo e cálculo de limites.
import type { ExpressionSpecification, LayerSpecification } from 'maplibre-gl'
import type { Geometry, Position } from 'geojson'
import type { RankingMunicipio } from '../api/tipos.ts'
import { COR_ESFERA, COR_SEM_FOCO, PALETA, type Quebras } from './cores.ts'

const COR_FORA = '#e4e2dc'
const COR_REALCE = '#ffb300'

export function estadoMunicipio(
  m: RankingMunicipio,
  f: { minFocos: number; soComUc: boolean; cidade: number | null },
): { focos: number; fora: boolean } {
  const fora = m.focos < f.minFocos || (f.soComUc && !m.temUc) || (f.cidade !== null && m.id !== f.cidade)
  return { focos: m.focos, fora }
}

const FORA: ExpressionSpecification = ['boolean', ['feature-state', 'fora'], false]

/** Mesma regra de `corPorFocos` (as contagens são inteiras). Sem estado (ranking não chegou) fica cinza. */
export function corMunicipios(q: Quebras): ExpressionSpecification {
  return [
    'case',
    ['any', FORA, ['==', ['feature-state', 'focos'], null]],
    COR_FORA,
    [
      'step',
      ['number', ['feature-state', 'focos'], 0],
      COR_SEM_FOCO,
      1,
      PALETA[0],
      q[0] + 1,
      PALETA[1],
      q[1] + 1,
      PALETA[2],
      q[2] + 1,
      PALETA[3],
      q[3] + 1,
      PALETA[4],
    ],
  ]
}

/** Com uma cidade selecionada, as demais esmaecem. */
export function opacidadeMunicipios(haCidade: boolean): ExpressionSpecification | number {
  return haCidade ? ['case', FORA, 0.5, 1] : 1
}

const corEsfera = (alfa: string): ExpressionSpecification => [
  'match',
  ['get', 'esfera'],
  'Federal',
  COR_ESFERA.Federal + alfa,
  'Estadual',
  COR_ESFERA.Estadual + alfa,
  COR_ESFERA.Municipal + alfa,
]

export const CAMADAS_UCS = ['ucs-fill', 'ucs-line', 'ucs-line-tracejada', 'selecao-uc']

const NENHUM = ['==', ['get', 'id'], -1] as ExpressionSpecification

/** Na ordem de desenho. Os filtros que dependem do estado começam sem nada. */
export const CAMADAS: LayerSpecification[] = [
  { id: 'municipios-fill', type: 'fill', source: 'municipios' },
  { id: 'municipios-line', type: 'line', source: 'municipios', paint: { 'line-color': '#8a7f7a', 'line-width': 0.5 } },
  {
    id: 'focos',
    type: 'circle',
    source: 'focos',
    paint: {
      'circle-color': '#222a',
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 1.5, 8, 2.5, 12, 5],
    },
  },
  { id: 'ucs-fill', type: 'fill', source: 'ucs', paint: { 'fill-color': corEsfera('33') } },
  // O tracejado não aceita expressão por feição: são duas camadas de contorno.
  { id: 'ucs-line', type: 'line', source: 'ucs', paint: { 'line-color': corEsfera(''), 'line-width': 2.5 } },
  {
    id: 'ucs-line-tracejada',
    type: 'line',
    source: 'ucs',
    // O tracejado é medido em larguras de linha: equivale a 6 px de traço e 4 px de vão.
    paint: { 'line-color': corEsfera(''), 'line-width': 2.5, 'line-dasharray': [6 / 2.5, 4 / 2.5] },
  },
  {
    id: 'cidade-realce',
    type: 'line',
    source: 'municipios',
    filter: NENHUM,
    paint: { 'line-color': COR_REALCE, 'line-width': 3 },
  },
  {
    id: 'selecao-municipio',
    type: 'line',
    source: 'municipios',
    filter: NENHUM,
    paint: { 'line-color': COR_REALCE, 'line-width': 4 },
  },
  {
    id: 'selecao-uc',
    type: 'line',
    source: 'ucs',
    filter: NENHUM,
    paint: { 'line-color': COR_REALCE, 'line-width': 4 },
  },
]

export const filtroId = (id: number | string | null): ExpressionSpecification => ['==', ['get', 'id'], id ?? -1]

/** Contornos das UCs visíveis, separando as de Uso Sustentável (tracejadas). */
export function filtrosUcs(ids: string[]) {
  const visivel: ExpressionSpecification = ['in', ['get', 'id'], ['literal', ids]]
  const sustentavel: ExpressionSpecification = ['==', ['get', 'grupo'], 'Uso Sustentável']
  return {
    'ucs-fill': visivel,
    'ucs-line': ['all', visivel, ['!', sustentavel]] as ExpressionSpecification,
    'ucs-line-tracejada': ['all', visivel, sustentavel] as ExpressionSpecification,
  }
}

const MARGEM = 0.15

/** [[oeste, sul], [leste, norte]] das geometrias, com margem em graus; null se não houver nenhuma. */
export function limites(geometrias: Geometry[]): [[number, number], [number, number]] | null {
  let [oeste, sul, leste, norte] = [Infinity, Infinity, -Infinity, -Infinity]
  const visitar = (c: Position | Position[] | Position[][] | Position[][][]) => {
    if (typeof c[0] !== 'number') return (c as Position[]).forEach(visitar)
    const [x, y] = c as Position
    oeste = Math.min(oeste, x)
    leste = Math.max(leste, x)
    sul = Math.min(sul, y)
    norte = Math.max(norte, y)
  }
  for (const g of geometrias) if (g.type !== 'GeometryCollection') visitar(g.coordinates)
  if (oeste === Infinity) return null
  return [
    [oeste - MARGEM, sul - MARGEM],
    [leste + MARGEM, norte + MARGEM],
  ]
}
