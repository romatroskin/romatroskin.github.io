export type DishId = 'tonkotsu' | 'miso' | 'shoyu'
export type OrderStatus = 'cooking' | 'ready'

export interface Order {
  number: number
  items: DishId[]
  status: OrderStatus
  isDefault: boolean
}

export const DISHES: Record<DishId, { name: string; price: number }> = {
  tonkotsu: { name: 'Tonkotsu', price: 14 },
  miso: { name: 'Spicy Miso', price: 13 },
  shoyu: { name: 'Veggie Shoyu', price: 12 },
}

/** Shown when a visitor scrolls past the shop without ordering. */
export const DEFAULT_ORDER: Order = { number: 1042, items: ['tonkotsu'], status: 'cooking', isDefault: true }

export function placeOrder(prev: Order, items: DishId[]): Order {
  if (items.length === 0) return prev
  return { number: prev.number + 1, items, status: 'cooking', isDefault: false }
}

export function markReady(order: Order): Order {
  return order.status === 'ready' ? order : { ...order, status: 'ready' }
}

export function orderTotal(order: Order): number {
  return order.items.reduce((sum, id) => sum + DISHES[id].price, 0)
}
