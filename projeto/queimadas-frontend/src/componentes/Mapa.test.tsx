import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { RankingMunicipio, RankingUc } from '../api/tipos.ts'
import type { Enquadramento } from '../estado/useEscolher.ts'
import { FiltrosProvider } from '../estado/FiltrosContext.tsx'
import { useFiltros } from '../estado/useFiltros.ts'
import { fetchFalso } from '../test/fetchFalso.ts'
import { Map as MapaFalso } from '../test/maplibreFalso.ts'
import { Mapa } from './Mapa.tsx'

const municipios: RankingMunicipio[] = [
  { id: 2, nome: 'Unaí', focos: 70, temUc: true },
  { id: 3, nome: 'Ouro Preto', focos: 1, temUc: false },
]
const ucs: RankingUc[] = [{ id: 'federal-1', nome: 'Parque Teste', esfera: 'Federal', grupo: null, focos: 1 }]

const quadrado = (x: number, y: number) => ({
  type: 'Polygon',
  coordinates: [[[x, y], [x + 1, y], [x + 1, y + 1], [x, y]]],
})
const feicoes = (...f: [id: number | string, x: number, y: number][]) => ({
  type: 'FeatureCollection',
  features: f.map(([id, x, y]) => ({ type: 'Feature', properties: { id }, geometry: quadrado(x, y) })),
})

function Filtros() {
  const { despachar } = useFiltros()
  return (
    <>
      <button onClick={() => despachar({ t: 'selecionarMunicipio', id: 2 })}>cidade</button>
      <button onClick={() => despachar({ t: 'alternarCamada', camada: 'ucs' })}>camada UCs</button>
    </>
  )
}

async function montar() {
  fetchFalso((url) => {
    if (url === '/api/geo/municipios') return Response.json(feicoes([2, -47, -17], [3, -44, -21]))
    if (url === '/api/geo/ucs') return Response.json(feicoes(['federal-1', -46, -19]))
  })
  const onEscolher = vi.fn()
  const onEstado = vi.fn()
  const arvore = (enquadrar: Enquadramento) => (
    <StrictMode>
      <FiltrosProvider>
        <Filtros />
        <Mapa
          municipios={municipios}
          ucsVisiveis={ucs}
          enquadrar={enquadrar}
          onEscolher={onEscolher}
          onEnquadrarEstado={onEstado}
        />
      </FiltrosProvider>
    </StrictMode>
  )
  const tela = render(arvore({ alvo: 'estado', n: 0 }))
  const mapa = MapaFalso.criados.at(-1)!
  act(() => mapa.disparar('load'))
  await waitFor(() => expect(mapa.fitBounds).toHaveBeenCalled())
  const enquadrar = (e: Enquadramento) => tela.rerender(arvore(e))
  return { mapa, tela, enquadrar, onEscolher, onEstado, usuario: userEvent.setup() }
}

const caixa = (mapa: MapaFalso) =>
  (mapa.fitBounds.mock.lastCall![0] as number[][]).flat().map((n) => Number(n.toFixed(2)))

