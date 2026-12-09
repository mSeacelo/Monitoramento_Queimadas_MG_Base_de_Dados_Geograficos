// Espelham os records Java do backend (projeto/queimadas) e o GeoJSON de /api/geo/*.
import type { FeatureCollection, MultiPolygon, Point, Polygon } from 'geojson'

export type Esfera = 'Federal' | 'Estadual' | 'Municipal'
export type GrupoParam = 'protecao-integral' | 'uso-sustentavel'
export type BufferKm = 0 | 3 | 10

export interface FiltroApi {
  /** 'AAAA-MM'; null = todo o período */
  mes: string | null
  municipioId: number | null
  /** vazio = nenhuma */
  esferas: Esfera[]
  grupo: GrupoParam | null
}

export interface Resumo {
  totalFocos: number
  focosEmUcs: number
  percentualEmUcs: number
  ucsExibidas: number
  focosEmUcsPorEsfera: Record<Esfera, number>
}

export interface RankingMunicipio {
  id: number
  nome: string
  focos: number
  temUc: boolean
}

export interface RankingUc {
  id: string
  nome: string
  esfera: Esfera
  grupo: string | null
  focos: number
}

/** UC de uma cidade, ou cidade de uma UC (esfera = 'Cidade'). */
export interface ItemRelacionado {
  id: string
  nome: string
  esfera: Esfera | 'Cidade'
  focos: number
}

/** A série não traz os meses sem foco. */
export interface PontoSerie {
  mes: string
  focos: number
}

export interface DetalheUc {
  id: string
  nome: string
  esfera: Esfera
  grupo: string | null
  categoria: string | null
  focos: number
  /** null quando buffer = 0 */
  focosEntorno: number | null
  municipios: ItemRelacionado[]
  serie: PontoSerie[]
}

export interface DetalheMunicipio {
  id: number
  nome: string
  focos: number
  ucs: ItemRelacionado[]
  serie: PontoSerie[]
}

export interface ResultadoBusca {
  tipo: 'uc' | 'municipio'
  id: string
  nome: string
  rotulo: Esfera | 'Cidade'
}

export type GeoMunicipios = FeatureCollection<Polygon | MultiPolygon, { id: number; nome: string }>

export type GeoUcs = FeatureCollection<
  Polygon | MultiPolygon,
  { id: string; nome: string; esfera: Esfera; grupo: string | null; categoria: string | null }
>

export type GeoFocos = FeatureCollection<Point, { id: number; municipioId: number; mes: string }>
