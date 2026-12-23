import { describe, it, expect } from 'vitest'
import { filmPosition, homography, progressFromScroll, type Pt, type Quad } from './filmMath'

/** Applies a CSS matrix3d string to a 2D point, including the perspective divide. */
function apply(matrix: string, [x, y]: Pt): Pt {
  const m = matrix.replace('matrix3d(', '').replace(')', '').split(',').map(Number)
  const w = m[3] * x + m[7] * y + m[15]
  return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w]
}

function expectMaps(w: number, h: number, quad: Quad) {
  const matrix = homography(w, h, quad)
  const corners: Pt[] = [[0, 0], [w, 0], [w, h], [0, h]]
  corners.forEach((corner, i) => {
    const [x, y] = apply(matrix, corner)
    expect(x).toBeCloseTo(quad[i][0], 6)
    expect(y).toBeCloseTo(quad[i][1], 6)
  })
}

describe('progressFromScroll', () => {
  const anchors = [0, 1000, 2500, 3000, 4000, 5000]
  it('maps anchors to whole stops', () => {
    expect(progressFromScroll(2500, anchors)).toBe(2)
    expect(progressFromScroll(1750, anchors)).toBe(1.5)
  })
  it('clamps outside the page', () => {
    expect(progressFromScroll(-50, anchors)).toBe(0)
    expect(progressFromScroll(9999, anchors)).toBe(5)
  })
})

describe('filmPosition', () => {
  it('rests at stops', () => {
    expect(filmPosition(2)).toBe(2)
    expect(filmPosition(2.2) - 2).toBeLessThan(0.03)
    expect(3 - filmPosition(2.8)).toBeLessThan(0.03)
  })
  it('never goes backwards or jumps', () => {
    let previous = 0
    for (let u = 0; u <= 5; u += 0.01) {
      const value = filmPosition(u)
      expect(value).toBeGreaterThanOrEqual(previous)
      expect(value - previous).toBeLessThan(0.05)
      previous = value
    }
  })
})

describe('homography', () => {
  it('leaves a matching rectangle alone', () => {
    expectMaps(200, 100, [[0, 0], [200, 0], [200, 100], [0, 100]])
  })
  it('maps panel corners onto a perspective quad', () => {
    expectMaps(200, 100, [[10, 20], [210, 0], [220, 130], [0, 110]])
  })
})
