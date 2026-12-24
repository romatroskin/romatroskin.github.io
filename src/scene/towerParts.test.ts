import { describe, expect, it } from 'vitest'
import { buildTowers, HERO, SETBACK, type Box } from './cityPlan'
import { QUALITY } from './quality'
import { roofs, shapeCity, signs } from './towerParts'

const towers = buildTowers(QUALITY.full.towers)
const { parts, trims } = shapeCity(towers)
const reach = (b: Box) => ({ left: b.x - b.w / 2, right: b.x + b.w / 2, low: b.y - b.h / 2, high: b.y + b.h / 2, back: b.z - b.d / 2, front: b.z + b.d / 2 })

describe('shapeCity', () => {
  it('builds the same shapes on every visit', () => {
    expect(shapeCity(towers)).toEqual({ parts, trims })
  })

  it('keeps every storey inside the lot it was planned on', () => {
    for (const part of parts) {
      const [p, lot] = [reach(part), reach(towers[part.tower])]
      expect(p.left).toBeGreaterThanOrEqual(lot.left - 1e-6)
      expect(p.right).toBeLessThanOrEqual(lot.right + 1e-6)
      expect(p.back).toBeGreaterThanOrEqual(lot.back - 1e-6)
      expect(p.front).toBeLessThanOrEqual(lot.front + 1e-6)
      expect(p.high).toBeLessThanOrEqual(lot.high + 1e-6)
    }
  })

  it('leaves no gap between the storeys of a tower', () => {
    towers.forEach((_, i) => {
      let top = 0
      for (const part of parts.filter((p) => p.tower === i)) {
        expect(reach(part).low).toBeCloseTo(top, 5)
        top = reach(part).high
      }
      expect(top).toBeGreaterThan(10)
    })
  })

  it('uses every kind of building along the avenue', () => {
    expect(new Set(parts.filter((p) => p.tower < 60).map((p) => p.style)).size).toBe(4)
  })

  it('keeps roof gear inside the roof', () => {
    for (const { x, y, z, size } of roofs(parts)) {
      expect(size).toBeGreaterThan(0.5)
      const under = parts.find((p) => p.x === x && p.z === z && Math.abs(reach(p).high - y) < 1e-6)!
      expect(8.6 * size).toBeLessThan(under.w)
      expect(7 * size).toBeLessThan(under.d)
    }
  })

  it('hangs signs clear of the big screens and the road', () => {
    const hung = signs(parts, [{ x: 13.4, z: 14 }])
    expect(hung.length).toBeGreaterThan(6)
    for (const s of hung) {
      expect(Math.abs(s.x) - s.w / 2).toBeGreaterThan(SETBACK - 3.2)
      expect(s.y - s.h / 2).toBeGreaterThan(8)
      expect(s.z > HERO.front + 1 || s.z < HERO.back - 1, 'a sign inside the big tower').toBe(true)
      if (s.x > 0) expect(Math.abs(s.z - 14)).toBeGreaterThanOrEqual(13)
    }
  })

  it('never lets a balcony or a sign hang over the road', () => {
    for (const trim of trims) expect(Math.min(Math.abs(reach(trim).left), Math.abs(reach(trim).right))).toBeGreaterThan(SETBACK - 2.6)
  })
})
