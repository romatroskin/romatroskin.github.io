import { statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import plan from './kumo.json'

describe('the baked ramen shop', () => {
  it('has a shape file that matches its description', () => {
    // 8 bytes a position, 4 a picture place, 2 an index, each part padded to 4
    const bytes = Object.values(plan.parts).reduce((sum, { verts, index }) => sum + Math.ceil((verts * 12 + index * 2) / 4) * 4, 0)
    expect(statSync('public/city/kumo/shop.bin').size).toBe(bytes)
  })
  it('fits 16-bit indices', () => {
    for (const { verts } of Object.values(plan.parts)) expect(verts).toBeLessThan(65536)
  })
})
