import { describe, expect, it } from 'vitest'
import { FrameWatch, nextQuality, qualityAt } from './quality'

describe('nextQuality', () => {
  it('steps down one level when the full version runs under 45 fps', () => {
    expect(nextQuality(0, 44, 'full')).toBe(1)
    expect(nextQuality(0, 45, 'full')).toBe(0)
  })
  it('lets phones that are capped at 30 fps keep their quality', () => {
    expect(nextQuality(0, 29.6, 'lite')).toBe(0)
    expect(nextQuality(0, 27, 'lite')).toBe(1)
  })
  it('never steps back up and never passes 3', () => {
    expect(nextQuality(2, 120, 'full')).toBe(2)
    expect(nextQuality(3, 5, 'full')).toBe(3)
  })
})

describe('qualityAt', () => {
  it('drops effects first, then sharpness, then rain and far towers', () => {
    const [best, one, two, three] = [0, 1, 2, 3].map((level) => qualityAt('full', level))
    expect(best).toMatchObject({ bloom: true, reflections: true, dpr: 1.75, rain: 2500, towers: 600 })
    expect(one).toMatchObject({ bloom: false, reflections: false, dpr: 1.75 })
    expect(two).toMatchObject({ dpr: 1, rain: 2500, towers: 600 })
    expect(three).toMatchObject({ dpr: 1, rain: 1250, towers: 180 })
  })
})

describe('FrameWatch', () => {
  const run = (watch: FrameWatch, from: number, to: number, step: number) => {
    const readings: number[] = []
    for (let now = from; now <= to; now += step) {
      const fps = watch.frame(now)
      if (fps !== null) readings.push(fps)
    }
    return readings
  }
  it('ignores the first 3 seconds, then averages 2-second windows', () => {
    const watch = new FrameWatch()
    expect(run(watch, 0, 2900, 100)).toEqual([])
    const readings = run(watch, 3000, 9100, 20)
    expect(readings.length).toBe(3)
    readings.forEach((fps) => expect(fps).toBeCloseTo(50, 0))
  })
  it('does not count time spent hidden', () => {
    const watch = new FrameWatch()
    run(watch, 0, 4000, 20)
    const readings = run(watch, 60_000, 63_100, 20)
    readings.forEach((fps) => expect(fps).toBeCloseTo(50, 0))
    expect(readings.length).toBe(1)
  })
})
