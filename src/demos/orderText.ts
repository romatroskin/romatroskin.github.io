import { DISHES, type Order } from '@/order/order'

export const dishNames = (order: Order) => order.items.map((id) => DISHES[id].name).join(', ')
