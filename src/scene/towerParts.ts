import { HERO, seeded, type Box } from './cityPlan'

/** The four kinds of wall drawn by render/towers.py, and the size of one bay by one floor of each. */
export const BAYS = [[4, 3], [3, 3.4], [2.6, 3.1], [3.6, 3.3]] as const
export const HOMES = 0
export const OFFICES = 1
export const BRICK = 2
export const RIBBON = 3

export interface Part extends Box {
  tower: number
  style: number
  seed: number
  tint: string
}
/** `bars`: a railing you can see through. `glow`: shines by itself. */
export interface Trim extends Box {
  tint: string
  bars?: boolean
  glow?: boolean
}

const TINTS = [
  ['#b9ab98', '#a6b0b4', '#b48f78', '#cfc6b8'],
  ['#7f8fa8', '#8c949c', '#6d86a0', '#a39c96'],
  ['#a8604a', '#8f6a55', '#b98a68', '#7b5a55'],
  ['#a9a9ac', '#97a3a6', '#b5a89a', '#8d8f9c'],
]
/** Only the row on the avenue is near enough for balconies and roof gear. */
const AVENUE = 60

export const baysAcross = (length: number, style: number) => Math.max(1, Math.round(length / BAYS[style][0]))
export const floorsUp = (height: number, style: number) => Math.max(1, Math.round(height / BAYS[style][1]))

export function shapeCity(towers: Box[]) {
  const parts: Part[] = []
  const trims: Trim[] = []
  towers.forEach((lot, i) => {
    const random = seeded(i * 131 + 17)
    const pick = <T,>(from: readonly T[]) => from[Math.floor(random() * from.length)]
    const style = lot.h > 44 ? pick([OFFICES, OFFICES, RIBBON]) : lot.h < 28 ? pick([BRICK, BRICK, HOMES]) : pick([HOMES, HOMES, RIBBON, OFFICES, BRICK])
    const tint = pick(TINTS[style])
    const seed = Math.floor(random() * 500)
    const side = Math.sign(lot.x)
    let top = 0
    /** One block of floors, pulled in from the street and from the sides of the lot. */
    const stack = (h: number, inset: number, narrow = 0) => {
      const w = lot.w - inset - narrow
      const d = lot.d - inset * 2
      const part = { tower: i, x: lot.x + (side * (inset - narrow)) / 2, y: top + h / 2, z: lot.z, w, h, d, style, seed: seed + parts.length, tint }
      parts.push(part)
      top += h
      return part
    }
    const near = i < AVENUE
    const blocks: Part[] = []
    if (style === HOMES) {
      blocks.push(stack(lot.h * (random() > 0.5 ? 0.78 : 1), 0))
      if (top < lot.h) blocks.push(stack(lot.h - top, 1.8, random() * 3))
    } else if (style === OFFICES) {
      blocks.push(stack(Math.min(10.2, lot.h * 0.3), 0))
      const crown = lot.h > 36 ? lot.h * 0.2 : 0
      blocks.push(stack(lot.h - top - crown, 0.9))
      if (crown) blocks.push(stack(crown, 2.4, 1.5))
    } else if (style === BRICK) {
      blocks.push(stack(lot.h, 0))
    } else {
      const steps = lot.h > 34 ? [0.52, 0.3, 0.18] : [0.7, 0.3]
      steps.forEach((share, k) => blocks.push(stack(lot.h * share, k * 1.4, k * 0.8)))
    }
    if (!near) return

    const add = (x: number, y: number, z: number, w: number, h: number, d: number, tone: string, more?: Partial<Trim>) => trims.push({ x, y, z, w, h, d, tint: tone, ...more })
    const last = blocks.length - 1
    blocks.forEach((b, k) => {
      const low = b.y - b.h / 2
      const high = b.y + b.h / 2
      const street = b.x - (side * b.w) / 2 // the wall on the avenue
      const front = b.z + b.d / 2 // the wall the ride comes towards
      const floors = floorsUp(b.h, style)
      const floor = b.h / floors
      // A low wall around each roof
      add(street + side * 0.12, high + 0.4, b.z, 0.24, 0.8, b.d, tint)
      add(b.x, high + 0.4, front - 0.12, b.w, 0.8, 0.24, tint)
      add(b.x, high + 0.4, b.z - b.d / 2 + 0.12, b.w, 0.8, 0.24, tint)
      add(b.x + (side * b.w) / 2 - side * 0.12, high + 0.4, b.z, 0.24, 0.8, b.d, tint)
      if (style === HOMES) {
        const bars = seed % 5 !== 0
        for (let f = 1; f < floors; f++) {
          const y = low + f * floor
          add(street - side * 0.6, y + 0.02, b.z, 1.3, 0.16, b.d, tint)
          add(street - side * 1.22, y + 0.6, b.z, 0.07, 1.05, b.d, bars ? '#4a5160' : tint, { bars })
          if (bars) add(street - side * 1.22, y + 1.14, b.z, 0.09, 0.06, b.d, '#8a93a4')
          if (k === last || f > 2) add(b.x, y + 0.02, front + 0.35, b.w, 0.14, 0.8, tint)
          add(b.x, y + 0.58, front + 0.72, b.w, 1, 0.07, bars ? '#4a5160' : tint, { bars })
        }
        const bays = baysAcross(b.d, style)
        for (let c = 0; c <= bays; c++) add(street - side * 0.3, low + floor + (b.h - floor) / 2, b.z - b.d / 2 + (c * b.d) / bays, 0.6, b.h - floor, 0.1, tint)
      }
      if (style === OFFICES) {
        const deep = baysAcross(b.d, style)
        const wide = baysAcross(b.w, style)
        for (let c = 0; c <= deep; c++) add(street - side * 0.2, b.y, b.z - b.d / 2 + (c * b.d) / deep, 0.44, b.h, 0.1, '#7d8794')
        for (let c = 0; c <= wide; c++) add(b.x - b.w / 2 + (c * b.w) / wide, b.y, front + 0.2, 0.1, b.h, 0.44, '#7d8794')
        add(b.x, high, b.z, b.w + 0.9, 0.3, b.d + 0.9, '#6d7683')
      }
      if (style === BRICK) {
        add(b.x, high - 0.1, b.z, b.w + 1.1, 0.35, b.d + 1.1, tint)
        add(b.x, high - 0.55, b.z, b.w + 0.6, 0.5, b.d + 0.6, tint)
        add(b.x, low + floor * 2, b.z, b.w + 0.5, 0.28, b.d + 0.5, tint)
        // Fire escape: landings, rails and the ladder between them
        if (seed % 3) {
          const at = b.z + (random() - 0.5) * b.d * 0.4
          for (let f = 3; f < floors; f++) {
            const y = low + f * floor
            add(street - side * 0.6, y, at, 1.2, 0.08, 4.4, '#30343f')
            add(street - side * 1.18, y + 0.5, at, 0.05, 1, 4.4, '#454b58', { bars: true })
            for (const end of [-2.2, 2.2]) add(street - side * 0.6, y + 0.5, at + end, 1.2, 1, 0.05, '#454b58', { bars: true })
            if (f > 3) add(street - side * 0.75, y - floor / 2, at + (f % 2 ? 1.5 : -1.5), 0.06, floor, 0.5, '#454b58', { bars: true })
          }
        }
      }
      if (style === RIBBON) for (let f = 1; f <= floors; f++) add(b.x, low + f * floor - 0.3, b.z, b.w + 0.9, 0.16, b.d + 0.9, tint)
    })
    // Tall ones carry a mast with a red light
    if (lot.h > 40) {
      const b = blocks[last]
      const tall = 5 + random() * 6
      add(b.x, top + tall / 2, b.z, 0.16, tall, 0.16, '#596070')
      add(b.x, top + tall * 0.6, b.z, 1.3, 0.08, 0.08, '#596070')
      add(b.x, top + tall + 0.1, b.z, 0.3, 0.3, 0.3, '#ff2a20', { glow: true })
    }
  })
  return { parts, trims }
}

