import { expect, test } from 'vitest'
import { numero, percentual, rotuloMes } from './formatacao.ts'

test('rotula mês', () => expect(rotuloMes('2026-08')).toBe('ago/2026'))
test('rotula os extremos do ano', () => {
  expect(rotuloMes('2025-01')).toBe('jan/2025')
  expect(rotuloMes('2025-12')).toBe('dez/2025')
})
test('número pt-BR', () => expect(numero(1234)).toBe('1.234'))
test('percentual pt-BR', () => expect(percentual(62.5)).toBe('62,5%'))
