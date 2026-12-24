import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from 'three'
import { track } from './arrivals'
import { seeded } from './cityPlan'

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

const coming = new WeakMap<Texture, Promise<unknown>>()
function picture(url: string) {
  let texture!: Texture
  const arrival = track(new Promise((ok, fail) => { texture = new TextureLoader().load(url, ok, undefined, fail) }))
  arrival.catch(() => {})
  coming.set(texture, arrival)
  return texture
}
/** A shape without its pictures is a black box, so shapes wait for this. */
export const arrived = (...textures: Texture[]) => Promise.all(textures.map((texture) => coming.get(texture)))

/** Sets come and go as the camera moves; each texture is drawn once and kept. */
function once<A extends string | void, T>(make: (key: A) => T) {
  const made = new Map<A, T>()
  return (key: A) => {
    if (!made.has(key)) made.set(key, make(key))
    return made.get(key)!
  }
}

/** 16 by 32 windows. One tile covers TILE world units. */
export const TILE = { w: 32, h: 80 }
export const windowTexture = once(() => {
  const texture = paint(512, 1024, (ctx) => {
    const random = seeded(7)
    ctx.fillStyle = '#070a18'
    ctx.fillRect(0, 0, 512, 1024)
    for (let y = 0; y < 32; y++) {
      const floorLit = random()
      for (let x = 0; x < 16; x++) {
        const lit = random() < (floorLit > 0.8 ? 0.7 : 0.3)
        const tone = random()
        ctx.globalAlpha = lit ? 0.35 + random() * 0.65 : 1
        ctx.fillStyle = !lit ? '#0c1226' : tone > 0.93 ? '#ff5cab' : tone > 0.76 ? '#5fe9ff' : tone > 0.4 ? '#ffdcc0' : '#cfdcff'
        ctx.fillRect(x * 32 + 4, y * 32 + 6, 24, 19)
      }
    }
  })
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
})

/**
 * A soft white dot. Built from raw values because a canvas stores faint pixels
 * too coarsely, which shows up as coloured specks on some phones.
 */
export const glowTexture = once(() => {
  const size = 128
  const data = new Uint8Array(size * size * 4).fill(255)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.min(1, Math.hypot(x - 63.5, y - 63.5) / 64)
      data[(y * size + x) * 4 + 3] = Math.round(255 * (1 - distance) ** 3)
    }
  }
  const texture = new DataTexture(data, size, size)
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
})

/** A picture from public/city, 500 by 700. */
export const screenTexture = once((name: string) => {
  const texture = picture(`/city/${name}.webp`)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
})

/** Baked in Blender: light, relief and tiles for the ramen shop and its street. See render/. */
export const kumoTexture = once((file: string) => {
  const texture = picture(`/city/kumo/${file}`)
  texture.anisotropy = 4
  if (!file.startsWith('relief')) texture.colorSpace = SRGBColorSpace
  return texture
})
export const streetTexture = once((file: string) => {
  const texture = picture(`/city/street/${file}`)
  texture.anisotropy = 4
  texture.colorSpace = SRGBColorSpace
  return texture
})
/** Roof equipment and the data hall: `towers/roofs.webp`, `hall/hall.webp`. */
export const bakedTexture = once((file: string) => {
  const texture = picture(`/city/${file}`)
  texture.anisotropy = 4
  texture.colorSpace = SRGBColorSpace
  return texture
})
export const groundTexture = once((tile: 'asphalt' | 'paving' | 'wall') => {
  const texture = picture(`/city/kumo/${tile}.webp`)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
})

export const SHOPS = ['COFFEE', 'BOOKS', 'REPAIR', 'LAUNDRY', 'FLOWERS', 'CLOSED'] as const
export type ShopKind = (typeof SHOPS)[number]
const SHOP_LIGHT: Record<ShopKind, [light: string, deep: string, neon: string]> = {
  COFFEE: ['#ffd2a0', '#6b3a24', '#ff8fb8'],
  BOOKS: ['#ffe6c4', '#5b4030', '#5fe9ff'],
  REPAIR: ['#c6ecff', '#1d4a63', '#28e7ff'],
  LAUNDRY: ['#d8f4ff', '#2a6277', '#8aa0ff'],
  FLOWERS: ['#ffd9e8', '#5d2a48', '#ff5cab'],
  CLOSED: ['#1a2036', '#0d1122', '#6d7bff'],
}