const WORDS = ['HOTEL|#d8246a|#5c0d3a', 'BOWLING|#1a9fc0|#0a3d5c', 'KARAOKE|#c23bd0|#43105c', 'DENTIST|#2f9e8a|#0d4540', 'PARKING|#2f62d8|#101f5c', 'BILLIARDS|#d0452c|#560f10', 'CINEMA|#e06a2a|#5c1f0d', 'SAUNA|#c8324a|#4f0d20']

/** Tall signs that stick out from the walls on the avenue. `screens`: no sign in front of a big screen. */
export function signs(parts: Part[], screens: { x: number; z: number }[]) {
  const random = seeded(311)
  const walls = parts.filter((p) => p.tower < AVENUE && p.y - p.h / 2 < 1 && p.h > 14)
  return walls.flatMap((p) => {
    const side = Math.sign(p.x)
    const h = Math.min(p.h - 11, 9 + random() * 6)
    const z = p.z + p.d / 2 - 1.2
    const chosen = random() < 0.55
    const inHall = z < HERO.front + 2 && z > HERO.back - 2
    if (!chosen || inHall || h < 6 || screens.some((s) => Math.sign(s.x) === side && Math.abs(s.z - z) < 13)) return []
    return [{ x: p.x - side * (p.w / 2 + 1.35), y: Math.min(9.5 + h / 2 + random() * 6, p.h - h / 2), z, h, w: h / 6 }]
  }).map((sign, i) => ({ ...sign, word: WORDS[i % WORDS.length] }))
}

/** Where a piece of roof gear stands: the top of each avenue tower, turned a little differently each time. */
export function roofs(parts: Part[]) {
  const tops = new Map<number, Part>()
  for (const part of parts) if (part.tower < AVENUE) tops.set(part.tower, part)
  return [...tops.values()].map((p) => ({ x: p.x, y: p.y + p.h / 2, z: p.z, size: Math.min((p.w - 0.8) / 8.6, (p.d - 0.8) / 7, 1.35), flip: p.seed % 2 === 0, kit: p.seed % 3 }))
}
