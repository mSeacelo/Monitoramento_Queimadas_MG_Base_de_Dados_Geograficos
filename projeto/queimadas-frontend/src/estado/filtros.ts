// Estado de filtros e seleção, com as mesmas regras do protótipo (`escolhe`, `limpa`, `chips`).
import type { BufferKm, Esfera, FiltroApi, GrupoParam } from '../api/tipos.ts'

export type Selecao = { tipo: 'uc'; id: string } | { tipo: 'municipio'; id: number } | null

export interface EstadoFiltros {
  /** 'AAAA-MM'; null = todo o período */
  mes: string | null
  /** sempre na ordem Federal, Estadual, Municipal; vazio = nenhuma */
  esferas: Esfera[]
  grupo: GrupoParam | null
  minFocos: number
  bufferKm: BufferKm
  soComUc: boolean
  /** id do município que filtra os dados */
  cidade: number | null
  selecao: Selecao
  camadas: { focos: boolean; ucs: boolean }
  abaLista: 'ucs' | 'cidades'
}

const TODAS_ESFERAS: Esfera[] = ['Federal', 'Estadual', 'Municipal']

export const estadoInicial: EstadoFiltros = {
  mes: null,
  esferas: TODAS_ESFERAS,
  grupo: null,
  minFocos: 0,
  bufferKm: 3,
  soComUc: false,
  cidade: null,
  selecao: null,
  camadas: { focos: true, ucs: true },
  abaLista: 'ucs',
}

export type Acao =
  | { t: 'selecionarMunicipio'; id: number }
  | { t: 'selecionarUc'; id: string; municipiosDaUc: number[] }
  | { t: 'removerCidade' }
  | { t: 'removerSelecaoUc' }
  | { t: 'alternarEsfera'; esfera: Esfera }
  | { t: 'todasEsferas' }
  | { t: 'definirGrupo'; grupo: GrupoParam | null }
  | { t: 'definirMes'; mes: string | null }
  | { t: 'definirMin'; min: number }
  | { t: 'definirBuffer'; km: BufferKm }
  | { t: 'definirSoComUc'; v: boolean }
  | { t: 'alternarCamada'; camada: 'focos' | 'ucs' }
  | { t: 'definirAbaLista'; aba: 'ucs' | 'cidades' }
  | { t: 'limparTudo' }
  | { t: 'ucForaDoFiltro'; id: string }

export function reduzir(e: EstadoFiltros, a: Acao): EstadoFiltros {
  switch (a.t) {
    case 'selecionarMunicipio':
      return { ...e, cidade: a.id, selecao: { tipo: 'municipio', id: a.id } }
    case 'selecionarUc':
      return {
        ...e,
        cidade: e.cidade !== null && a.municipiosDaUc.includes(e.cidade) ? e.cidade : null,
        selecao: { tipo: 'uc', id: a.id },
      }
    case 'removerCidade':
      return { ...e, cidade: null, selecao: e.selecao?.tipo === 'municipio' ? null : e.selecao }
    case 'removerSelecaoUc':
      return e.selecao?.tipo === 'uc' ? { ...e, selecao: null } : e
    case 'alternarEsfera':
      return {
        ...e,
        esferas: TODAS_ESFERAS.filter((esfera) => e.esferas.includes(esfera) !== (esfera === a.esfera)),
      }
    case 'todasEsferas':
      return { ...e, esferas: TODAS_ESFERAS }
    case 'definirGrupo':
      return { ...e, grupo: a.grupo }
    case 'definirMes':
      return { ...e, mes: a.mes }
    case 'definirMin':
      // A comparação também descarta NaN (campo numérico vazio).
      return { ...e, minFocos: a.min > 0 ? a.min : 0 }
    case 'definirBuffer':
      return { ...e, bufferKm: a.km }
    case 'definirSoComUc':
      return { ...e, soComUc: a.v }
    case 'alternarCamada':
      return { ...e, camadas: { ...e.camadas, [a.camada]: !e.camadas[a.camada] } }
    case 'definirAbaLista':
      return { ...e, abaLista: a.aba }
    case 'limparTudo':
      return { ...estadoInicial, camadas: e.camadas }
    case 'ucForaDoFiltro':
      // Devolve o mesmo estado quando não há o que fazer, para não provocar novo render.
      return e.selecao?.tipo === 'uc' && e.selecao.id === a.id ? { ...e, selecao: null } : e
  }
}

/**
 * Parâmetros da API a partir do estado. O objeto é novo a cada chamada: nas deps de `useApi`
 * use as propriedades (`esferas` é o mesmo array do estado), nunca o objeto.
 */
export function paraFiltroApi(e: EstadoFiltros): FiltroApi {
  return { mes: e.mes, municipioId: e.cidade, esferas: e.esferas, grupo: e.grupo }
}
