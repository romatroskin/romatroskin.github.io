import { expect, afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import * as matchers from '@testing-library/jest-dom/matchers'
import * as axeMatchers from 'vitest-axe/matchers'
import 'vitest-axe/extend-expect'

// Extend Vitest's expect with jest-dom matchers and vitest-axe matchers
expect.extend(matchers)
expect.extend(axeMatchers)

// Cleanup after each test to prevent state leakage
afterEach(() => {
  cleanup()
})

// Mock ResizeObserver for test environment
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Mock matchMedia for test environment
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  }),
})

// jsdom has no layout, so scrolling is a no-op
window.scrollTo = () => {}
