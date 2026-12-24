import { describe, expect, it } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { stopIndex } from '@/film/stops'
import { cameraAt } from './cameraPath'
import { buildTowers, HERO, HERO_WALLS, SCREENS } from './cityPlan'
import { QUALITY } from './quality'

const LANDSCAPE = 1.6
const steps = Array.from({ length: 1201 }, (_, i) => i * 0.005)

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

describe('the tower at the end of the avenue', () => {
  const crossing = (z: number) => {
    const i = steps.findIndex((p) => cameraAt(p, LANDSCAPE).eye.z < z)
    return cameraAt(steps[i], LANDSCAPE).eye
  }
  it('is entered through its doorway and left through the open back', () => {
    const door = crossing(HERO.front)
    expect(Math.abs(door.x)).toBeLessThan(HERO.doorHalf - 2)
    expect(door.y).toBeLessThan(HERO.door - 2)
    expect(crossing(HERO.back).y).toBeLessThan(HERO.exit - 2)
  })
})

describe.each(['storefront', 'control-room', 'phone', 'watch'] as const)('the %s screen', (stop) => {
  const { position, yaw, width, height } = SCREENS[stop]

  it('is faced within 6 degrees at its stop', () => {
    const { eye, target } = cameraAt(stopIndex(stop), LANDSCAPE)
    const facing = new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
    expect(target.sub(eye).angleTo(facing) * (180 / Math.PI)).toBeLessThan(6)
  })

  it.each([1.6, 1.78, 2.1])('fits beside the copy and under the header at aspect %s', (aspect) => {
    const { eye, target, fov } = cameraAt(stopIndex(stop), aspect)
    const camera = new PerspectiveCamera(fov, aspect, 0.2, 700)
    camera.position.copy(eye)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    for (const [x, y] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
      const corner = new Vector3((x * width) / 2, (y * height) / 2, 0)
        .applyAxisAngle(new Vector3(0, 1, 0), yaw)
        .add(new Vector3(...position))
        .project(camera)
      expect((corner.x + 1) / 2).toBeGreaterThan(0.42)
      expect((corner.x + 1) / 2).toBeLessThan(0.985)
      expect((1 - corner.y) / 2).toBeGreaterThan(0.09)
      expect((1 - corner.y) / 2).toBeLessThan(0.97)
    }
  })
})

describe('buildTowers', () => {
  it('builds the same city on every visit', () => {
    expect(buildTowers(180)).toEqual(buildTowers(180))
    expect(buildTowers(180)).toHaveLength(180)
  })
})
