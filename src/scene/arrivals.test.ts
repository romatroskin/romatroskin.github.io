import { describe, expect, it } from 'vitest'
import { Curtain, expected, track } from './arrivals'

describe('what the first view still waits for', () => {
  it('counts a download until it arrives or fails', async () => {
    let arrive = () => {}
    const good = track(new Promise<void>((ok) => { arrive = ok }))
    const bad = track(Promise.reject(new Error('lost')))
    expect(expected()).toBe(2)
    await bad.catch(() => {})
    expect(expected()).toBe(1)
    arrive()
    await good
    expect(expected()).toBe(0)
  })

  it('opens two frames after the last one arrived, so it is on screen', () => {
    const curtain = new Curtain()
    expect(curtain.frame(0, 3)).toBe(false)
    expect(curtain.frame(500, 0)).toBe(false)
    expect(curtain.frame(516, 1)).toBe(false) // something else was asked for
    expect(curtain.frame(900, 0)).toBe(false)
    expect(curtain.frame(916, 0)).toBe(false)
    expect(curtain.frame(932, 0)).toBe(true)
    expect(curtain.frame(948, 0)).toBe(false) // only once
  })

  it('does not wait forever on a slow connection', () => {
    const curtain = new Curtain()
    expect(curtain.frame(1000, 5)).toBe(false)
    expect(curtain.frame(8900, 5)).toBe(false)
    expect(curtain.frame(9000, 5)).toBe(true)
  })
})
