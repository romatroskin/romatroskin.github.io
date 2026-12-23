// Draws every icon from the logo in public/dp_white.svg. Run after changing the logo:
//   node scripts/icons.mjs <folder that has @playwright/test installed>
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const { chromium } = createRequire(resolve(process.argv[2] ?? '.', 'package.json'))('@playwright/test')
const NIGHT = '#05060f'
const logo = readFileSync('public/dp_white.svg', 'utf8')
const paths = logo.match(/<path[^>]*>/g).join('')
const [x, y, w, h] = logo.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)

/** The mark in the middle of a night square. `share` is how much of its height the mark takes. */
function icon(share, corner = 0) {
  const side = h / share
  const left = x - (side - w) / 2
  const top = y - (side - h) / 2
  const box = [left, top, side].map((n) => n.toFixed(2))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box[0]} ${box[1]} ${box[2]} ${box[2]}"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[2]}" rx="${(side * corner).toFixed(2)}" fill="${NIGHT}"/>${paths}</svg>\n`
}

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
async function png(svg, size) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`)
  return page.screenshot({ omitBackground: true })
}

const tab = icon(0.8, 0.18)
const app = icon(0.56)
writeFileSync('public/icon.svg', tab)
for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180], ['logo', 512]]) {
  writeFileSync(`public/${name}.png`, await png(app, size))
}
if (process.argv[3]) writeFileSync(process.argv[3], await png(app, 1080)) // a profile picture

// An .ico file is a small table of contents followed by ordinary PNG files.
const sizes = [16, 32, 48]
const images = []
for (const size of sizes) images.push(await png(tab, size))
const head = Buffer.alloc(6 + 16 * sizes.length)
head.writeUInt16LE(1, 2)
head.writeUInt16LE(sizes.length, 4)
let offset = head.length
sizes.forEach((size, i) => {
  const at = 6 + 16 * i
  head.writeUInt8(size, at)
  head.writeUInt8(size, at + 1)
  head.writeUInt16LE(1, at + 4)
  head.writeUInt16LE(32, at + 6)
  head.writeUInt32LE(images[i].length, at + 8)
  head.writeUInt32LE(offset, at + 12)
  offset += images[i].length
})
writeFileSync('public/favicon.ico', Buffer.concat([head, ...images]))
await browser.close()
