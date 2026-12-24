import { HERO, seeded } from './cityPlan'
import { SHOPS, type ShopKind } from './textures'

/** Low shopfronts between the towers and the avenue, each with a lit window. */
export function shopfronts() {
  const random = seeded(5)
  return Array.from({ length: 56 }, (_, i) => {
    const side = i % 2 ? 1 : -1
    const z = 58 - Math.floor(i / 2) * 18
    return { side, z, h: 5 + random() * 3, kind: SHOPS[(i * 5 + Math.floor(i / 6)) % SHOPS.length] }
  }).filter(({ side, z }) => {
    const hero = z < HERO.front + 12 && z > HERO.back - 12
    const kumo = side === 1 && z < -48 && z > -74 // the ramen shop stands here
    return !hero && !kumo
  })
}

/** How high render/shops.py built each kind. */
const HIGH: Record<ShopKind, number> = { COFFEE: 6.6, BOOKS: 7.2, REPAIR: 6.3, LAUNDRY: 6, FLOWERS: 6.4, CLOSED: 5.8 }

/** Smaller sets of roof gear, turned along the street to fit between what is already up there. */
export const shopRoofs = () =>
  shopfronts().map(({ side, z, kind }, i) => ({ x: side * 15.5, y: HIGH[kind] - 0.02, z: z + side * 0.6, size: 0.58, flip: i % 3 === 0, kit: (i * 2 + Math.floor(i / 3)) % 3, yaw: (side * -Math.PI) / 2 }))
