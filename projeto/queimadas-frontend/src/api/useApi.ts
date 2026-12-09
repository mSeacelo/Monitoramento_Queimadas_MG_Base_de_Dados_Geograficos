import { useEffect, useState } from 'react'

/**
 * Executa `carregar` na montagem e sempre que `deps` mudam, abortando a requisição anterior.
 * As deps são comparadas com `Object.is`: use valores estáveis (não crie objetos/arrays dentro da lista).
 * Durante a recarga `dados` mantém o resultado anterior; em caso de erro fica `undefined`.
 */
export function useApi<T>(
  carregar: (s: AbortSignal) => Promise<T>,
  deps: unknown[],
): { dados: T | undefined; erro: string | null; carregando: boolean } {
  // Um pedido novo por mudança de deps, guardando o `carregar` daquele render.
  const [pedido, setPedido] = useState({ deps, carregar })
  if (deps.length !== pedido.deps.length || deps.some((d, i) => !Object.is(d, pedido.deps[i]))) {
    setPedido({ deps, carregar })
  }

  const [resultado, setResultado] = useState<{ pedido?: object; dados?: T; erro: string | null }>({ erro: null })

  useEffect(() => {
    const controle = new AbortController()
    pedido.carregar(controle.signal).then(
      (dados) => {
        if (!controle.signal.aborted) setResultado({ pedido, dados, erro: null })
      },
      (e: unknown) => {
        if (!controle.signal.aborted) setResultado({ pedido, erro: e instanceof Error ? e.message : String(e) })
      },
    )
    return () => controle.abort()
  }, [pedido])

  const carregando = resultado.pedido !== pedido
  return { dados: resultado.dados, erro: carregando ? null : resultado.erro, carregando }
}
