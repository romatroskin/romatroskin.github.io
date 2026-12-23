import { afterEach, expect, it } from 'vitest'
import { isMeasuring } from './measuring'

afterEach(() => history.replaceState(null, '', '/'))
it.each([['/?fps', true], ['/?a=1&fps=1', true], ['/', false], ['/?ref=fpsgames', false]])('%s shows the meter: %s', (url, shown) => {
  history.replaceState(null, '', url)
  expect(isMeasuring()).toBe(shown)
})
