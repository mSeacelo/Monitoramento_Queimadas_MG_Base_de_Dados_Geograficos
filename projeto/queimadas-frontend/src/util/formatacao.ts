const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** '2026-08' → 'ago/2026' */
export function rotuloMes(mes: string): string {
  const [ano, m] = mes.split('-')
  return `${MESES[Number(m) - 1]}/${ano}`
}

export function numero(valor: number): string {
  return valor.toLocaleString('pt-BR')
}

/** Recebe o valor já em porcentagem: 62.5 → '62,5%' */
export function percentual(valor: number): string {
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
}