describe('Mapa', () => {
  beforeEach(() => {
    MapaFalso.criados = []
    MapaFalso.semWebgl = false
  })

  test('cria as camadas sem mapa base e pinta os municípios pelo ranking', async () => {
    const { mapa } = await montar()
    const estilo = mapa.opcoes.style as { sources: object; layers: { type: string }[] }
    expect(estilo.sources).toEqual({})
    expect(estilo.layers.map((c) => c.type)).toEqual(['background'])
    expect(mapa.camadas.map((c) => c.id)).toEqual([
      'municipios-fill',
      'municipios-line',
      'focos',
      'ucs-fill',
      'ucs-line',
      'ucs-line-tracejada',
      'cidade-realce',
      'selecao-municipio',
      'selecao-uc',
    ])
    expect(mapa.estados).toEqual({ 2: { focos: 70, fora: false }, 3: { focos: 1, fora: false } })
    expect(screen.getByText('acima de 300')).toBeInTheDocument()
    expect(mapa.fontes.municipios.setData).toHaveBeenCalled()
    expect(mapa.fontes.ucs.setData).toHaveBeenCalled()
    await waitFor(() => expect(mapa.fontes.focos.setData).toHaveBeenCalled())
  })

  test('aplica cidade e camadas', async () => {
    const { mapa, usuario } = await montar()
    expect(mapa.filtros.focos).toBeNull()
    await usuario.click(screen.getByRole('button', { name: 'cidade' }))
    expect(mapa.filtros.focos).toEqual(['==', ['get', 'municipioId'], 2])
    expect(mapa.estados).toEqual({ 2: { focos: 70, fora: false }, 3: { focos: 1, fora: true } })
    expect(mapa.visibilidade['ucs-fill']).toBe('visible')
    await usuario.click(screen.getByRole('button', { name: 'camada UCs' }))
    for (const camada of ['ucs-fill', 'ucs-line', 'ucs-line-tracejada', 'selecao-uc']) {
      expect(mapa.visibilidade[camada]).toBe('none')
    }
    expect(mapa.visibilidade.focos).toBe('visible')
  })

  test('a dica some quando o mapa começa a se mover, mesmo sem arrastar', async () => {
    const { mapa } = await montar()
    mapa.sobOCursor = { 'ucs-fill': { id: 'federal-1', nome: 'Parque Teste' } }
    act(() => mapa.disparar('mousemove', { point: { x: 10, y: 10 } }))
    expect(screen.getByText('Parque Teste: 1 focos')).toBeInTheDocument()
    // enquadramento pela busca, botões e roda do mouse movem o mapa sob o cursor parado
    act(() => mapa.disparar('movestart'))
    expect(screen.queryByText('Parque Teste: 1 focos')).not.toBeInTheDocument()
  })

  test('o clique prioriza a UC e a dica mostra os focos', async () => {
    const { mapa, onEscolher } = await montar()
    const point = { x: 10, y: 20 }
    mapa.sobOCursor['municipios-fill'] = { id: 2, nome: 'Unaí' }
    act(() => mapa.disparar('click', { point }))
    expect(onEscolher).toHaveBeenLastCalledWith({ tipo: 'municipio', id: 2 })
    act(() => mapa.disparar('mousemove', { point }))
    expect(screen.getByText('Unaí: 70 focos')).toBeVisible()

    mapa.sobOCursor['ucs-fill'] = { id: 'federal-1', nome: 'Parque Teste' }
    act(() => mapa.disparar('click', { point }))
    expect(onEscolher).toHaveBeenLastCalledWith({ tipo: 'uc', id: 'federal-1' })
    act(() => mapa.disparar('mousemove', { point }))
    expect(screen.getByText('Parque Teste: 1 focos')).toBeVisible()

    act(() => mapa.disparar('mouseout'))
    expect(screen.queryByText(/Parque Teste/)).not.toBeInTheDocument()
  })

  test('enquadra o alvo pedido com margem e os botões movem o mapa', async () => {
    const { mapa, enquadrar, onEstado, usuario } = await montar()
    expect(caixa(mapa)).toEqual([-47.15, -21.15, -42.85, -15.85])
    enquadrar({ alvo: { tipo: 'municipio', id: 3 }, n: 1 })
    expect(caixa(mapa)).toEqual([-44.15, -21.15, -42.85, -19.85])
    enquadrar({ alvo: { tipo: 'uc', id: 'federal-1' }, n: 2 })
    expect(caixa(mapa)).toEqual([-46.15, -19.15, -44.85, -17.85])

    await usuario.click(screen.getByRole('button', { name: 'Aproximar' }))
    await usuario.click(screen.getByRole('button', { name: 'Afastar' }))
    await usuario.click(screen.getByRole('button', { name: 'Estado' }))
    expect(mapa.zoomIn).toHaveBeenCalled()
    expect(mapa.zoomOut).toHaveBeenCalled()
    expect(onEstado).toHaveBeenCalled()
  })

  test('sem WebGL a tela continua de pé e o erro é informado', async () => {
    fetchFalso()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    MapaFalso.semWebgl = true
    const onErro = vi.fn()
    render(
      <FiltrosProvider>
        <Mapa
          municipios={municipios}
          ucsVisiveis={ucs}
          enquadrar={{ alvo: 'estado', n: 0 }}
          onEscolher={() => {}}
          onEnquadrarEstado={() => {}}
          onErro={onErro}
        />
      </FiltrosProvider>,
    )
    await waitFor(() => expect(onErro).toHaveBeenLastCalledWith(expect.stringContaining('WebGL')))
    expect(screen.getByRole('button', { name: 'Estado' })).toBeInTheDocument()
  })

  test('remove todos os mapas criados ao desmontar', async () => {
    const { tela } = await montar()
    tela.unmount()
    expect(MapaFalso.criados.length).toBeGreaterThan(0)
    for (const mapa of MapaFalso.criados) expect(mapa.remove).toHaveBeenCalled()
  })
})
