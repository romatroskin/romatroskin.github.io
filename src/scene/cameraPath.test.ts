import { describe, expect, it } from 'vitest'
import { PerspectiveCamera } from 'three'
import { cameraAt } from './cameraPath'
import { buildTowers, HERO_WALLS } from './cityPlan'
import { QUALITY } from './quality'

const LANDSCAPE = 1.6
const steps = Array.from({ length: 1001 }, (_, i) => i * 0.005)

describe('cameraAt', () => {
  it('moves without sudden jumps', () => {
    const eyes = steps.map((p) => cameraAt(p, LANDSCAPE).eye)
    const moves = eyes.slice(1).map((eye, i) => eye.distanceTo(eyes[i]))
    const length = moves.reduce((a, b) => a + b, 0)
    expect(Math.max(...moves) / length).toBeLessThan(0.015)
  })

  it('never turns sharply', () => {
    const looks = steps.map((p) => {
      const { eye, target } = cameraAt(p, LANDSCAPE)
      return target.clone().sub(eye).normalize()
    })
    const turns = looks.slice(1).map((look, i) => look.angleTo(looks[i]))
    expect(Math.max(...turns) * (180 / Math.PI)).toBeLessThan(3)
  })

  it('stays above the street and outside every tower', () => {
    const boxes = [...buildTowers(QUALITY.full.towers), ...HERO_WALLS]
    for (const p of steps) {
      const { eye } = cameraAt(p, LANDSCAPE)
      expect(eye.y).toBeGreaterThan(1)
      const hit = boxes.find(
        (b) => Math.abs(eye.x - b.x) < b.w / 2 && Math.abs(eye.y - b.y) < b.h / 2 && Math.abs(eye.z - b.z) < b.d / 2,
      )
      expect(hit, `inside a tower at ${p}`).toBeUndefined()
    }
  })

  it('keeps the horizon level', () => {
    const camera = new PerspectiveCamera()
    for (const p of steps) {
      const { eye, target } = cameraAt(p, LANDSCAPE)
      camera.position.copy(eye)
      camera.lookAt(target)
      camera.updateMatrix()
      expect(camera.matrix.elements[1]).toBeCloseTo(0, 6) // the camera's right axis has no rise
    }
  })

  it('widens the lens for portrait screens', () => {
    expect(cameraAt(0, 0.46).fov).toBeGreaterThan(cameraAt(0, LANDSCAPE).fov)
  })
})

describe('buildTowers', () => {
  it('builds the same city on every visit', () => {
    expect(buildTowers(180)).toEqual(buildTowers(180))
    expect(buildTowers(180)).toHaveLength(180)
  })
})
