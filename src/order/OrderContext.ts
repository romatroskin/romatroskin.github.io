import { createContext, useContext } from 'react'
import type { DishId, Order } from './order'

export interface OrderApi {
  order: Order
  place: (items: DishId[]) => void
  markReady: () => void
}

export const OrderContext = createContext<OrderApi | null>(null)

export function useOrder(): OrderApi {
  const api = useContext(OrderContext)
  if (!api) throw new Error('useOrder must be used inside OrderProvider')
  return api
}
