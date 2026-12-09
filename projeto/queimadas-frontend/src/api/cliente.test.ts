import { describe, expect, test, vi } from 'vitest'
import { api, montarQuery } from './cliente.ts'
import type { FiltroApi } from './tipos.ts'

const filtro: FiltroApi = { mes: '2026-08', municipioId: 3, esferas: ['Federal'], grupo: 'protecao-integral' }
const semFiltro: FiltroApi = { mes: null, municipioId: null, esferas: ['Federal', 'Estadual', 'Municipal'], grupo: null }

const respostaOk = () => vi.fn().mockImplementation(async () => new Response('[]', { status: 200 }))

describe('montarQuery', () => {
  test('omite esferas quando todas estão marcadas', () =>
    expect(montarQuery({ mes: '2026-08', municipioId: null, esferas: ['Federal', 'Estadual', 'Municipal'], grupo: null })).toBe('mes=2026-08'))

  test('esferas vazia vira parâmetro vazio', () =>
    expect(montarQuery({ mes: null, municipioId: 3, esferas: [], grupo: 'uso-sustentavel' })).toBe('municipio=3&esferas=&grupo=uso-sustentavel'))

  test('inclui buffer', () => expect(montarQuery({ esferas: ['Federal'], buffer: 3 })).toBe('esferas=federal&buffer=3'))

  test('separa as esferas por vírgula, na ordem mes, municipio, esferas, grupo, buffer', () =>
    expect(montarQuery({ buffer: 0, grupo: 'protecao-integral', esferas: ['Estadual', 'Federal'], municipioId: 7, mes: '2026-01' })).toBe(
      'mes=2026-01&municipio=7&esferas=federal,estadual&grupo=protecao-integral&buffer=0',
    ))

  test('filtro vazio não gera parâmetros', () => expect(montarQuery({})).toBe(''))
})

describe('api', () => {
  test.each([
    ['meses', () => api.meses(), '/api/meses'],
    ['geoMunicipios', () => api.geoMunicipios(), '/api/geo/municipios'],
    ['geoUcs', () => api.geoUcs(), '/api/geo/ucs'],
    ['geoFocos com mês', () => api.geoFocos('2026-08'), '/api/geo/focos?mes=2026-08'],
    ['geoFocos sem mês', () => api.geoFocos(null), '/api/geo/focos'],
    ['resumo', () => api.resumo(filtro), '/api/resumo?mes=2026-08&municipio=3&esferas=federal&grupo=protecao-integral'],
    ['resumo sem filtro', () => api.resumo(semFiltro), '/api/resumo'],
    ['rankingMunicipios ignora a cidade', () => api.rankingMunicipios(filtro), '/api/ranking/municipios?mes=2026-08&esferas=federal&grupo=protecao-integral'],
    ['rankingUcs', () => api.rankingUcs(filtro), '/api/ranking/ucs?mes=2026-08&municipio=3&esferas=federal&grupo=protecao-integral'],
    ['detalheUc usa só mês e buffer', () => api.detalheUc('federal-1', filtro, 10), '/api/ucs/federal-1?mes=2026-08&buffer=10'],
    ['detalheMunicipio', () => api.detalheMunicipio(5, filtro), '/api/municipios/5?mes=2026-08&esferas=federal&grupo=protecao-integral'],
    ['busca codifica o termo', () => api.busca('são & cia'), '/api/busca?q=s%C3%A3o%20%26%20cia'],
  ])('%s', async (_nome, chamar, url) => {
    const fetch = respostaOk()
    vi.stubGlobal('fetch', fetch)
    await chamar()
    expect(fetch).toHaveBeenCalledWith(url, { signal: undefined })
  })

  test('repassa o AbortSignal e devolve o JSON', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('["2026-08"]', { status: 200 }))
    vi.stubGlobal('fetch', fetch)
    const { signal } = new AbortController()
    await expect(api.meses(signal)).resolves.toEqual(['2026-08'])
    expect(fetch).toHaveBeenCalledWith('/api/meses', { signal })
  })

  test('erro da API vira Error com a mensagem', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"erro":"mes inválido"}', { status: 400 })))
    await expect(api.resumo({ mes: 'x', municipioId: null, esferas: [], grupo: null })).rejects.toThrow('mes inválido')
  })

  test.each([
    ['corpo não-JSON', '<html>'],
    ['JSON sem erro', '{"status":502}'],
    ['JSON null', 'null'],
  ])('status de erro com %s vira mensagem com o status', async (_nome, corpo) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(corpo, { status: 502 })))
    await expect(api.meses()).rejects.toThrow(new Error('Falha ao consultar a API (502)'))
  })

  test('falha de rede vira mensagem em português', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(api.meses()).rejects.toThrow(new Error('Falha ao consultar a API'))
  })

  test('resposta ok com JSON inválido vira mensagem em português', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { status: 200 })))
    await expect(api.meses()).rejects.toThrow(new Error('Falha ao consultar a API'))
  })

  const abortada = () => new DOMException('abortada', 'AbortError')

  test.each([
    ['no fetch', () => vi.fn().mockRejectedValue(abortada())],
    ['na leitura do corpo', () => vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.reject(abortada()) })],
    ['na leitura do corpo de erro', () => vi.fn().mockResolvedValue({ ok: false, status: 400, json: () => Promise.reject(abortada()) })],
  ])('mantém o AbortError %s', async (_nome, criarFetch) => {
    vi.stubGlobal('fetch', criarFetch())
    await expect(api.meses()).rejects.toMatchObject({ name: 'AbortError' })
  })
})
