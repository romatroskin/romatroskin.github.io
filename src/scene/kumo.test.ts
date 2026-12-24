import { statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import kumo from './kumo.json'
import neighbors from './neighbors.json'
import roofs from './roofs.json'

describe.each([
  ['ramen shop', kumo, 'public/city/kumo/shop.bin'],
  ['other shops and car', neighbors, 'public/city/street/shops.bin'],
  ['roof equipment', roofs, 'public/city/towers/roofs.bin'],
])('the baked %s', (_, plan, file) => {
  it('has a shape file that matches its description', () => {
    // 8 bytes a position, 4 a picture place, 2 an index, each part padded to 4
    const bytes = Object.values(plan.parts).reduce((sum, { verts, index }) => sum + Math.ceil((verts * 12 + index * 2) / 4) * 4, 0)
    expect(statSync(file).size).toBe(bytes)
  })
  it('fits 16-bit indices', () => {
    for (const { verts } of Object.values(plan.parts)) expect(verts).toBeLessThan(65536)
  })
})
