import type { Feature, FeatureCollection, Geometry } from 'geojson'
import { Map as MapaGL, setWorkerUrl, type GeoJSONSource, type MapMouseEvent } from 'maplibre-gl'
import urlWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef, useState } from 'react'
import { api } from '../api/cliente.ts'
import type { RankingMunicipio, RankingUc } from '../api/tipos.ts'
import { useApi } from '../api/useApi.ts'
import type { Selecao } from '../estado/filtros.ts'
import type { Enquadramento } from '../estado/useEscolher.ts'
import { useFiltros } from '../estado/useFiltros.ts'
import { useUltimoErro } from '../estado/useUltimoErro.ts'
import { quebras } from '../util/cores.ts'
import { numero } from '../util/formatacao.ts'
import {
  CAMADAS,
  CAMADAS_UCS,
  corMunicipios,
  estadoMunicipio,
  filtroId,
  filtrosUcs,
  limites,
  opacidadeMunicipios,
} from '../util/mapa.ts'
import { Legenda } from './Legenda.tsx'

// Sem isto o MapLibre procura o worker ao lado do próprio módulo, que o Vite move de lugar.
setWorkerUrl(urlWorker)

const VAZIO: FeatureCollection = { type: 'FeatureCollection', features: [] }
const SEM_WEBGL = 'Não foi possível exibir o mapa: o navegador está sem suporte a WebGL.'

interface Props {
  municipios: RankingMunicipio[]
  ucsVisiveis: RankingUc[]
  enquadrar: Enquadramento
  onEscolher: (s: NonNullable<Selecao>) => void
  /** botão "Estado" */
  onEnquadrarEstado: () => void
  onErro?: (erro: string | null) => void
}

interface Dica {
  texto: string
  x: number
  y: number
  /** perto da borda direita a dica abre para a esquerda */
  aEsquerda: boolean
}

/** UC sob o cursor ou, sem ela, o município. Camadas ocultas ou filtradas não respondem. */
function sobOCursor(mapa: MapaGL, ponto: MapMouseEvent['point']): NonNullable<Selecao> & { nome: string } | undefined {
  const [uc] = mapa.queryRenderedFeatures(ponto, { layers: ['ucs-fill'] })
  if (uc) return { tipo: 'uc', id: String(uc.properties.id), nome: String(uc.properties.nome) }
  const [m] = mapa.queryRenderedFeatures(ponto, { layers: ['municipios-fill'] })
  if (m) return { tipo: 'municipio', id: Number(m.properties.id), nome: String(m.properties.nome) }
}

