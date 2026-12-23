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

let webgl2: boolean | undefined
function hasWebgl2() {
  if (webgl2 !== undefined) return webgl2
  const gl = document.createElement('canvas').getContext('webgl2')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return (webgl2 = Boolean(gl))
}

export function detectEnvironment(): Environment {
  const matches = (query: string) => window.matchMedia(query).matches
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  return {
    reducedMotion: matches('(prefers-reduced-motion: reduce)'),
    webgl2: hasWebgl2(),
    coarsePointer: matches('(pointer: coarse)'),
    width: window.innerWidth,
    saveData: connection?.saveData ?? false,
  }
}
