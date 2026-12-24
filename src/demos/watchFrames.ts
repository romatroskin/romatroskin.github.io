export const FRAMES = 44
const OPENS_AT = 0.05 // share of the scroll before the first part moves
const OPEN_BY = 0.7 // and the share by which the watch is fully apart

/** Which picture of the film to show, from 0 (closed) to the last one (apart). */
export function frameAt(progress: number): number {
  const t = (progress - OPENS_AT) / (OPEN_BY - OPENS_AT)
  return Math.min(1, Math.max(0, t)) * (FRAMES - 1)
}

/** The nearest picture that has already arrived, so a slow connection never shows a gap. */
export function nearest<T>(pictures: (T | undefined)[], frame: number): T | undefined {
  const at = Math.round(frame)
  for (let step = 0; step < pictures.length; step++) {
    const found = pictures[at - step] ?? pictures[at + step]
    if (found) return found
  }
}
