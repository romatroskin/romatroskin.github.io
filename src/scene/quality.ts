export interface Quality {
  towers: number
  rain: number
  cars: number
  dpr: number
  reflections: boolean
  bloom: boolean
}

export const QUALITY: Record<'lite' | 'full', Quality> = {
  lite: { towers: 180, rain: 400, cars: 4, dpr: 1.25, reflections: false, bloom: false },
  full: { towers: 600, rain: 2500, cars: 9, dpr: 1.75, reflections: true, bloom: true },
}

type Version = keyof typeof QUALITY
const LOWEST = 3
// A phone saving power runs at a steady 30, which should not count as struggling.
const FLOOR: Record<Version, number> = { full: 45, lite: 28 }

/** Quality only ever goes down during a visit, so it never flickers between levels. */
export function nextQuality(current: number, avgFps: number, version: Version): number {
  return avgFps < FLOOR[version] ? Math.min(LOWEST, current + 1) : current
}

export function qualityAt(version: Version, level: number): Quality {
  const quality = { ...QUALITY[version] }
  if (level >= 1) Object.assign(quality, { bloom: false, reflections: false })
  if (level >= 2) quality.dpr = 1
  if (level >= 3) {
    quality.rain /= 2
    quality.towers = version === 'full' ? QUALITY.lite.towers : 120
  }
  return quality
}

const WARM_UP = 3000
const WINDOW = 2000
const HIDDEN_GAP = 1500

/** Turns frame times into an average every two seconds. */
export class FrameWatch {
  private begun?: number
  private last = 0
  private start?: number
  private frames = 0

  frame(now: number): number | null {
    this.begun ??= now
    const paused = now - this.last > HIDDEN_GAP
    this.last = now
    if (now - this.begun < WARM_UP) return null
    if (this.start === undefined || paused) {
      this.start = now
      this.frames = 0
      return null
    }
    this.frames++
    const elapsed = now - this.start
    if (elapsed < WINDOW) return null
    const fps = (this.frames * 1000) / elapsed
    this.start = now
    this.frames = 0
    return fps
  }
}
