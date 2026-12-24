import { describe, expect, it } from 'vitest'
import { FRAMES, frameAt, nearest } from './watchFrames'

describe('frameAt', () => {
  it('starts closed, ends apart and never runs past either end', () => {
    expect(frameAt(-1)).toBe(0)
    expect(frameAt(0)).toBe(0)
    expect(frameAt(1)).toBe(FRAMES - 1)
    expect(frameAt(9)).toBe(FRAMES - 1)
  })
  it('opens steadily in between', () => {
    expect(frameAt(0.2)).toBeLessThan(frameAt(0.4))
  })
})

describe('nearest', () => {
  it('uses the closest picture that has arrived', () => {
    const pictures = [undefined, 'one', undefined, undefined, undefined, 'five']
    expect(nearest(pictures, 0)).toBe('one')
    expect(nearest(pictures, 4)).toBe('five')
    expect(nearest([undefined], 0)).toBeUndefined()
  })
})
