/* global Image, document */
// Pictures of the real demos, for the big screens in the city on phones, where the demo itself opens as a card.
// Run after changing a demo: npm run build, npx vite preview, then node scripts/screens.mjs <address> <folder with @playwright/test>
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const [site, tools] = process.argv.slice(2)
const { chromium } = createRequire(join(tools, 'package.json'))('@playwright/test')
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
for (const [language, path] of [['en', '/'], ['es', '/es/']]) {
  const page = await (await browser.newContext({ bypassCSP: true, viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 })).newPage()
  await page.goto(new URL(path, site).href)
  await page.waitForSelector('[data-backdrop][data-live=true]', { state: 'attached' })
  for (const [stop, name, behind] of [['control-room', 'board', '#0b2f45'], ['phone', 'phone', '#1a2036']]) {
    const panel = `[data-testid=panel-${stop}]`
    const style = await page.addStyleTag({ content: `html,body{background:${behind}!important} body *{visibility:hidden!important} ${panel},${panel} *{visibility:visible!important} ${panel}{transform:none!important;opacity:1!important}` })
    await page.waitForTimeout(500)
    const { width, height } = await page.$eval(panel, (el) => ({ width: el.offsetWidth, height: el.offsetHeight }))
    const png = (await page.screenshot({ clip: { x: 0, y: 0, width, height } })).toString('base64')
    const webp = await page.evaluate(async (data) => {
      const picture = new Image()
      picture.src = `data:image/png;base64,${data}`
      await picture.decode()
      const canvas = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height })
      canvas.getContext('2d').drawImage(picture, 0, 0)
      return canvas.toDataURL('image/webp', 0.8).split(',')[1]
    }, png)
    writeFileSync(`public/city/${name}-${language}.webp`, Buffer.from(webp, 'base64'))
    await style.evaluate((el) => el.remove())
  }
}
await browser.close()
