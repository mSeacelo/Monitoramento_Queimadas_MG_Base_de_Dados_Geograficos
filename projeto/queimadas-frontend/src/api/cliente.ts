import type {
  BufferKm,
  DetalheMunicipio,
  DetalheUc,
  Esfera,
  FiltroApi,
  GeoFocos,
  GeoMunicipios,
  GeoUcs,
  RankingMunicipio,
  RankingUc,
  Resumo,
  ResultadoBusca,
} from './tipos.ts'

const ESFERAS: Esfera[] = ['Federal', 'Estadual', 'Municipal']

/** Query string (sem o '?') dos filtros. Todas as esferas = parâmetro omitido; nenhuma = 'esferas='. */
export function montarQuery(f: Partial<FiltroApi> & { buffer?: number }): string {
  const partes: string[] = []
  const incluir = (nome: string, valor: string | number | null | undefined) => {
    if (valor != null) partes.push(`${nome}=${encodeURIComponent(valor)}`)
  }
  incluir('mes', f.mes)
  incluir('municipio', f.municipioId)
  if (f.esferas) {
    const marcadas = ESFERAS.filter((e) => f.esferas!.includes(e))
    // fora do `incluir` para a vírgula não ser codificada
    if (marcadas.length < ESFERAS.length) partes.push(`esferas=${marcadas.join(',').toLowerCase()}`)
  }
  incluir('grupo', f.grupo)
  incluir('buffer', f.buffer)
  return partes.join('&')
}

const FALHA = 'Falha ao consultar a API'

/** Falha de rede ou corpo ilegível vira mensagem em pt-BR; o cancelamento (AbortError) passa intacto. */
function traduzirFalha(e: unknown, signal?: AbortSignal): never {
  if (signal?.aborted || (e as { name?: string } | null)?.name === 'AbortError') throw e
  throw new Error(FALHA, { cause: e })
}

async function obter<T>(caminho: string, query: string, signal?: AbortSignal): Promise<T> {
  const falhar = (e: unknown) => traduzirFalha(e, signal)
  const resposta = await fetch(query ? `/api/${caminho}?${query}` : `/api/${caminho}`, { signal }).catch(falhar)
  if (resposta.ok) return (await resposta.json().catch(falhar)) as T

  const corpo: { erro?: string } | null = await resposta.json().catch((e: unknown) => {
    // corpo não-JSON: segue só com o status
    if (e instanceof SyntaxError) return null
    return falhar(e)
  })
  throw new Error(corpo?.erro ?? `${FALHA} (${resposta.status})`)
}

export const api = {
  meses: (signal?: AbortSignal) => obter<string[]>('meses', '', signal),

  geoMunicipios: (signal?: AbortSignal) => obter<GeoMunicipios>('geo/municipios', '', signal),

  geoUcs: (signal?: AbortSignal) => obter<GeoUcs>('geo/ucs', '', signal),

  geoFocos: (mes: string | null, signal?: AbortSignal) => obter<GeoFocos>('geo/focos', montarQuery({ mes }), signal),

  resumo: (f: FiltroApi, signal?: AbortSignal) => obter<Resumo>('resumo', montarQuery(f), signal),

  rankingMunicipios: ({ mes, esferas, grupo }: FiltroApi, signal?: AbortSignal) =>
    obter<RankingMunicipio[]>('ranking/municipios', montarQuery({ mes, esferas, grupo }), signal),

  rankingUcs: (f: FiltroApi, signal?: AbortSignal) => obter<RankingUc[]>('ranking/ucs', montarQuery(f), signal),

  detalheUc: (id: string, { mes }: FiltroApi, buffer: BufferKm, signal?: AbortSignal) =>
    obter<DetalheUc>(`ucs/${encodeURIComponent(id)}`, montarQuery({ mes, buffer }), signal),

  detalheMunicipio: (id: number, { mes, esferas, grupo }: FiltroApi, signal?: AbortSignal) =>
    obter<DetalheMunicipio>(`municipios/${id}`, montarQuery({ mes, esferas, grupo }), signal),

  busca: (q: string, signal?: AbortSignal) => obter<ResultadoBusca[]>('busca', `q=${encodeURIComponent(q)}`, signal),
}
