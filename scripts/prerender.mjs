// Puts the rendered page into dist/index.html so it reads before any script loads.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { brotliCompressSync, gzipSync } from 'node:zlib'

const { render } = await import(pathToFileURL('dist-ssr/entry-server.js').href)
const slot = '<div id="root"></div>'
const template = readFileSync('dist/index.html', 'utf8')
if (!template.includes(slot)) throw new Error('dist/index.html has no empty #root to fill')

const html = template.replace(slot, () => `<div id="root">${render()}</div>`)
writeFileSync('dist/index.html', html)
writeFileSync('dist/index.html.br', brotliCompressSync(html))
writeFileSync('dist/index.html.gz', gzipSync(html))
rmSync('dist-ssr', { recursive: true })
