import type { DishId } from '@/order/order'

/** The dish's name is always written beside it, so the photo needs no words. The same photos as in the Kumo Ramen product. */
export function DishPhoto({ dish }: { dish: DishId }) {
  return <img src={`/dishes/${dish}.avif`} alt="" width="600" height="480" loading="lazy" decoding="async" />
}
