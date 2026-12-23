// Puts the rendered page into both home pages so they read before any script loads.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const { render } = await import(pathToFileURL('dist-ssr/entry-server.js').href)
const slot = '<div id="root"></div>'
for (const [language, file] of [['en', 'dist/index.html'], ['es', 'dist/es/index.html']]) {
  const template = readFileSync(file, 'utf8')
  if (!template.includes(slot)) throw new Error(`${file} has no empty #root to fill`)
  writeFileSync(file, template.replace(slot, () => `<div id="root">${render(language)}</div>`))
}
rmSync('dist-ssr', { recursive: true })

// macOS leaves these in public/, and they list file names.
for (const file of readdirSync('dist', { recursive: true })) {
  if (file.endsWith('.DS_Store')) rmSync(`dist/${file}`)
}
