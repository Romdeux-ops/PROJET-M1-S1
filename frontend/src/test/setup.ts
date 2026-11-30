import '@testing-library/jest-dom/vitest'

import { cleanup, configure } from '@testing-library/react'

import { resetDb } from '@/mocks/db'
import { server } from '@/mocks/node'

// 1 s par defaut : trop court sur une machine chargee ou en integration continue (les tests echouaient au hasard).
// Ce delai n'allonge que les echecs : une attente reussie rend la main des que l'element est la.
configure({ asyncUtilTimeout: 5000 })

// APIs navigateur absentes de jsdom mais utilisees par Radix et le theme.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
})

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.IntersectionObserver ??= class {
  readonly root = null
  readonly rootMargin = ''
  readonly scrollMargin = ''
  readonly thresholds = []
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

Element.prototype.scrollIntoView ??= () => {}
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.releasePointerCapture ??= () => {}

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
  resetDb()
  localStorage.clear()
})
afterAll(() => server.close())
