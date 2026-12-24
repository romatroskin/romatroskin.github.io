import { PANEL_SIZE, type PanelStop } from '@/film/quads'

/** Where everything stands. The avenue runs along -z, centred on x = 0. */
export interface Box {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
}

/** Small seeded generator (mulberry32), so every visitor sees the same city. */
export function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const SETBACK = 18 // nearest a tower stands to the middle of the avenue
const LOTS = 30
const LOT = 18
const ROW = 22
const FIRST_Z = 62

/** Fills the rows nearest the avenue first, so a smaller city keeps what the camera sees. */
export function buildTowers(count: number): Box[] {
  const random = seeded(1042)
  return Array.from({ length: count }, (_, i) => {
    const side = i % 2 ? 1 : -1
    const lot = Math.floor(i / 2) % LOTS
    const row = Math.floor(i / 2 / LOTS)
    const w = 12 + random() * 9
    const d = 11 + random() * 6
    const h = 20 + random() * 26 + row * 5 + (random() > 0.86 ? 34 : 0)
    return {
      x: side * (SETBACK + row * ROW + w / 2),
      y: h / 2,
      z: FIRST_Z - lot * LOT + (random() - 0.5) * 3,
      w,
      h,
      d,
    }
  })
}

export const CLOUD_BASE = 66

const wall = (x: number, y: number, z: number, w: number, h: number, d: number): Box => ({ x, y, z, w, h, d })

/** The hollow tower across the end of the avenue. The camera enters low and leaves by the back. */
export const HERO = { front: -150, back: -240, height: 104, half: 17, door: 17, doorHalf: 8.6, exit: 38 }
export const HERO_WALLS: Box[] = [
  wall(-HERO.half, HERO.height / 2, -195, 1, HERO.height, 90),
  wall(HERO.half, HERO.height / 2, -195, 1, HERO.height, 90),
  wall(0, (HERO.height + HERO.door) / 2, HERO.front, 33, HERO.height - HERO.door, 1),
  wall(-12.8, HERO.door / 2, HERO.front, 8.4, HERO.door, 1),
  wall(12.8, HERO.door / 2, HERO.front, 8.4, HERO.door, 1),
  wall(0, (HERO.height + HERO.exit) / 2, HERO.back, 33, HERO.height - HERO.exit, 1),
]

interface ScreenPlace {
  position: [number, number, number]
  yaw: number
  width: number
  height: number
}
const screen = (stop: PanelStop, pxPerUnit: number, position: ScreenPlace['position'], yaw = 0): ScreenPlace => ({
  position,
  yaw,
  width: PANEL_SIZE[stop].width / pxPerUnit,
  height: PANEL_SIZE[stop].height / pxPerUnit,
})

/** The surfaces that carry the usable demos. */
export const SCREENS: Record<PanelStop, ScreenPlace> = {
  storefront: screen('storefront', 115, [12.4, 3.3, -60], -Math.PI / 2),
  'control-room': screen('control-room', 122, [0.48, 24.8, -216]),
  phone: screen('phone', 142, [0.4, 2.55, -299.9]),
  watch: screen('watch', 55, [1.85, 29.6, -346]),
}
