import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import type { Acao } from '../estado/filtros.ts'
import { FiltrosProvider } from '../estado/FiltrosContext.tsx'
import { useDetalhe } from '../estado/useDetalhe.ts'
import { useFiltros } from '../estado/useFiltros.ts'
import { fetchFalso } from '../test/fetchFalso.ts'
import { Detalhes } from './Detalhes.tsx'

const UC = {
  id: 'federal-1',
  nome: 'Parque Teste',
  esfera: 'Federal',
  grupo: 'Proteção Integral',
  categoria: 'Parque',
  focos: 3,
  focosEntorno: 1,
  municipios: [{ id: '1', nome: 'Alfa', esfera: 'Cidade', focos: 4 }],
  serie: [{ mes: '2026-09', focos: 4 }],
}
const CIDADE = {
  id: 2,
  nome: 'Unaí',
  focos: 1500,
  ucs: [{ id: 'estadual-7', nome: 'APA Sete', esfera: 'Estadual', focos: 2 }],
  serie: [],
}
const MESES = ['2026-08', '2026-09', '2026-10']

const SEL_UC: Acao = { t: 'selecionarUc', id: 'federal-1', municipiosDaUc: [] }
const SEL_CIDADE: Acao = { t: 'selecionarMunicipio', id: 2 }

function Disparar({ rotulo, acao }: { rotulo: string; acao: Acao }) {
  const { despachar } = useFiltros()
  return <button onClick={() => despachar(acao)}>{rotulo}</button>
}

const onEscolher = vi.fn()

function Painel({ nome }: { nome?: string }) {
  return <Detalhes {...useDetalhe()} nome={nome} meses={MESES} onEscolher={onEscolher} />
}

function montar(responder: (url: string) => Response | Promise<Response> | undefined = () => undefined, nome?: string) {
  const falso = fetchFalso(
    (url) =>
      responder(url) ??
      (url.startsWith('/api/ucs/')
        ? Response.json(UC)
        : url.startsWith('/api/municipios/')
          ? Response.json(CIDADE)
          : undefined),
  )
  render(
    <FiltrosProvider>
      <Disparar rotulo="uc" acao={SEL_UC} />
      <Disparar rotulo="cidade" acao={SEL_CIDADE} />
      <Disparar rotulo="sem entorno" acao={{ t: 'definirBuffer', km: 0 }} />
      <Disparar rotulo="mês" acao={{ t: 'definirMes', mes: '2026-08' }} />
      <Disparar rotulo="grupo" acao={{ t: 'definirGrupo', grupo: 'uso-sustentavel' }} />
      <Disparar rotulo="sem federal" acao={{ t: 'alternarEsfera', esfera: 'Federal' }} />
      <Painel nome={nome} />
    </FiltrosProvider>,
  )
  const usuario = userEvent.setup()
  const clicar = (name: string) => usuario.click(screen.getByRole('button', { name }))
  return { falso, clicar }
}

const titulo = () => screen.getByRole('heading', { level: 2 })

describe('Detalhes', () => {
  test('sem seleção mostra a ajuda e não consulta a API', () => {
    const { falso } = montar()
    expect(titulo()).toHaveTextContent('Detalhes')
    expect(
      screen.getByText(
        'Pesquise ou clique em uma cidade ou UC. Em uma cidade, o filtro mostra só os focos e as UCs dela.',
      ),
    ).toBeInTheDocument()
    expect(falso).not.toHaveBeenCalled()
  })

  test('UC: resumo com entorno, cidades como botões e série com zeros', async () => {
    const { falso, clicar } = montar()
    await clicar('uc')
    expect(
      await screen.findByText('Federal · Proteção Integral · 3 focos no período · 1 no entorno de 3 km'),
    ).toBeInTheDocument()
    expect(titulo()).toHaveTextContent('Parque Teste')
    expect(falso).toHaveBeenCalledWith('/api/ucs/federal-1?buffer=3', expect.anything())
    expect(screen.getByText('Cidades que a UC abrange (focos na cidade):')).toBeInTheDocument()

    const barras = [...document.querySelectorAll<HTMLElement>('.meses > div')]
    expect(barras.map((b) => b.title)).toEqual(['ago/2026: 0', 'set/2026: 4', 'out/2026: 0'])
    expect(barras.map((b) => b.style.height)).toEqual(['0%', '100%', '0%'])
    expect(screen.getByText('Série mensal ago/2026 a out/2026 (máx. 4)')).toBeInTheDocument()

    await clicar('Alfa · 4')
    expect(onEscolher).toHaveBeenCalledWith({ tipo: 'municipio', id: 1 })
  })

  test('UC sem entorno e sem grupo; mês e entorno vão na consulta', async () => {
    const { falso, clicar } = montar((url) =>
      url.startsWith('/api/ucs/') ? Response.json({ ...UC, grupo: null, focosEntorno: null, municipios: [] }) : undefined,
    )
    await clicar('sem entorno')
    await clicar('mês')
    await clicar('uc')
    expect(await screen.findByText('Federal · grupo não informado · 3 focos no período')).toBeInTheDocument()
    expect(screen.queryByText(/no entorno/)).not.toBeInTheDocument()
    expect(screen.getByText('nenhuma encontrada')).toBeInTheDocument()
    expect(falso).toHaveBeenCalledWith('/api/ucs/federal-1?mes=2026-08&buffer=0', expect.anything())
  })

  test('cidade: usa mês, esferas e grupo; UCs como botões', async () => {
    const { falso, clicar } = montar()
    await clicar('mês')
    await clicar('grupo')
    await clicar('sem federal')
    await clicar('cidade')
    expect(await screen.findByText('Cidade · 1.500 focos no período')).toBeInTheDocument()
    expect(titulo()).toHaveTextContent('Unaí')
    expect(falso).toHaveBeenCalledWith(
      '/api/municipios/2?mes=2026-08&esferas=estadual,municipal&grupo=uso-sustentavel',
      expect.anything(),
    )
    expect(screen.getByText('UCs que tocam a cidade (focos na UC):')).toBeInTheDocument()
    expect(screen.getByText('Série mensal ago/2026 a out/2026 (máx. 0)')).toBeInTheDocument()
    await clicar('APA Sete · 2')
    expect(onEscolher).toHaveBeenCalledWith({ tipo: 'uc', id: 'estadual-7' })
  })

  test('enquanto a nova seleção carrega não mostra os dados da anterior', async () => {
    let responder!: () => void
    const { clicar } = montar(
      (url) =>
        url.startsWith('/api/municipios/')
          ? new Promise<Response>((r) => {
              responder = () => r(Response.json(CIDADE))
            })
          : undefined,
      'Nome novo',
    )
    await clicar('uc')
    await screen.findByRole('button', { name: 'Alfa · 4' })
    await clicar('cidade')
    expect(titulo()).toHaveTextContent('Nome novo')
    expect(screen.getByText('Carregando…')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Alfa · 4' })).not.toBeInTheDocument()
    expect(screen.queryByText(/focos no período/)).not.toBeInTheDocument()
    await act(async () => responder())
    await waitFor(() => expect(screen.getByText('Cidade · 1.500 focos no período')).toBeInTheDocument())
  })

  test('falha mantém o título e não fica carregando', async () => {
    const { clicar } = montar(() => Response.json({ erro: 'falhou' }, { status: 500 }), 'Parque Teste')
    await clicar('uc')
    await waitFor(() => expect(screen.queryByText('Carregando…')).not.toBeInTheDocument())
    expect(titulo()).toHaveTextContent('Parque Teste')
    expect(screen.queryByText(/focos no período/)).not.toBeInTheDocument()
  })
})
