/** Our showcases on the city's screens. With two pictures, a screen fades between them. For a new one, add its pictures here. */
export const SHOWS = {
  watch: ['watch', 'watch-open'],
  ramen: ['shop'],
  ramenApp: ['app'],
  ramenSales: ['dashboard'],
}

/** The last two stand beside the watch film, which should be the only watch in view there. */
export const BILLBOARDS: { show: keyof typeof SHOWS; x: number; y: number; z: number; h: number }[] = [
  { show: 'ramenSales', x: 13.4, y: 27, z: 14, h: 13 },
  { show: 'watch', x: -13.6, y: 24, z: -8, h: 12 },
  { show: 'ramenApp', x: 13.6, y: 19, z: -34, h: 12 },
  { show: 'ramen', x: -13.4, y: 30, z: -74, h: 14 },
  { show: 'ramenSales', x: 13.4, y: 33, z: -100, h: 15 },
  { show: 'watch', x: 0, y: 48, z: -149, h: 34 },
  { show: 'ramenApp', x: -13.5, y: 18, z: -330, h: 12 },
  { show: 'ramen', x: 13.5, y: 24, z: -352, h: 14 },
]

/** The color each show throws on the walls around it. */
const THROWS: Record<keyof typeof SHOWS, string> = { watch: '#5f86c8', ramen: '#d0452c', ramenApp: '#6a4ce0', ramenSales: '#1f8fa6' }
export const SCREEN_LIGHT = BILLBOARDS.map(({ show, x, y, z, h }) => ({ x, y, z, h, color: THROWS[show] }))
