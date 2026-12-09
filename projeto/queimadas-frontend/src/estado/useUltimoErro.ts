import { useState } from 'react'

/** A mensagem que surgiu por último entre as ainda ativas; `undefined` quando nenhuma busca falhou. */
export function useUltimoErro(erros: (string | null)[]): string | undefined {
  const [anteriores, setAnteriores] = useState<string[]>([])
  const ativos = new Set(erros.filter((e) => e !== null))
  // Mantém a ordem de chegada: sai o que se resolveu, entra no fim o que é novo.
  const mantidos = anteriores.filter((e) => ativos.has(e))
  const ordem = [...mantidos, ...[...ativos].filter((e) => !mantidos.includes(e))]
  if (ordem.length !== anteriores.length || ordem.some((e, i) => e !== anteriores[i])) {
    setAnteriores(ordem)
  }
  return ordem.at(-1)
}