/** One shopfront, 15 by 5 units: a lit room behind glass, a door, a sign and the clutter around them. */
export const shopfrontTexture = once((kind: ShopKind) =>
  paint(1536, 512, (ctx) => {
    const random = seeded(SHOPS.indexOf(kind) * 57 + 9)
    const [light, deep, neon] = SHOP_LIGHT[kind]
    const rect = (color: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
    }
    // Tiled wall, darker towards the pavement
    rect('#10142a', 0, 0, 1536, 512)
    for (let y = 0; y < 512; y += 32) for (let x = -(y % 64) / 2; x < 1536; x += 64) rect(`rgb(255 255 255 / ${random() * 0.035})`, x, y, 62, 30)
    const dirt = ctx.createLinearGradient(0, 330, 0, 512)
    dirt.addColorStop(0, 'rgb(0 0 0 / 0)')
    dirt.addColorStop(1, 'rgb(0 0 0 / 0.6)')
    ctx.fillStyle = dirt
    ctx.fillRect(0, 0, 1536, 512)

    const [left, top, wide, high] = [90, 150, 940, 310]
    if (kind === 'CLOSED') {
      for (let y = top; y < 490; y += 14) {
        rect('#262d48', left, y, 1300, 12)
        rect('#3a4364', left, y, 1300, 3)
      }
      rect('#0a0d1a', left + 640, 440, 70, 10)
      // Posters and a painted tag
      for (const x of [180, 300, 980]) rect(['#7d2458', '#1d6f86', '#3c3490'][Math.floor(random() * 3)], x, 230 + random() * 40, 90, 130)
      ctx.strokeStyle = 'rgb(255 92 171 / 0.55)'
      ctx.lineWidth = 11
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(480, 380)
      ctx.bezierCurveTo(560, 210, 610, 470, 690, 300)
      ctx.bezierCurveTo(740, 210, 780, 430, 880, 330)
      ctx.stroke()
    } else {
      const inside = (x: number, w: number) => {
        const glow = ctx.createLinearGradient(0, top, 0, top + high)
        glow.addColorStop(0, light)
        glow.addColorStop(0.35, deep)
        glow.addColorStop(1, '#120d16')
        ctx.fillStyle = glow
        ctx.fillRect(x, top, w, high)
      }
      inside(left, wide)
      inside(1110, 210)
      // Ceiling lamps
      for (let x = left + 70; x < left + wide; x += 150) {
        const lamp = ctx.createRadialGradient(x, top + 22, 2, x, top + 30, 110)
        lamp.addColorStop(0, '#fff')
        lamp.addColorStop(0.12, light)
        lamp.addColorStop(1, 'rgb(0 0 0 / 0)')
        ctx.globalAlpha = 0.75
        ctx.fillStyle = lamp
        ctx.fillRect(x - 110, top, 220, 140)
        ctx.globalAlpha = 1
      }
      // What it sells
      const row = (y: number, draw: (x: number) => number) => {
        for (let x = left + 20; x < left + wide - 40; ) x += draw(x)
        rect('#0f0a12', left, y, wide, 7)
      }
      const pick = (colors: string[]) => colors[Math.floor(random() * colors.length)]
      if (kind === 'LAUNDRY') {
        for (let x = left + 20; x < left + wide - 110; x += 118) {
          rect('#c9d6e4', x, top + 130, 108, 150)
          rect('#8fa3b8', x, top + 130, 108, 24)
          for (const [color, radius] of [['#55687c', 42], ['#0f2433', 34], ['#3f86a3', 20]] as const) {
            ctx.fillStyle = color
            ctx.beginPath()
            ctx.arc(x + 54, top + 214, radius, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      } else {
        for (const y of [top + 128, top + 206, top + 284]) {
          row(y, (x) => {
            if (kind === 'BOOKS') {
              const w = 8 + random() * 11
              const h = 40 + random() * 26
              rect(pick(['#8c3b2e', '#d9b48a', '#2d5b66', '#c97b4a', '#51406b', '#e8dcc6']), x, y - h, w, h)
              return w + (random() > 0.94 ? 40 : 2)
            }
            if (kind === 'FLOWERS') {
              rect('#7a4a33', x + 10, y - 20, 28, 20)
              for (let i = 0; i < 9; i++) {
                ctx.fillStyle = pick(['#ff5c8f', '#ffd0df', '#3f8f5b', '#2b6b45', '#fff0d0', '#c43a6b'])
                ctx.beginPath()
                ctx.arc(x + 24 + (random() - 0.5) * 44, y - 30 - random() * 28, 7 + random() * 5, 0, Math.PI * 2)
                ctx.fill()
              }
              return 58
            }
            if (kind === 'REPAIR') {
              const w = 34 + random() * 44
              const h = 26 + random() * 34
              rect('#101a26', x, y - h, w, h)
              rect(pick(['#5fe9ff', '#2f8fb0', '#a9c4d8', '#ff5cab']), x + 4, y - h + 4, w - 8, h - 12)
              return w + 12
            }
            const w = 14 + random() * 12
            const h = 22 + random() * 36
            rect(pick(['#f0dcc0', '#8a4a2c', '#3a1c16', '#c98a5a']), x, y - h, w, h)
            return w + 8
          })
        }
      }
      // People, dark against the light
      ctx.fillStyle = '#0c0910'
      for (let i = 0; i < 3; i++) {
        const x = left + 90 + random() * (wide - 180)
        ctx.beginPath()
        ctx.arc(x, top + 118, 23, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.roundRect(x - 40, top + 146, 80, 190, 26)
        ctx.fill()
      }
      // Glass: frames and slanting reflections
      ctx.fillStyle = 'rgb(200 225 255 / 0.07)'
      for (const x of [left + 120, left + 520, left + 640]) {
        ctx.beginPath()
        ctx.moveTo(x, top)
        ctx.lineTo(x + 90, top)
        ctx.lineTo(x - 70, top + high)
        ctx.lineTo(x - 160, top + high)
        ctx.fill()
      }
      for (const x of [left, left + 313, left + 626, left + wide - 10]) rect('#080a14', x, top, 10, high)
      rect('#080a14', left, top - 6, wide, 10)
      rect('#080a14', left, top + high, wide, 14)
      // Door
      for (const x of [1104, 1210, 1316]) rect('#080a14', x, top - 6, 10, 362)
      rect('#080a14', 1104, top + 200, 220, 156)
      rect(light, 1196, top + 190, 6, 60)
    }
    // Sign
    rect('#070915', 80, 28, 1010, 92)
    ctx.font = "700 66px Unbounded, 'Arial Black', sans-serif"
    ctx.textBaseline = 'middle'
    ctx.shadowColor = neon
    ctx.shadowBlur = kind === 'CLOSED' ? 0 : 30
    ctx.globalAlpha = kind === 'CLOSED' ? 0.25 : 1
    ctx.fillStyle = kind === 'CLOSED' ? neon : '#fff'
    ctx.fillText(kind, 120, 78)
    if (kind !== 'CLOSED') ctx.fillText(kind, 120, 78)
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
    // Pipes, a meter box and a cooling unit
    rect('#1c2338', 1370, 0, 16, 512)
    rect('#2c3654', 1370, 0, 4, 512)
    rect('#161c30', 1420, 60, 92, 74)
    for (let y = 70; y < 128; y += 9) rect('#2c3654', 1428, y, 76, 3)
    rect('#1a2138', 1430, 300, 60, 90)
  }),
)

/** A sign that sticks out over the pavement, read from top to bottom. */
export const bladeTexture = once((kind: ShopKind) =>
  paint(96, 448, (ctx) => {
    const neon = SHOP_LIGHT[kind][2]
    ctx.fillStyle = '#080a16'
    ctx.fillRect(0, 0, 96, 448)
    ctx.strokeStyle = neon
    ctx.lineWidth = 6
    ctx.strokeRect(7, 7, 82, 434)
    ctx.font = "700 44px Unbounded, 'Arial Black', sans-serif"
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = neon
    ctx.shadowBlur = 16
    ctx.fillStyle = '#fff'
    const step = 400 / kind.length
    ;[...kind].forEach((letter, i) => ctx.fillText(letter, 48, 28 + step * (i + 0.5)))
  }),
)

/** A tall sign on a building, read from top to bottom: a lit box with white letters. */
export const towerSignTexture = once((sign: string) =>
  paint(160, 160 * 6, (ctx) => {
    const [word, color, dark] = sign.split('|')
    const back = ctx.createLinearGradient(0, 0, 160, 0)
    back.addColorStop(0, dark)
    back.addColorStop(0.5, color)
    back.addColorStop(1, dark)
    ctx.fillStyle = back
    ctx.fillRect(0, 0, 160, 960)
    ctx.strokeStyle = 'rgb(255 255 255 / 0.55)'
    ctx.lineWidth = 5
    ctx.strokeRect(9, 9, 142, 942)
    ctx.font = "700 92px Unbounded, 'Arial Black', sans-serif"
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff'
    const step = 900 / word.length
    ;[...word].forEach((letter, i) => ctx.fillText(letter, 80, 36 + step * (i + 0.5), 120))
    // Panel joints, so it is a thing and not a rectangle
    ctx.fillStyle = 'rgb(0 0 0 / 0.35)'
    for (let y = 240; y < 960; y += 240) ctx.fillRect(0, y, 160, 3)
  }),
)

/** Where the road is rough (light) and where water lies (dark). Tiles. */
export const puddleTexture = once(() => {
  const size = 256
  const data = new Uint8Array(size * size * 4)
  const random = seeded(31)
  const waves = Array.from({ length: 14 }, () => [Math.floor(random() * 9) - 4, Math.floor(random() * 9) - 4, random() * 6.28, 0.4 + random()])
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0
      for (const [a, b, shift, power] of waves) v += Math.sin(((x * a + y * b) / size) * Math.PI * 2 + shift) * power
      const rough = Math.min(1, Math.max(0, v * 0.22 + 0.45)) * 200 + 20 + random() * 24
      data.set([rough, rough, rough, 255], (y * size + x) * 4)
    }
  }
  const texture = new DataTexture(data, size, size)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.repeat.set(3, 35)
  texture.needsUpdate = true
  return texture
})

export const SHOP_WALL = '#170f1c'

/** A white label on black, for additive light. */
export const labelTexture = once((text: string) =>
  paint(512, 96, (ctx) => {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, 512, 96)
    ctx.font = "600 58px Unbounded, 'Arial Black', sans-serif"
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff'
    ctx.fillText(text, 256, 50, 490)
  }),
)

/** The logo, as in public/logo.svg: 50 by 80, standing on its middle. */
function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, height: number) {
  ctx.save()
  ctx.translate(x - (height * 25) / 80, y - height / 2)
  ctx.scale(height / 80, height / 80)
  ctx.fillStyle = '#ffb347'
  ctx.fill(new Path2D('M30 10h5a5 5 0 0 1 5 5v22a5 5 0 0 1-5 5h-5z'))
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 10
  ctx.stroke(new Path2D('M25 0v80M25 75H15A10 10 0 0 1 5 65V43a10 10 0 0 1 10-10h10M25 5h10a10 10 0 0 1 10 10v22a10 10 0 0 1-10 10H25'))
  ctx.restore()
}

/** What a big screen shows until its demo opens on it: our logo, on the phone under the time. */
export const idleTexture = once((screen: 'board' | 'phone') => {
  const phone = screen === 'phone'
  const [width, height] = phone ? [512, 1040] : [1024, 576]
  return paint(width, height, (ctx) => {
    const light = ctx.createLinearGradient(0, 0, 0, height)
    light.addColorStop(0, phone ? '#141c44' : '#0b2f45')
    light.addColorStop(1, phone ? '#2b2468' : '#0a2136')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, width, height)
    drawLogo(ctx, width / 2, height * (phone ? 0.55 : 0.4), phone ? 270 : 250)
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `500 ${phone ? 104 : 64}px Unbounded, 'Arial Black', sans-serif`
    ctx.fillText(phone ? '19:42' : 'Puff Puff Dev', width / 2, height * (phone ? 0.16 : 0.78))
  })
})
