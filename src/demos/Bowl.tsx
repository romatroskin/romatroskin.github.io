import { useId, type ReactNode } from 'react'
import type { DishId } from '@/order/order'

const BROTH: Record<DishId, [edge: string, broth: string, oil: string]> = {
  tonkotsu: ['#dfc08a', '#efd8a8', '#f8e9c6'],
  miso: ['#a93c17', '#cf5a22', '#ec8a3c'],
  shoyu: ['#4f2c14', '#74441f', '#a56a32'],
}
const OIL = [[52, 62, 4], [66, 48, 2.5], [150, 122, 3.5], [140, 142, 5], [122, 156, 3], [98, 40, 3], [46, 90, 3], [158, 100, 2.5]] as const

/** The square spiral printed around ramen bowls. */
const RIM = Array.from({ length: 26 }, (_, i) => (i * 360) / 26)

/** Seen from above. The same drawing as in the Kumo Ramen product, without the extras. */
export function Bowl({ dish }: { dish: DishId }) {
  const inside = useId()
  const [edge, broth, oil] = BROTH[dish]
  return (
    <svg className="bowl" viewBox="0 0 200 200" aria-hidden="true">
      <clipPath id={inside}>
        <circle cx="100" cy="100" r="75" />
      </clipPath>
      <circle cx="100" cy="100" r="98" fill="#8f1a14" />
      <circle cx="100" cy="99" r="96" fill="#b3261e" />
      <g fill="none" stroke="#fbf3e2" strokeWidth="1.5">
        {RIM.map((angle) => (
          <path key={angle} d="M92.5 15V5h15v9h-10V9h5v2" transform={`rotate(${angle} 100 100)`} />
        ))}
      </g>
      <circle cx="100" cy="100" r="80" fill="#6d120d" />
      <circle cx="100" cy="100" r="75" fill={edge} />
      <circle cx="100" cy="101" r="70" fill={broth} />
      {OIL.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={oil} />
      ))}
      <g clipPath={`url(#${inside})`}>
        <Noodles />
      </g>
      {TOPPING[dish]}
      <Egg x={128} y={76} turn={-24} />
    </svg>
  )
}

function Noodles() {
  const strands = Array.from({ length: 9 }, (_, i) => {
    const y = 92 + i * 8
    // Every strand turns down and runs under the rim, so no cut ends show.
    return `M14 ${y + 6}C42 ${y - 16} 58 ${y + 20} ${88 - i * 3} ${y + 2}S${152 - i * 9} ${y + 4} ${150 - i * 9} 196`
  }).join('')
  return (
    <g fill="none" strokeLinecap="round">
      <path d={strands} stroke="#c9963f" strokeWidth="7.5" />
      <path d={strands} stroke="#f6d98d" strokeWidth="5" />
    </g>
  )
}

function Egg({ x, y, turn }: { x: number; y: number; turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <ellipse cy="2" rx="22" ry="17" fill="#00000026" />
      <ellipse rx="22" ry="17" fill="#e8c795" />
      <ellipse rx="20" ry="15" fill="#fffaf0" />
      <circle cx="-1" r="10" fill="#e8780f" />
      <circle cx="-1" r="7.5" fill="#f79a1e" />
      <ellipse cx="-4" cy="-3" rx="2.5" ry="1.8" fill="#ffe1a6" />
    </g>
  )
}

function Pork({ x, y, turn }: { x: number; y: number; turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} fill="none" strokeLinecap="round">
      <ellipse cy="3" rx="29" ry="24" fill="#00000026" />
      <ellipse rx="29" ry="24" fill="#8a4522" />
      <ellipse rx="26" ry="21" fill="#d99a72" />
      <path d="M-19 5C-22-12 0-21 14-12S20 13 5 13-9 0 1-3s11 4 6 7" stroke="#fbe6cd" strokeWidth="5" />
      <path d="M-15 10c5 7 16 9 24 6M17-6c3 4 3 8 1 12" stroke="#b76c43" strokeWidth="2.5" />
    </g>
  )
}

const CORN = [[52, 74], [61, 68], [70, 63], [80, 60], [57, 83], [66, 77], [75, 72], [85, 69], [63, 92], [72, 86], [81, 81], [90, 78], [49, 88], [72, 97], [84, 91], [56, 98], [92, 89], [77, 52], [65, 57], [88, 58]] as const
const ONION = [[92, 58], [102, 50], [84, 46], [106, 62], [96, 112], [110, 108], [104, 120], [88, 103]] as const

const TOPPING: Record<DishId, ReactNode> = {
  tonkotsu: (
    <>
      <Pork x={58} y={90} turn={-30} />
      <Pork x={78} y={66} turn={12} />
      <g fill="#dff0b4" stroke="#4f8f36" strokeWidth="2.2">
        {ONION.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="3.6" />
        ))}
      </g>
    </>
  ),
  miso: (
    <g fill="#ffd23f" stroke="#d18d0c" strokeWidth="1.5">
      {CORN.map(([x, y], i) => (
        <rect key={`${x}-${y}`} x={x - 5} y={y - 4.5} width="10" height="9" rx="3.5" transform={`rotate(${(i * 47) % 90} ${x} ${y})`} />
      ))}
    </g>
  ),
  shoyu: (
    <g strokeLinecap="round">
      {[-34, 2].map((turn) => (
        <g key={turn} transform={`translate(88 98) rotate(${turn})`}>
          <path d="M-6 4C-14-10-34-12-40-32c-3-12 10-22 21-18 6-8 20-6 23 4 9 2 11 14 5 21-7 9-5 17-3 27Z" fill="#2f6b2c" />
          <path d="M-5 0C-10-12-22-18-25-32M1 0C-1-14-4-24-7-38" fill="none" stroke="#7fb457" strokeWidth="2.5" />
          <path d="M-9 0C-13-7-17-10-20-14c8 0 13 3 17 7 0-7-1-11-2-17 7 6 9 15 10 24 2 12-2 22-7 24S-9 12-9 0Z" fill="#e9f2cf" />
          <path d="M-3 0v16" stroke="#b6cf8d" strokeWidth="2" />
        </g>
      ))}
    </g>
  ),
}
