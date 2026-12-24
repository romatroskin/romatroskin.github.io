// Turns the baked pictures into small web files. node render/pack.mjs bakedir (uses sharp from the watch film project)
import { createRequire } from 'node:module'
import { copyFileSync, mkdirSync, statSync, readFileSync, writeFileSync } from 'node:fs'
const sharp = createRequire(`${process.env.HOME}/Developer/watch-film/package.json`)('sharp')
const [from] = process.argv.slice(2)
const to = new URL('../public/city/kumo/', import.meta.url).pathname
mkdirSync(to, { recursive: true })
const jobs = []
for (const [suffix, size] of [['', 2048], ['-small', 1024]]) {
  jobs.push(sharp(`${from}/front-light.png`).resize(size, size).webp({ quality: 84, smartSubsample: true }).toFile(`${to}front${suffix}.webp`))
  jobs.push(sharp(`${from}/room-light.png`).resize(size / 2, size / 2).webp({ quality: 80, smartSubsample: true }).toFile(`${to}room${suffix}.webp`))
  jobs.push(sharp(`${from}/front-relief.png`).resize(size, size, { kernel: 'linear' }).avif({ quality: 62, chromaSubsampling: '4:4:4' }).toFile(`${to}relief${suffix}.avif`))
}
for (const tile of ['asphalt', 'paving']) jobs.push(sharp(`${from}/${tile}.png`).resize(512, 512).webp({ quality: 88, smartSubsample: true }).toFile(`${to}${tile}.webp`))
await Promise.all(jobs)
copyFileSync(`${from}/shop.bin`, `${to}shop.bin`)
writeFileSync(new URL('../src/scene/kumo.json', import.meta.url), JSON.stringify(JSON.parse(readFileSync(`${from}/shop.json`)), null, 2) + '\n')
for (const f of ['front', 'front-small', 'room', 'room-small'].map((n) => n + '.webp').concat('relief.avif', 'relief-small.avif', 'asphalt.webp', 'paving.webp', 'shop.bin')) console.log(f, Math.round(statSync(to + f).size / 1024) + ' KB')
