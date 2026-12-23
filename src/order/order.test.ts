import { describe, it, expect } from 'vitest'
import { DEFAULT_ORDER, markReady, orderTotal, placeOrder } from './order'

describe('order story', () => {
  it('starts with a usable default order', () => {
    expect(DEFAULT_ORDER).toEqual({ number: 1042, items: ['tonkotsu'], status: 'cooking', isDefault: true })
  })
  it('replaces the order and resets status', () => {
    const order = placeOrder(markReady(DEFAULT_ORDER), ['miso', 'shoyu'])
    expect(order).toEqual({ number: 1043, items: ['miso', 'shoyu'], status: 'cooking', isDefault: false })
    expect(orderTotal(order)).toBe(25)
  })
  it('ignores an empty basket', () => {
    expect(placeOrder(DEFAULT_ORDER, [])).toBe(DEFAULT_ORDER)
  })
  it('marking ready twice changes nothing', () => {
    const ready = markReady(DEFAULT_ORDER)
    expect(ready.status).toBe('ready')
    expect(markReady(ready)).toBe(ready)
  })
})
