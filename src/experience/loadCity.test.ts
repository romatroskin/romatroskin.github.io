import { afterEach, expect, it, vi } from 'vitest'
import { loadCity } from './loadCity'

vi.mock('@/scene/CityCanvas', () => ({ default: () => null }))
afterEach(() => {
  vi.useRealTimers()
  Reflect.deleteProperty(document, 'fonts')
})
const fonts = (load: () => Promise<unknown>) => Object.defineProperty(document, 'fonts', { value: { load }, configurable: true })

it('waits for the sign lettering, which is drawn only once', async () => {
  let arrive = () => {}
  fonts(() => new Promise<void>((done) => { arrive = done }))
  let ready = false
  const loading = loadCity().then(() => { ready = true })
  await new Promise((done) => setTimeout(done, 50))
  expect(ready).toBe(false)
  arrive()
  await loading
  expect(ready).toBe(true)
})

it('goes ahead without the lettering if it fails or is too slow', async () => {
  fonts(() => Promise.reject(new Error('offline')))
  expect(await loadCity()).toHaveProperty('default')
  vi.useFakeTimers()
  fonts(() => new Promise(() => {}))
  const loading = loadCity()
  await vi.advanceTimersByTimeAsync(3000)
  expect(await loading).toHaveProperty('default')
})
