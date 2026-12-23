import type { DishId } from '@/order/order'

const BROTH: Record<DishId, [broth: string, topping: string]> = {
  tonkotsu: ['#f0d9ae', '#c98a5b'],
  miso: ['#d9572b', '#f4c35a'],
  shoyu: ['#8a5a2f', '#6aa553'],
}

export function Bowl({ dish }: { dish: DishId }) {
  const [broth, topping] = BROTH[dish]
  return (
    <svg viewBox="0 0 120 84" aria-hidden="true">
      <path d="M8 34h104c0 26-20 44-40 44H48C28 78 8 60 8 34Z" fill="#b3261e" />
      <path d="M12 46c4 18 19 28 36 28h24c17 0 32-10 36-28Z" fill="#8f1a14" />
      <ellipse cx="60" cy="34" rx="52" ry="16" fill="#7c1510" />
      <ellipse cx="60" cy="34" rx="46" ry="12.5" fill={broth} />
      <path d="M28 34c8-7 14 5 22-1s14 6 22 0 12 4 18 0" fill="none" stroke="#fbeccb" strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="42" cy="29" rx="11" ry="5" fill={topping} />
      <ellipse cx="78" cy="30" rx="9" ry="5.5" fill="#fff6e3" />
      <ellipse cx="78" cy="30" rx="4" ry="2.6" fill="#f0982e" />
      <path d="M92 6 58 30M100 11 64 32" stroke="#4a2b18" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
