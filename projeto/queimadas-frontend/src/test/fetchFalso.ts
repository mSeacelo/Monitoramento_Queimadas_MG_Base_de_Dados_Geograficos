import { vi } from 'vitest'

export const RESUMO = {
  totalFocos: 8,
  focosEmUcs: 5,
  percentualEmUcs: 62.5,
  ucsExibidas: 4,
  focosEmUcsPorEsfera: { Federal: 3, Estadual: 3, Municipal: 1 },
}

const PADRAO: Record<string, unknown> = {
  '/api/ucs/federal-1': {
    id: 'federal-1',
    nome: 'Parque Teste',
    esfera: 'Federal',
    grupo: null,
    categoria: null,
    focos: 3,
    focosEntorno: 0,
    municipios: [],
    serie: [],
  },
  '/api/municipios/2': { id: 2, nome: 'Unaí', focos: 3, ucs: [], serie: [] },
  '/api/meses': ['2026-08', '2026-09'],
  '/api/resumo': RESUMO,
  '/api/geo/municipios': { type: 'FeatureCollection', features: [] },
  '/api/geo/ucs': { type: 'FeatureCollection', features: [] },
  '/api/geo/focos': { type: 'FeatureCollection', features: [] },
  '/api/ranking/municipios': [{ id: 2, nome: 'Unaí', focos: 3, temUc: true }],
  '/api/ranking/ucs': [{ id: 'federal-1', nome: 'Parque Teste', esfera: 'Federal', grupo: null, focos: 3 }],
}

/** `responder` devolve a resposta de uma URL específica; sem retorno vale o corpo padrão do caminho. */
export function fetchFalso(responder?: (url: string) => Response | Promise<Response> | undefined) {
  const falso = vi.fn((entrada: string) =>
    Promise.resolve(responder?.(entrada) ?? Response.json(PADRAO[entrada.split('?')[0]])),
  )
  vi.stubGlobal('fetch', falso)
  return falso
}
