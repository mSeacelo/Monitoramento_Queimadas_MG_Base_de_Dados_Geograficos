// Substitui o maplibre-gl nos testes (jsdom não tem WebGL): guarda o que o componente pede ao mapa.
import { vi } from 'vitest'

type Ouvinte = (evento?: unknown) => void

export class Map {
  static criados: Map[] = []
  static semWebgl = false
  opcoes: Record<string, unknown>
  fontes: Record<string, { setData: ReturnType<typeof vi.fn> }> = {}
  camadas: { id: string }[] = []
  filtros: Record<string, unknown> = {}
  estados: Record<string, unknown> = {}
  visibilidade: Record<string, unknown> = {}
  /** o que `queryRenderedFeatures` devolve, por camada */
  sobOCursor: Record<string, Record<string, unknown>> = {}
  private ouvintes: Record<string, Ouvinte[]> = {}

  constructor(opcoes: Record<string, unknown>) {
    if (Map.semWebgl) throw new Error('sem WebGL')
    this.opcoes = opcoes
    Map.criados.push(this)
  }

  on(tipo: string, ouvinte: Ouvinte) {
    ;(this.ouvintes[tipo] ??= []).push(ouvinte)
  }
  disparar(tipo: string, evento?: unknown) {
    this.ouvintes[tipo]?.forEach((o) => o(evento))
  }
  addSource(id: string) {
    this.fontes[id] = { setData: vi.fn() }
  }
  getSource(id: string) {
    return this.fontes[id]
  }
  addLayer(camada: { id: string; filter?: unknown }) {
    this.camadas.push(camada)
    this.filtros[camada.id] = camada.filter
  }
  setFilter(id: string, filtro: unknown) {
    this.filtros[id] = filtro
  }
  setLayoutProperty(id: string, _: string, valor: unknown) {
    this.visibilidade[id] = valor
  }
  setPaintProperty = vi.fn()
  setFeatureState({ id }: { id: string | number }, estado: unknown) {
    this.estados[id] = estado
  }
  removeFeatureState() {
    this.estados = {}
  }
  queryRenderedFeatures(_: unknown, { layers }: { layers: string[] }) {
    return layers.flatMap((c) => (this.sobOCursor[c] ? [{ properties: this.sobOCursor[c] }] : []))
  }
  touchZoomRotate = { disableRotation: vi.fn() }
  fitBounds = vi.fn()
  zoomIn = vi.fn()
  zoomOut = vi.fn()
  remove = vi.fn()
}

export const setWorkerUrl = vi.fn()
