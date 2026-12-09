export interface LinhaCsv {
  nome: string
  esfera: string
  focos: number
}

const aspas = (texto: string) => `"${texto.replaceAll('"', '""')}"`

/** Separado por ';' e com BOM, para o Excel em pt-BR abrir direto e reconhecer os acentos. */
export function gerarCsv(linhas: LinhaCsv[]): string {
  const corpo = linhas.map((l) => `${aspas(l.nome)};${aspas(l.esfera)};${l.focos}`)
  return `\uFEFFnome;esfera;focos\n${corpo.join('\n')}`
}

export function baixarCsv(nomeArquivo: string, conteudo: string): void {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo
  link.click()
  URL.revokeObjectURL(url)
}
