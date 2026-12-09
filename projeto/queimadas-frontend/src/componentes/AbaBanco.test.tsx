import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { AbaBanco } from './AbaBanco'

describe('AbaBanco', () => {
  test('descreve o esquema atual do banco, com chave id e relações espaciais', () => {
    const { container } = render(<AbaBanco />)
    const texto = container.textContent ?? ''
    expect(texto).toContain('espacial com municipios (ST_Intersects)')
    expect(texto).toContain('total de focos por município (QGIS)')
    expect(texto).toContain('count(f.id)')
    expect(texto).not.toMatch(/\bfid\b|_fid\b|vw_ucs/)
  })
})
