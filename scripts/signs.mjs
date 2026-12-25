/* global document */
// Draws the Kumo Ramen signs of the city from the dish photos: the two billboards and the menu on the shop's wall.
// node scripts/signs.mjs <folder with the original photos> <folder with @playwright/test> <folder with sharp>
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const [photos, tools, pictures] = process.argv.slice(2)
const { chromium } = createRequire(join(tools, 'package.json'))('@playwright/test')
const sharp = createRequire(join(pictures, 'package.json'))('sharp')
const inline = (bytes, type) => `data:${type};base64,${bytes.toString('base64')}`

// The same crops and grades as in the product: kumo-ramen/render/photos.mjs
const CROPS = {
  start: ['31302291', { left: 0, top: 560, width: 2600, height: 3000 }, [1.05, 1, 0.92], 10],
  tonkotsu: ['31302296', { left: 0, top: 775, width: 2600, height: 2080 }, [1.05, 1, 0.9], 14],
  miso: ['1907244', { left: 254, top: 1853, width: 1737, height: 1390 }, [1.12, 1.1, 1.04], 0],
  shoyu: ['24186433', { left: 970, top: 250, width: 1240, height: 992 }, [1.04, 1.02, 0.98], 6],
}
const src = {}
for (const [name, [photo, crop, gain, shade]] of Object.entries(CROPS)) {
  const graded = await sharp(join(photos, `${photo}.jpg`)).extract(crop).resize(1000).linear(gain, gain.map(() => -shade)).png().toBuffer()
  src[name] = inline(graded, 'image/png')
  if (name !== 'start') await sharp(graded).resize(600).avif({ quality: 52, effort: 7 }).toFile(`public/dishes/${name}.avif`)
}

const font = inline(readFileSync('public/fonts/unbounded-latin-wght-normal.woff2'), 'font/woff2')
const base = `@font-face{font-family:U;font-weight:200 900;src:url(${font})}*{box-sizing:border-box;margin:0}body{background:#0e0c0b;color:#f7efe3;font-family:U;overflow:hidden}`
const DISHES = [['tonkotsu', 'Tonkotsu', 14], ['miso', 'Spicy Miso', 13], ['shoyu', 'Veggie Shoyu', 12]]
const SIGNS = {
  shop: [500, 700, `<style>${base}
    img{position:absolute;left:-14px;top:30px;width:532px;-webkit-mask:linear-gradient(transparent 12%,#000 34% 88%,transparent)}
    h1{position:absolute;inset:34px 0 auto;text-align:center;font-size:76px;line-height:.98;font-weight:800;color:#ffe9dc;text-shadow:0 0 26px #ff4a2e,0 0 70px #ff4a2e}
    p{position:absolute;inset:auto 0 26px;text-align:center;font-size:30px;font-weight:600;color:#ffd9c6}</style>
    <img src="${src.start}"><h1>KUMO<br>RAMEN</h1><p>Order online</p>`],
  app: [500, 700, `<style>${base}
    body{background:linear-gradient(170deg,#3a1f12,#120d0b 70%)}
    main{position:absolute;inset:44px 86px -40px;overflow:hidden;border:9px solid #6b5a4b;border-radius:58px;background:#0e0c0b;box-shadow:0 0 60px #ff8a5c55}
    b{display:block;margin-top:34px;text-align:center;font-size:60px;font-weight:600}
    p{margin:18px 20px 0;padding:16px 10px;border-radius:20px;background:#2b241d;text-align:center;font-size:25px;line-height:1.25;font-weight:600}
    img{position:absolute;left:-88px;bottom:44px;width:486px;-webkit-mask:linear-gradient(transparent,#000 16%)}</style>
    <main><b>19:42</b><img src="${src.miso}"><p>Your order<br>is ready</p></main>`],
  'kumo/menu': [1000, 639, `<style>${base}
    h1{padding:26px 36px 20px;font-size:40px;font-weight:700}h1 span{float:right;padding-top:12px;font-size:22px;font-weight:500;color:#c0b2a1}
    ul{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;padding:0 24px;list-style:none}
    li{height:528px;overflow:hidden;border-radius:16px;background:#1f1a16;text-align:center}
    i{display:block;height:374px;background-size:cover;background-position:center}
    h2{margin-top:28px;font-size:31px;font-weight:700;white-space:nowrap}strong{display:block;margin-top:12px;font-size:36px;color:#ff8a5c}</style>
    <h1>Kumo Ramen<span>Open until late</span></h1>
    <ul>${DISHES.map(([id, name, price]) => `<li><i style="background-image:url(${src[id]})"></i><h2>${name}</h2><strong>$${price}</strong></li>`).join('')}</ul>`],
}
const browser = await chromium.launch({ channel: 'chrome' })
for (const [name, [width, height, html]] of Object.entries(SIGNS)) {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.setContent(html)
  await page.evaluate(() => document.fonts.ready)
  await sharp(await page.screenshot()).webp({ quality: 82 }).toFile(`public/city/${name}.webp`)
}
await browser.close()
