import type { Order } from '@/order/order'
import type { Text } from '@/text/en'

export const dishNames = (order: Order, { dishes }: Text['order']) => order.items.map((id) => dishes[id]).join(', ')
