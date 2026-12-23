// Puts the rendered page into dist/index.html so it reads before any script loads.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const { render } = await import(pathToFileURL('dist-ssr/entry-server.js').href)
const slot = '<div id="root"></div>'
const template = readFileSync('dist/index.html', 'utf8')
if (!template.includes(slot)) throw new Error('dist/index.html has no empty #root to fill')

const html = template.replace(slot, () => `<div id="root">${render()}</div>`)
writeFileSync('dist/index.html', html)
rmSync('dist-ssr', { recursive: true })

// macOS leaves these in public/, and they list file names.
for (const file of readdirSync('dist', { recursive: true })) {
  if (file.endsWith('.DS_Store')) rmSync(`dist/${file}`)
}
