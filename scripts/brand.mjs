// Draws every icon and share card from public/logo.svg. Run after changing the logo or the headline:
// Needs ffmpeg.
//   node scripts/brand.mjs <folder that has @playwright/test installed> [folder for profile pictures]
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const { chromium } = createRequire(resolve(process.argv[2] ?? '.', 'package.json'))('@playwright/test')
const NIGHT = '#05060f'
const logo = readFileSync('public/logo.svg', 'utf8')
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

// The pictures shown when someone shares a link.
const data = (path, type) => `data:${type};base64,${readFileSync(path).toString('base64')}`
const card = (headline) => `<style>
  @font-face { font-family: Unbounded; font-weight: 200 900; src: url(${data('public/fonts/unbounded-latin-wght-normal.woff2', 'font/woff2')}) }
  * { margin: 0; box-sizing: border-box }
  body { display: flex; flex-direction: column; justify-content: space-between; width: 1200px; height: 630px; padding: 62px 72px 76px; color: #eef2ff; font: 700 70px/1.17 Unbounded;
    background: linear-gradient(rgb(5 6 15 / 0.5), rgb(5 6 15 / 0.3) 40%, rgb(5 6 15 / 0.8) 72%), url(${data('public/stills/city-wide.webp', 'image/webp')}) center / cover }
  div { display: flex; align-items: center; gap: 20px; font-size: 31px; font-weight: 600 }
  svg { height: 68px }
</style><div>${logo}Puff Puff Dev</div><p>${headline}</p>`
await page.setViewportSize({ width: 1200, height: 630 })
for (const [name, headline] of [['og-image', 'We build the software<br>your business runs on.'], ['og-image-es', 'Hacemos el software<br>que mueve tu negocio.']]) {
  await page.setContent(card(headline))
  await page.evaluate('document.fonts.ready.then(() => null)')
  // Fewer colors halve the file; some apps skip heavy pictures.
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', '-', '-vf', 'split[a][b];[a]palettegen[p];[b][p]paletteuse', `public/${name}.png`], { input: await page.screenshot() })
}

const extra = process.argv[3]
if (extra) {
  const dark = logo.replace('#fff', NIGHT)
  writeFileSync(`${extra}/profile.png`, await png(app, 1080))
  writeFileSync(`${extra}/logo_white.svg`, logo)
  writeFileSync(`${extra}/logo_black.svg`, dark)
  for (const [name, mark, color] of [['logo_with_name_white', logo, '#ffffff'], ['logo_with_name_black', dark, NIGHT]]) {
    await page.setViewportSize({ width: 1440, height: 300 })
    await page.setContent(`${card('').split('</style>')[0]} body { width: max-content; height: auto; padding: 0; background: none; color: ${color} } div { gap: 48px; font-size: 130px } svg { height: 240px }</style><div>${mark}Puff Puff Dev</div>`)
    await page.evaluate('document.fonts.ready.then(() => null)')
    writeFileSync(`${extra}/${name}.png`, await page.locator('div').screenshot({ omitBackground: true }))
  }
}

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
