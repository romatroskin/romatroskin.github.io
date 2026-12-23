/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'
import { readFileSync } from 'node:fs'

// Plain HTML pages with styles and no scripts. The home page is an app.
const PAGES = ['kumo-ramen', 'websites-and-online-shops', 'custom-web-apps', 'mobile-apps', 'custom-ordering-apps']

/** Fills %head%, %top%, %steps% and %links% in those pages from src/work/parts. */
const sharedParts = {
  name: 'shared-parts',
  transformIndexHtml: {
    order: 'pre' as const,
    handler: (html: string) =>
      html.replace(/%(head|top|steps|links)%/g, (_, part) => readFileSync(`src/work/parts/${part}.html`, 'utf8').trimEnd()),
  },
}

// https://vitejs.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  publicDir: isSsrBuild ? false : 'public',
  build: isSsrBuild ? {} : { rollupOptions: { input: ['index.html', ...PAGES.map((name) => `${name}.html`)] } },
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
