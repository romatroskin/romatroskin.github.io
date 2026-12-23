export type Pt = [number, number]
/** Screen-space corners: top left, top right, bottom right, bottom left. */
export type Quad = [Pt, Pt, Pt, Pt]

const REST = 0.25 // share of each leg, at either end, spent almost still
const DRIFT = 0.02 // how far the camera creeps while resting

const smoothstep = (t: number) => t * t * (3 - 2 * t)

/** Turns a scroll offset into a stop number: 2 is stop 2, 2.5 is halfway to stop 3. */
export function progressFromScroll(scrollY: number, anchors: number[]): number {
  const last = anchors.length - 1
  if (last < 1 || scrollY <= anchors[0]) return 0
  if (scrollY >= anchors[last]) return last
  const i = anchors.findIndex((_, n) => scrollY < anchors[n + 1])
  return i + (scrollY - anchors[i]) / (anchors[i + 1] - anchors[i])
}

/** Eases progress so the camera all but stops at each stop and travels between them. */
export function filmPosition(u: number): number {
  const leg = Math.floor(u)
  const f = u - leg
  if (f < REST) return leg + (DRIFT * f) / REST
  if (f > 1 - REST) return leg + 1 - (DRIFT * (1 - f)) / REST
  return leg + DRIFT + (1 - 2 * DRIFT) * smoothstep((f - REST) / (1 - 2 * REST))
}

/** CSS matrix3d (origin 0 0) that places a w by h box exactly onto `quad`. */
export function homography(w: number, h: number, quad: Quad): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad
  const dx1 = x1 - x2
  const dx2 = x3 - x2
  const dy1 = y1 - y2
  const dy2 = y3 - y2
  const sx = x0 - x1 + x2 - x3
  const sy = y0 - y1 + y2 - y3
  const det = dx1 * dy2 - dx2 * dy1
  const g = (sx * dy2 - dx2 * sy) / det
  const k = (dx1 * sy - sx * dy1) / det
  const a = (x1 - x0 + g * x1) / w
  const b = (x3 - x0 + k * x3) / h
  const d = (y1 - y0 + g * y1) / w
  const e = (y3 - y0 + k * y3) / h
  return `matrix3d(${[a, d, 0, g / w, b, e, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`
}
