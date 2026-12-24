import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import hall from './hall.json'
import kumo from './kumo.json'
import neighbors from './neighbors.json'
import roofs from './roofs.json'
import { unpack, type ShapePlan } from './shape'

describe.each([
  ['ramen shop', kumo, 'public/city/kumo/shop.bin'],
  ['other shops and car', neighbors, 'public/city/street/shops.bin'],
  ['roof equipment', roofs, 'public/city/towers/roofs.bin'],
  ['data hall', hall, 'public/city/hall/hall.bin'],
])('the baked %s', (_, plan, file) => {
  it('unpacks into whole shapes inside their box', () => {
    const shapes = unpack(new Uint8Array(gunzipSync(readFileSync(file))), plan as ShapePlan<string>)
    for (const [part, { verts, index }] of Object.entries(plan.parts)) {
      const { attributes, index: corners } = shapes[part]
      expect(attributes.position.count).toBe(verts)
      expect(corners!.count).toBe(index)
      expect((corners!.array as Uint16Array).reduce((a, b) => Math.max(a, b))).toBe(verts - 1)
      expect((attributes.uv.array as Float32Array).reduce((a, b) => Math.max(a, b))).toBeLessThanOrEqual(1)
    }
  })
  it('fits 16-bit indices', () => {
    for (const { verts } of Object.values(plan.parts)) expect(verts).toBeLessThan(65536)
  })
})
