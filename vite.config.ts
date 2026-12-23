/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

// https://vitejs.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  publicDir: isSsrBuild ? false : 'public',
  // The home page is an app. The Kumo Ramen page is plain HTML with styles and no scripts.
  build: isSsrBuild ? {} : { rollupOptions: { input: ['index.html', 'kumo-ramen.html'] } },
  plugins: [
    react(),
    tsconfigPaths(),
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
