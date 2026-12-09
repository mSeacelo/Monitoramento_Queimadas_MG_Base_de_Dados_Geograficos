import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

vi.mock('maplibre-gl', () => import('./maplibreFalso.ts'))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
