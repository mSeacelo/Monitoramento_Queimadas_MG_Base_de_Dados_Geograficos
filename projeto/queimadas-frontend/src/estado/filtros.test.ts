import { describe, expect, test } from 'vitest'
import { estadoInicial, paraFiltroApi, reduzir, type Acao, type EstadoFiltros } from './filtros.ts'

/** Aplica as ações em sequência a partir do estado inicial. */
const apos = (...acoes: Acao[]): EstadoFiltros => acoes.reduce(reduzir, estadoInicial)

test('estado inicial', () => {
  expect(estadoInicial).toEqual({
    mes: null,
    esferas: ['Federal', 'Estadual', 'Municipal'],
    grupo: null,
    minFocos: 0,
    bufferKm: 3,
    soComUc: false,
    cidade: null,
    selecao: null,
    camadas: { focos: true, ucs: true },
    abaLista: 'ucs',
  })
})

describe('seleção', () => {
  test('selecionar município define a cidade e a seleção', () => {
    const e = apos({ t: 'selecionarMunicipio', id: 2 })
    expect(e.cidade).toBe(2)
    expect(e.selecao).toEqual({ tipo: 'municipio', id: 2 })
  })

  test('selecionar UC fora da cidade limpa a cidade', () => {
    const e = apos({ t: 'selecionarMunicipio', id: 2 }, { t: 'selecionarUc', id: 'federal-1', municipiosDaUc: [1] })
    expect(e.cidade).toBeNull()
    expect(e.selecao).toEqual({ tipo: 'uc', id: 'federal-1' })
  })

  test('selecionar UC da cidade mantém a cidade', () => {
    const e = apos({ t: 'selecionarMunicipio', id: 2 }, { t: 'selecionarUc', id: 'estadual-1', municipiosDaUc: [1, 2] })
    expect(e.cidade).toBe(2)
    expect(e.selecao).toEqual({ tipo: 'uc', id: 'estadual-1' })
  })

  test('selecionar UC sem cidade não cria cidade', () => {
    expect(apos({ t: 'selecionarUc', id: 'federal-1', municipiosDaUc: [1] }).cidade).toBeNull()
  })

  test('remover cidade zera a cidade e a seleção de município', () => {
    const e = apos({ t: 'selecionarMunicipio', id: 2 }, { t: 'removerCidade' })
    expect(e.cidade).toBeNull()
    expect(e.selecao).toBeNull()
  })

  test('remover cidade mantém a seleção de UC', () => {
    const e = apos(
      { t: 'selecionarMunicipio', id: 2 },
      { t: 'selecionarUc', id: 'estadual-1', municipiosDaUc: [2] },
      { t: 'removerCidade' },
    )
    expect(e.cidade).toBeNull()
    expect(e.selecao).toEqual({ tipo: 'uc', id: 'estadual-1' })
  })

  test('remover seleção de UC mantém a cidade', () => {
    const e = apos(
      { t: 'selecionarMunicipio', id: 2 },
      { t: 'selecionarUc', id: 'estadual-1', municipiosDaUc: [2] },
      { t: 'removerSelecaoUc' },
    )
    expect(e.selecao).toBeNull()
    expect(e.cidade).toBe(2)
  })

  test('remover seleção de UC não afeta a seleção de município', () => {
    const antes = apos({ t: 'selecionarMunicipio', id: 2 })
    expect(reduzir(antes, { t: 'removerSelecaoUc' })).toBe(antes)
  })

  test('UC fora do filtro zera a seleção dela', () => {
    const e = apos({ t: 'selecionarUc', id: 'federal-1', municipiosDaUc: [] }, { t: 'ucForaDoFiltro', id: 'federal-1' })
    expect(e.selecao).toBeNull()
  })

  test('UC fora do filtro ignora outra seleção', () => {
    const uc = apos({ t: 'selecionarUc', id: 'federal-1', municipiosDaUc: [] })
    expect(reduzir(uc, { t: 'ucForaDoFiltro', id: 'federal-2' })).toBe(uc)
    const cidade = apos({ t: 'selecionarMunicipio', id: 2 })
    expect(reduzir(cidade, { t: 'ucForaDoFiltro', id: 'federal-1' })).toBe(cidade)
  })
})

describe('filtros', () => {
  test('alternar esfera desmarca e remarca na ordem canônica', () => {
    const sem = apos({ t: 'alternarEsfera', esfera: 'Federal' })
    expect(sem.esferas).toEqual(['Estadual', 'Municipal'])
    expect(reduzir(sem, { t: 'alternarEsfera', esfera: 'Federal' }).esferas).toEqual([
      'Federal',
      'Estadual',
      'Municipal',
    ])
  })

  test('todas as esferas remarca tudo', () => {
    const e = apos(
      { t: 'alternarEsfera', esfera: 'Federal' },
      { t: 'alternarEsfera', esfera: 'Municipal' },
      { t: 'todasEsferas' },
    )
    expect(e.esferas).toEqual(['Federal', 'Estadual', 'Municipal'])
  })

  test('define grupo, mês, mínimo, entorno, só com UC e aba da lista', () => {
    const e = apos(
      { t: 'definirGrupo', grupo: 'uso-sustentavel' },
      { t: 'definirMes', mes: '2026-08' },
      { t: 'definirMin', min: 10 },
      { t: 'definirBuffer', km: 10 },
      { t: 'definirSoComUc', v: true },
      { t: 'definirAbaLista', aba: 'cidades' },
    )
    expect(e).toMatchObject({
      grupo: 'uso-sustentavel',
      mes: '2026-08',
      minFocos: 10,
      bufferKm: 10,
      soComUc: true,
      abaLista: 'cidades',
    })
  })

  test.each([-5, Number.NaN])('mínimo %s vira 0', (min) => {
    expect(apos({ t: 'definirMin', min: 10 }, { t: 'definirMin', min }).minFocos).toBe(0)
  })

  test('alternar camada inverte só a camada pedida', () => {
    expect(apos({ t: 'alternarCamada', camada: 'ucs' }).camadas).toEqual({ focos: true, ucs: false })
    expect(estadoInicial.camadas).toEqual({ focos: true, ucs: true })
  })

  test('limparTudo volta ao estado inicial preservando as camadas', () => {
    const e = apos(
      { t: 'alternarCamada', camada: 'focos' },
      { t: 'selecionarMunicipio', id: 2 },
      { t: 'alternarEsfera', esfera: 'Federal' },
      { t: 'definirMes', mes: '2026-08' },
      { t: 'definirMin', min: 10 },
      { t: 'definirAbaLista', aba: 'cidades' },
      { t: 'limparTudo' },
    )
    expect(e).toEqual({ ...estadoInicial, camadas: { focos: false, ucs: true } })
  })
})

describe('paraFiltroApi', () => {
  test('usa a cidade como municipioId', () => {
    const e = apos(
      { t: 'selecionarMunicipio', id: 2 },
      { t: 'definirMes', mes: '2026-08' },
      { t: 'definirGrupo', grupo: 'protecao-integral' },
    )
    expect(paraFiltroApi(e)).toEqual({
      mes: '2026-08',
      municipioId: 2,
      esferas: ['Federal', 'Estadual', 'Municipal'],
      grupo: 'protecao-integral',
    })
  })

  test('preserva a referência de esferas para servir de dep estável', () => {
    expect(paraFiltroApi(estadoInicial).esferas).toBe(estadoInicial.esferas)
  })
})
