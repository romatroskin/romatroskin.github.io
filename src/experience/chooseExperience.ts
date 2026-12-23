/** still: images only. lite: 3D for phones. full: 3D with usable screens. */
export type Experience = 'still' | 'lite' | 'full'

export interface Environment {
  reducedMotion: boolean
  webgl2: boolean
  coarsePointer: boolean
  width: number
  saveData: boolean
}

export function chooseExperience(env: Environment): Experience {
  if (env.reducedMotion || env.saveData || !env.webgl2) return 'still'
  return env.coarsePointer || env.width < 900 ? 'lite' : 'full'
}

export function detectEnvironment(): Environment {
  const matches = (query: string) => window.matchMedia(query).matches
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  return {
    reducedMotion: matches('(prefers-reduced-motion: reduce)'),
    // Only asks whether the browser knows WebGL 2. Opening a trial context can fail for a moment
    // on a busy phone; if the real one fails, Backdrop deals with it.
    webgl2: typeof WebGL2RenderingContext !== 'undefined',
    coarsePointer: matches('(pointer: coarse)'),
    width: window.innerWidth,
    saveData: connection?.saveData ?? false,
  }
}
