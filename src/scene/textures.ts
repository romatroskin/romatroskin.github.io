import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'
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

/** Sets come and go as the camera moves; each texture is drawn once and kept. */
function once<A extends string | void, T>(make: (key: A) => T) {
  const made = new Map<A, T>()
  return (key: A) => {
    if (!made.has(key)) made.set(key, make(key))
    return made.get(key)!
  }
}

/** 16 by 32 windows. One tile covers TILE world units. */
export const TILE = { w: 24, h: 48 }
export const windowTexture = once(() => {
  const texture = paint(512, 1024, (ctx) => {
    const random = seeded(7)
    ctx.fillStyle = '#070a18'
    ctx.fillRect(0, 0, 512, 1024)
    for (let y = 0; y < 32; y++) {
      const floorLit = random()
      for (let x = 0; x < 16; x++) {
        const lit = random() < (floorLit > 0.8 ? 0.75 : 0.24)
        const tone = random()
        ctx.globalAlpha = lit ? 0.35 + random() * 0.65 : 1
        ctx.fillStyle = !lit ? '#0c1226' : tone > 0.88 ? '#ff5cab' : tone > 0.62 ? '#5fe9ff' : '#cfdcff'
        ctx.fillRect(x * 32 + 7, y * 32 + 8, 18, 15)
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

export type ScreenKind = 'shop' | 'dashboard' | 'app'

/** Glowing product screens on the towers. Shapes only, so nothing reads as a real client. */
export const screenTexture = once((kind: ScreenKind) => {
  return paint(320, 448, (ctx) => {
    const box = (color: string, x: number, y: number, w: number, h: number, r = 8) => {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, r)
      ctx.fill()
    }
    if (kind === 'dashboard') {
      box('#06243a', 0, 0, 320, 448, 0)
      box('#28e7ff', 24, 24, 120, 16)
      ;[24, 122, 220].forEach((x) => box('#0f4763', x, 60, 76, 60))
      ;[60, 110, 90, 150, 130, 180, 160].forEach((h, i) => box(i === 5 ? '#ff3d9a' : '#28e7ff', 28 + i * 39, 330 - h, 26, h, 3))
      ;[352, 384, 416].forEach((y) => box('#0f4763', 24, y, 272, 18))
    } else if (kind === 'shop') {
      box('#35103a', 0, 0, 320, 448, 0)
      box('#ff3d9a', 24, 24, 272, 130)
      box('#ffd9ec', 44, 92, 130, 16)
      box('#ffd9ec', 44, 118, 80, 12)
      ;[[24, 174], [168, 174], [24, 306], [168, 306]].forEach(([x, y]) => {
        box('#6b2b6d', x, y, 128, 116)
        box('#ff9fd0', x + 12, y + 88, 70, 12)
      })
    } else {
      box('#101844', 0, 0, 320, 448, 0)
      box('#6d7bff', 24, 24, 90, 90, 45)
      box('#dfe4ff', 134, 44, 150, 16)
      box('#8d99ea', 134, 74, 100, 12)
      ;[140, 216, 292].forEach((y, i) => box(i === 1 ? '#28e7ff' : '#26327a', 24, y, 272, 60, 14))
      box('#ff3d9a', 24, 376, 272, 48, 24)
    }
  })
})

/** The shop's screen as seen from a distance, before the real demo takes over. */
export const shopScreenTexture = once(() => {
  return paint(720, 460, (ctx) => {
    ctx.fillStyle = '#fff4e0'
    ctx.fillRect(0, 0, 720, 460)
    ctx.fillStyle = '#a81f18'
    ctx.fillRect(22, 26, 200, 24)
    ctx.fillRect(520, 386, 178, 50)
    ;[['#efd8a8', 22], ['#cf5a22', 252], ['#74441f', 482]].forEach(([broth, x]) => {
      ctx.fillStyle = '#fffaf0'
      ctx.fillRect(Number(x), 70, 216, 294)
      for (const [color, radius] of [['#b3261e', 74], ['#6d120d', 60], [String(broth), 56]] as const) {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(Number(x) + 108, 164, radius, 0, Math.PI * 2)
        ctx.fill()
      }
    })
  })
})

export const SHOP_WALL = '#170f1c'

/** One window of the shop: curtain, lamps, shelf and guests at the counter. Each number is another window. */
export const shopWindowTexture = once((which: string) =>
  paint(420, 640, (ctx) => {
    const random = seeded(Number(which) * 31 + 5)
    const light = ctx.createRadialGradient(210, 250, 20, 210, 300, 420)
    light.addColorStop(0, '#f0a04e')
    light.addColorStop(0.5, '#b8552a')
    light.addColorStop(1, '#4a1a16')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, 420, 640)
    // Bottles on a shelf
    ctx.fillStyle = '#5a2418'
    ctx.fillRect(0, 306, 420, 10)
    for (let x = 14; x < 400; x += 26 + random() * 16) {
      const height = 34 + random() * 40
      ctx.fillStyle = random() > 0.5 ? '#6d2c1a' : '#7f3b1c'
      ctx.fillRect(x, 306 - height, 17, height)
      ctx.fillRect(x + 5, 294 - height, 7, 14)
    }
    // Lamps
    for (const x of [105, 315]) {
      ctx.fillStyle = '#2a0f10'
      ctx.fillRect(x - 2, 0, 4, 190)
      ctx.beginPath()
      ctx.moveTo(x - 18, 186)
      ctx.lineTo(x + 18, 186)
      ctx.lineTo(x + 44, 220)
      ctx.lineTo(x - 44, 220)
      ctx.fill()
      ctx.fillStyle = '#ffe2a8'
      ctx.fillRect(x - 36, 220, 72, 9)
    }
    // Guests, seen from behind
    ctx.fillStyle = '#1b0b10'
    for (let x = 60 + random() * 50; x < 400; x += 120 + random() * 60) {
      const top = 382 + random() * 26
      ctx.beginPath()
      ctx.arc(x, top, 34, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.roundRect(x - 62, top + 38, 124, 200, 46)
      ctx.fill()
    }
    ctx.fillRect(0, 560, 420, 80)
    // Curtain
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#8f1a14'
      ctx.fillRect(i * 105 + 3, 0, 99, 118 + (i % 2) * 8)
      ctx.fillStyle = '#e9c9a4'
      ctx.beginPath()
      ctx.arc(i * 105 + 52, 62, 24, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#8f1a14'
      ctx.beginPath()
      ctx.arc(i * 105 + 52, 62, 14, 0, Math.PI * 2)
      ctx.fill()
    }
    // Frame
    ctx.fillStyle = '#1c0c12'
    ctx.fillRect(0, 0, 420, 8)
    for (const x of [0, 204, 408]) ctx.fillRect(x, 0, 12, 640)
  }),
)

/** Ribbed paper, lit from inside. Wraps around a lantern. */
export const lanternTexture = once(() =>
  paint(512, 256, (ctx) => {
    const light = ctx.createLinearGradient(0, 0, 0, 256)
    light.addColorStop(0, '#8c1510')
    light.addColorStop(0.5, '#ff5a33')
    light.addColorStop(1, '#8c1510')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = 'rgb(90 8 6 / 0.55)'
    for (let y = 18; y < 250; y += 18) ctx.fillRect(0, y, 512, 4)
  }),
)
export const signTexture = once(() => {
  return paint(1024, 192, (ctx) => {
    ctx.fillStyle = SHOP_WALL
    ctx.fillRect(0, 0, 1024, 192)
    ctx.font = "700 112px Unbounded, 'Arial Black', sans-serif"
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = '#ff2e4d'
    ctx.shadowBlur = 34
    ctx.fillStyle = '#ffd9d2'
    ctx.fillText('KUMO RAMEN', 512, 98, 960)
    ctx.fillText('KUMO RAMEN', 512, 98, 960)
  })
})

export const rackTexture = once(() => {
  const texture = paint(256, 512, (ctx) => {
    const random = seeded(21)
    ctx.fillStyle = '#080c1c'
    ctx.fillRect(0, 0, 256, 512)
    for (let y = 0; y < 16; y++) {
      ctx.fillStyle = '#121a36'
      ctx.fillRect(10, y * 32 + 4, 236, 24)
      for (let x = 0; x < 11; x++) {
        const tone = random()
        if (tone < 0.35) continue
        ctx.fillStyle = tone > 0.92 ? '#ff3d9a' : tone > 0.6 ? '#28e7ff' : '#2b6f9c'
        ctx.fillRect(22 + x * 19, y * 32 + 13, 9, 6)
      }
    }
  })
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
})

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
