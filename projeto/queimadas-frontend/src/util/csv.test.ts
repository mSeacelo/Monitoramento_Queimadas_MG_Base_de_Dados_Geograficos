import { afterEach, expect, test, vi } from 'vitest'
import { baixarCsv, gerarCsv } from './csv.ts'

afterEach(() => vi.restoreAllMocks())

test('gera CSV com BOM, aspas duplicadas e uma linha por item', () => {
  expect(gerarCsv([{ nome: 'Parque "X"', esfera: 'Federal', focos: 3 }])).toBe(
    '\uFEFFnome;esfera;focos\n"Parque ""X""";"Federal";3',
  )
  expect(
    gerarCsv([
      { nome: 'A;B', esfera: 'Cidade', focos: 1500 },
      { nome: 'C', esfera: 'Cidade', focos: 0 },
    ]),
  ).toBe('\uFEFFnome;esfera;focos\n"A;B";"Cidade";1500\n"C";"Cidade";0')
})

test('baixa o conteúdo com o nome pedido e libera a URL', async () => {
  const criar = vi.fn<(b: Blob) => string>(() => 'blob:teste')
  const liberar = vi.fn()
  vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL: criar, revokeObjectURL: liberar }))
  const clicado: string[] = []
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clicado.push(this.download, this.getAttribute('href')!)
  })
  baixarCsv('ucs_focos.csv', 'abc')
  expect(clicado).toEqual(['ucs_focos.csv', 'blob:teste'])
  expect(await criar.mock.calls[0][0].text()).toBe('abc')
  expect(liberar).toHaveBeenCalledWith('blob:teste')
})
