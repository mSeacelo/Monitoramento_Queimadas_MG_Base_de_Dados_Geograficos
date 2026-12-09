import { useEffect, useState, type KeyboardEvent } from 'react'
import { api } from '../api/cliente.ts'
import type { ResultadoBusca } from '../api/tipos.ts'

const ESPERA_MS = 200

interface Props {
  onEscolher: (r: ResultadoBusca) => void
  /** Recebe a falha da consulta atual, ou null quando não há. Use uma função estável. */
  onErro?: (erro: string | null) => void
}

export function Busca({ onEscolher, onErro }: Props) {
  const [texto, setTexto] = useState('')
  const [resposta, setResposta] = useState<{ itens?: ResultadoBusca[]; erro?: string } | null>(null)
  const [fechada, setFechada] = useState(false)
  const [ativo, setAtivo] = useState(-1)

  const termo = texto.trim()
  const itens = resposta?.itens
  const erro = resposta?.erro ?? null
  const aberta = !fechada && itens !== undefined

  // Debounce: cada termo novo cancela o timer e a requisição do anterior.
  useEffect(() => {
    if (!termo) return
    const controle = new AbortController()
    const timer = setTimeout(() => {
      api.busca(termo, controle.signal).then(
        (itens) => {
          if (!controle.signal.aborted) setResposta({ itens })
        },
        (e: unknown) => {
          if (!controle.signal.aborted) setResposta({ erro: e instanceof Error ? e.message : String(e) })
        },
      )
    }, ESPERA_MS)
    return () => {
      clearTimeout(timer)
      controle.abort()
    }
  }, [termo])

  useEffect(() => onErro?.(erro), [erro, onErro])

  function digitar(valor: string) {
    setTexto(valor)
    setFechada(false)
    // A resposta guardada é sempre a do termo atual.
    if (valor.trim() !== termo) {
      setResposta(null)
      setAtivo(-1)
    }
  }

  function escolher(r: ResultadoBusca) {
    digitar('')
    onEscolher(r)
  }

  function mover(passo: 1 | -1) {
    if (!itens?.length) return
    const novo = Math.min(Math.max(ativo + passo, 0), itens.length - 1)
    setAtivo(novo)
    document.getElementById(`sug-${novo}`)?.scrollIntoView?.({ block: 'nearest' })
  }

  function teclar(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!aberta) setFechada(false)
      else mover(e.key === 'ArrowDown' ? 1 : -1)
    } else if (e.key === 'Enter') {
      const item = aberta ? itens[Math.max(ativo, 0)] : undefined
      if (item) escolher(item)
    } else if (e.key === 'Escape') {
      // Sem isso o input type=search apagaria o texto.
      e.preventDefault()
      setFechada(true)
    }
  }

  return (
    <div className="busca">
      <input
        type="search"
        id="q"
        role="combobox"
        aria-label="Pesquisar unidade de conservação ou cidade"
        aria-expanded={aberta}
        aria-controls="sug"
        aria-autocomplete="list"
        aria-activedescendant={aberta && ativo >= 0 ? `sug-${ativo}` : undefined}
        placeholder="Pesquisar unidade de conservação ou cidade (ex.: parque, Unaí, APA)…"
        autoComplete="off"
        value={texto}
        onChange={(e) => digitar(e.target.value)}
        onKeyDown={teclar}
        onFocus={() => setFechada(false)}
        onBlur={() => setFechada(true)}
      />
      {/* O preventDefault impede que o blur feche a lista antes do clique (ou ao arrastar a rolagem). */}
      <div id="sug" role="listbox" style={aberta ? { display: 'block' } : undefined} onMouseDown={(e) => e.preventDefault()}>
        {aberta &&
          itens.map((r, i) => (
            <button
              type="button"
              role="option"
              id={`sug-${i}`}
              key={`${r.tipo}-${r.id}`}
              className={i === ativo ? 'on' : undefined}
              aria-selected={i === ativo}
              tabIndex={-1}
              onClick={() => escolher(r)}
            >
              <span>{r.nome}</span>
              <span className={`tag ${r.rotulo}`}>{r.rotulo}</span>
            </button>
          ))}
        {aberta && itens.length === 0 && (
          <div className="mut" style={{ padding: 8 }}>
            Nada encontrado.
          </div>
        )}
      </div>
    </div>
  )
}