export function Mapa({ municipios, ucsVisiveis, enquadrar, onEscolher, onEnquadrarEstado, onErro }: Props) {
  const { estado } = useFiltros()
  const { mes, minFocos, soComUc, cidade, selecao, camadas } = estado

  const geoMunicipios = useApi((s) => api.geoMunicipios(s), [])
  const geoUcs = useApi((s) => api.geoUcs(s), [])
  const geoFocos = useApi((s) => api.geoFocos(mes, s), [mes])

  const [semWebgl, setSemWebgl] = useState(false)
  const erro = useUltimoErro([geoMunicipios.erro, geoUcs.erro, geoFocos.erro, semWebgl ? SEM_WEBGL : null])
  useEffect(() => onErro?.(erro ?? null), [erro, onErro])

  const container = useRef<HTMLDivElement>(null)
  /** Só existe depois do `load`: antes disso não há fontes nem camadas para atualizar. */
  const [mapa, setMapa] = useState<MapaGL | null>(null)
  const [dica, setDica] = useState<Dica | null>(null)

  // Os ouvintes do mapa são registrados uma vez e leem os dados atuais daqui.
  const atuais = useRef({ municipios, ucsVisiveis, onEscolher })
  useEffect(() => {
    atuais.current = { municipios, ucsVisiveis, onEscolher }
  }, [municipios, ucsVisiveis, onEscolher])

  useEffect(() => {
    const fundo = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#f6f5f1'
    let novo: MapaGL
    try {
      novo = new MapaGL({
        container: container.current!,
        // Sem mapa base: nada de tiles, fontes ou ícones de terceiros.
        style: {
          version: 8,
          sources: {},
          layers: [{ id: 'fundo', type: 'background', paint: { 'background-color': fundo } }],
        },
        center: [-44.7, -18.5],
        zoom: 5,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
      })
    } catch (e) {
      console.error(e)
      queueMicrotask(() => setSemWebgl(true))
      return
    }
    novo.touchZoomRotate.disableRotation()

    novo.on('load', () => {
      novo.addSource('municipios', { type: 'geojson', data: VAZIO, promoteId: 'id' })
      novo.addSource('focos', { type: 'geojson', data: VAZIO })
      novo.addSource('ucs', { type: 'geojson', data: VAZIO, promoteId: 'id' })
      CAMADAS.forEach((camada) => novo.addLayer(camada))

      novo.on('click', (e: MapMouseEvent) => {
        const alvo = sobOCursor(novo, e.point)
        if (!alvo) return
        atuais.current.onEscolher(
          alvo.tipo === 'uc' ? { tipo: 'uc', id: alvo.id } : { tipo: 'municipio', id: alvo.id },
        )
      })
      novo.on('mousemove', (e: MapMouseEvent) => {
        const alvo = sobOCursor(novo, e.point)
        if (!alvo) return setDica(null)
        const lista = alvo.tipo === 'uc' ? atuais.current.ucsVisiveis : atuais.current.municipios
        const focos = lista.find((item) => item.id === alvo.id)?.focos
        setDica({
          texto: focos === undefined ? alvo.nome : `${alvo.nome}: ${numero(focos)} focos`,
          x: e.point.x,
          y: e.point.y,
          aEsquerda: e.point.x > container.current!.clientWidth / 2,
        })
      })
      novo.on('mouseout', () => setDica(null))
      novo.on('movestart', () => setDica(null))
      setMapa(novo)
    })

    return () => {
      setMapa(null)
      novo.remove()
    }
  }, [])

  useEffect(() => {
    mapa?.getSource<GeoJSONSource>('municipios')?.setData(geoMunicipios.dados ?? VAZIO)
  }, [mapa, geoMunicipios.dados])
  useEffect(() => {
    mapa?.getSource<GeoJSONSource>('ucs')?.setData(geoUcs.dados ?? VAZIO)
  }, [mapa, geoUcs.dados])
  useEffect(() => {
    mapa?.getSource<GeoJSONSource>('focos')?.setData(geoFocos.dados ?? VAZIO)
  }, [mapa, geoFocos.dados])

  const q = quebras(municipios.reduce((max, m) => Math.max(max, m.focos), 0))

  useEffect(() => {
    if (!mapa) return
    // O ranking é completo: sobrescrever basta; só se limpa quando ele não existe.
    if (municipios.length === 0) mapa.removeFeatureState({ source: 'municipios' })
    for (const m of municipios) {
      mapa.setFeatureState({ source: 'municipios', id: m.id }, estadoMunicipio(m, { minFocos, soComUc, cidade }))
    }
  }, [mapa, municipios, minFocos, soComUc, cidade])

  useEffect(() => {
    mapa?.setPaintProperty('municipios-fill', 'fill-color', corMunicipios(q))
  }, [mapa, q])

  useEffect(() => {
    if (!mapa) return
    mapa.setPaintProperty('municipios-fill', 'fill-opacity', opacidadeMunicipios(cidade !== null))
    mapa.setFilter('focos', cidade === null ? null : ['==', ['get', 'municipioId'], cidade])
    mapa.setFilter('cidade-realce', filtroId(cidade))
    mapa.setFilter('selecao-municipio', filtroId(selecao?.tipo === 'municipio' ? selecao.id : null))
    mapa.setFilter('selecao-uc', filtroId(selecao?.tipo === 'uc' ? selecao.id : null))
  }, [mapa, cidade, selecao])

  useEffect(() => {
    if (!mapa) return
    for (const [camada, filtro] of Object.entries(filtrosUcs(ucsVisiveis.map((u) => u.id)))) {
      mapa.setFilter(camada, filtro)
    }
  }, [mapa, ucsVisiveis])

  useEffect(() => {
    if (!mapa) return
    const visibilidade = (v: boolean) => (v ? 'visible' : 'none')
    mapa.setLayoutProperty('focos', 'visibility', visibilidade(camadas.focos))
    for (const camada of CAMADAS_UCS) mapa.setLayoutProperty(camada, 'visibility', visibilidade(camadas.ucs))
  }, [mapa, camadas])

  // Cada pedido é atendido uma vez, assim que a geometria do alvo estiver disponível.
  const atendido = useRef<{ mapa: MapaGL; n: number }>(null)
  useEffect(() => {
    const { alvo, n } = enquadrar
    if (!mapa || (atendido.current?.mapa === mapa && atendido.current.n === n)) return
    const doEstado = alvo === 'estado' || alvo === null
    const colecao = !doEstado && alvo.tipo === 'uc' ? geoUcs.dados : geoMunicipios.dados
    const feicoes: Feature<Geometry, { id: number | string }>[] = colecao?.features ?? []
    const caixa = limites(feicoes.filter((f) => doEstado || f.properties.id === alvo.id).map((f) => f.geometry))
    if (!caixa) return
    atendido.current = { mapa, n }
    mapa.fitBounds(caixa, { animate: n > 0 })
  }, [mapa, enquadrar, geoMunicipios.dados, geoUcs.dados])

  return (
    <div className="card mapa">
      <div id="c" ref={container} role="region" aria-label="Mapa de focos por município e unidades de conservação" />
      <Legenda quebras={q} />
      <div className="zoom">
        <button type="button" aria-label="Aproximar" onClick={() => mapa?.zoomIn()}>
          +
        </button>
        <button type="button" aria-label="Afastar" onClick={() => mapa?.zoomOut()}>
          −
        </button>
        <button type="button" onClick={onEnquadrarEstado}>
          Estado
        </button>
      </div>
      {dica && (
        <div
          id="dica"
          style={{
            display: 'block',
            left: dica.x,
            top: dica.y + 12,
            transform: dica.aEsquerda ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)',
          }}
        >
          {dica.texto}
        </div>
      )}
    </div>
  )
}
