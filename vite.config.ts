/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'
import { existsSync, readFileSync } from 'node:fs'

const PAIRS = JSON.parse(readFileSync('src/work/pages.json', 'utf8')) as [english: string, spanish: string][]

/**
 * The home page is an app. The others are plain HTML with styles and no scripts.
 * Fills %head%, %top%, %steps% and %links% in them from src/work/parts, and tells Google which page is the other language's version.
 */
const sharedParts = {
  name: 'shared-parts',
  transformIndexHtml: {
    order: 'pre' as const,
    handler: (html: string) => {
      const pair = PAIRS.find((addresses) => addresses.some((address) => html.includes(`<link rel="canonical" href="https://puffpuff.dev${address}" />`)))
      if (!pair) return html
      const [english, spanish] = pair
      const inSpanish = html.includes('<html lang="es">')
      const part = (name: string) => {
        const own = `src/work/parts/es/${name}.html`
        return readFileSync(inSpanish && existsSync(own) ? own : `src/work/parts/${name}.html`, 'utf8').trimEnd()
      }
      const alternates = [['en', english], ['es', spanish], ['x-default', english]]
        .map(([language, address]) => `<link rel="alternate" hreflang="${language}" href="https://puffpuff.dev${address}" />`)
        .join('\n    ')
      return html
        .replace(/%(head|top|steps|links)%/g, (_, name) => part(name))
        .replace('%alternates%', alternates)
        .replace(
          '%language%',
          inSpanish
            ? `<a class="language" href="${english}" hreflang="en" lang="en">English</a>`
            : `<a class="language" href="${spanish}" hreflang="es" lang="es">Español</a>`,
        )
    },
  },
}

/** /es/ is es/index.html and /mobile-apps is mobile-apps.html. */
const file = (address: string) => (address.endsWith('/') ? `${address}index` : address).slice(1) + '.html'

// https://vitejs.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  publicDir: isSsrBuild ? false : 'public',
  build: isSsrBuild ? {} : { rollupOptions: { input: PAIRS.flat().map(file) } },
  plugins: [
    react(),
    tsconfigPaths(),
    sharedParts,
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
    css: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'src/setupTests.ts', 'vite.config.ts']
    },
    // Ensure test files can use path aliases from tsconfig.test.json
    alias: {
      '@': '/src'
    }
  }
}))
