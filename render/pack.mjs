// Turns the baked pictures into small web files. node render/pack.mjs bakedir kumo|shops|towers|roofs|hall (uses sharp from the watch film project)
import { createRequire } from 'node:module'
import { mkdirSync, statSync, readFileSync, writeFileSync } from 'node:fs'
import { squeeze } from './shapes.mjs'
const sharp = createRequire(`${process.env.HOME}/Developer/watch-film/package.json`)('sharp')
const [from, set = 'kumo'] = process.argv.slice(2)
const to = new URL('../public/city/kumo/', import.meta.url).pathname
mkdirSync(to, { recursive: true })
const saveShapes = (file) => writeFileSync(file, squeeze(readFileSync(`${from}/shop.bin`), JSON.parse(readFileSync(`${from}/shop.json`))))
if (set === 'shops') {
  const out = new URL('../public/city/street/', import.meta.url).pathname
  mkdirSync(out, { recursive: true })
  await Promise.all(['front', 'room'].flatMap((part) => [['', 1], ['-small', 2]].map(([suffix, by]) => {
    const size = (part === 'front' ? 3072 : 1536) / by
    return sharp(`${from}/${part}-light.png`).resize(size, size).webp({ quality: 82, smartSubsample: true }).toFile(`${out}${part}${suffix}.webp`)
  })))
  saveShapes(`${out}shops.bin`)
  writeFileSync(new URL('../src/scene/neighbors.json', import.meta.url), JSON.stringify(JSON.parse(readFileSync(`${from}/shop.json`)), null, 2) + '\n')
  for (const f of ['front.webp', 'front-small.webp', 'room.webp', 'room-small.webp', 'shops.bin']) console.log(f, Math.round(statSync(out + f).size / 1024) + ' KB')
  process.exit()
}
if (set === 'roofs' || set === 'hall') {
  const out = new URL(`../public/city/${set === 'hall' ? 'hall' : 'towers'}/`, import.meta.url).pathname
  mkdirSync(out, { recursive: true })
  const full = set === 'hall' ? 2048 : 1536
  await Promise.all([['', full], ['-small', full / 2]].map(([suffix, size]) => sharp(`${from}/front-light.png`).resize(size, size).webp({ quality: 82, smartSubsample: true }).toFile(`${out}${set}${suffix}.webp`)))
  saveShapes(`${out}${set}.bin`)
  writeFileSync(new URL(`../src/scene/${set}.json`, import.meta.url), JSON.stringify(JSON.parse(readFileSync(`${from}/shop.json`)), null, 2) + '\n')
  for (const f of [`${set}.webp`, `${set}-small.webp`, `${set}.bin`]) console.log(f, Math.round(statSync(out + f).size / 1024) + ' KB')
  process.exit()
}
if (set === 'towers') {
  // Rooms: 4 by 4 pictures. Walls: 8 by 8 grey ones, four in a row for each piece: street, sky, own window, glass.
  const out = new URL('../public/city/towers/', import.meta.url).pathname
  mkdirSync(out, { recursive: true })
  const two = (n) => String(n).padStart(2, '0')
  for (const [suffix, size] of [['', 256], ['-small', 128]]) {
    const lay = async (pictures, across, name, quality) => {
      const composite = await Promise.all(pictures.map(async (picture, i) => ({ input: await picture.toBuffer(), left: (i % across) * size, top: Math.floor(i / across) * size })))
      const flat = await sharp({ create: { width: size * across, height: size * across, channels: 3, background: '#000' } }).composite(composite).png().toBuffer()
      await sharp(flat).webp({ quality, smartSubsample: true }).toFile(`${out}${name}${suffix}.webp`)
      console.log(name + suffix, Math.round(statSync(`${out}${name}${suffix}.webp`).size / 1024) + ' KB')
    }
    const small = (picture) => picture.resize(size, size, { fit: 'fill' }).png()
    await lay(Array.from({ length: 16 }, (_, i) => small(sharp(`${from}/room${two(i)}.png`).flatten({ background: '#000' }))), 4, 'rooms', 80)
    await lay(Array.from({ length: 64 }, (_, k) => {
      const file = `${from}/wall${two(k >> 2)}-${['street', 'sky', 'own', 'sky'][k % 4]}.png`
      return small(k % 4 === 3 ? sharp(file).extractChannel('alpha').negate().toColourspace('b-w') : sharp(file).flatten({ background: '#000' }).greyscale())
    }), 8, 'walls', 80)
  }
  process.exit()
}
const jobs = []
for (const [suffix, size] of [['', 2048], ['-small', 1024]]) {
  jobs.push(sharp(`${from}/front-light.png`).resize(size, size).webp({ quality: 84, smartSubsample: true }).toFile(`${to}front${suffix}.webp`))
  jobs.push(sharp(`${from}/room-light.png`).resize(size / 2, size / 2).webp({ quality: 80, smartSubsample: true }).toFile(`${to}room${suffix}.webp`))
  jobs.push(sharp(`${from}/front-relief.png`).resize(size, size, { kernel: 'linear' }).avif({ quality: 62, chromaSubsampling: '4:4:4' }).toFile(`${to}relief${suffix}.avif`))
}
for (const tile of ['asphalt', 'paving', 'wall']) jobs.push(sharp(`${from}/${tile}.png`).resize(512, 512).webp({ quality: 88, smartSubsample: true }).toFile(`${to}${tile}.webp`))
await Promise.all(jobs)
saveShapes(`${to}shop.bin`)
writeFileSync(new URL('../src/scene/kumo.json', import.meta.url), JSON.stringify(JSON.parse(readFileSync(`${from}/shop.json`)), null, 2) + '\n')
for (const f of ['front', 'front-small', 'room', 'room-small'].map((n) => n + '.webp').concat('relief.avif', 'relief-small.avif', 'asphalt.webp', 'paving.webp', 'shop.bin')) console.log(f, Math.round(statSync(to + f).size / 1024) + ' KB')
