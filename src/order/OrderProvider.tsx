import { useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_ORDER, markReady, placeOrder } from './order'
import { OrderContext, type OrderApi } from './OrderContext'

export function OrderProvider({ children }: { children: ReactNode }) {
  const [order, setOrder] = useState(DEFAULT_ORDER)
  const api = useMemo<OrderApi>(
    () => ({
      order,
      place: (items) => setOrder((prev) => placeOrder(prev, items)),
      markReady: () => setOrder(markReady),
    }),
    [order],
  )
  return <OrderContext.Provider value={api}>{children}</OrderContext.Provider>
}
