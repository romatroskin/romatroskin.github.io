import { MathUtils, Vector3 } from 'three'
import { STOPS } from '@/film/stops'

type Triple = [number, number, number]
interface Key {
  at: number
  eye: Triple
  target: Triple
}

/** Whole numbers are the stops. The rest shape the flight between them. */
const KEYS: Key[] = [
  { at: 0, eye: [0, 40, 80], target: [0, 28, -40] },
  { at: 0.5, eye: [-1, 17, -4], target: [3, 9, -52] },
  { at: 1, eye: [2.6, 3.4, -62.3], target: [12.4, 3.4, -62.3] },
  { at: 1.35, eye: [0, 5, -92], target: [4, 7, -128] },
  { at: 1.7, eye: [0, 7.5, -132], target: [0, 8, -172] },
  { at: 2, eye: [0, 7, -165], target: [0, 7, -200] },
  { at: 2.5, eye: [-1.5, 16, -186], target: [-1.5, 19, -214] },
  { at: 3, eye: [-2.2, 25, -205], target: [-2.2, 25, -218] },
  { at: 3.35, eye: [-9, 23, -222], target: [-6, 17, -246] },
  { at: 3.7, eye: [-5, 9, -258], target: [-2, 5, -288] },
  { at: 4, eye: [-1.6, 2.75, -292], target: [-1.6, 2.75, -304] },
  { at: 4.5, eye: [-3, 17, -305], target: [-2, 22, -346] },
  { at: 5, eye: [-4, 30, -322], target: [-4, 30, -346] },
  { at: 5.5, eye: [-3, 58, -346], target: [-2, 63, -440] },
  { at: 6, eye: [0, 95, -400], target: [0, 98, -600] },
]

const WIDE_ASPECT = 1.6
const WIDE_FOV = 40
const MAX_FOV = 64

/** Catmull-Rom style tangent for uneven key spacing. */
function slope(i: number, field: 'eye' | 'target', axis: number) {
  const before = KEYS[Math.max(0, i - 1)]
  const after = KEYS[Math.min(KEYS.length - 1, i + 1)]
  return (after[field][axis] - before[field][axis]) / (after.at - before.at)
}

function sample(i: number, t: number, field: 'eye' | 'target') {
  const span = KEYS[i + 1].at - KEYS[i].at
  const t2 = t * t
  const t3 = t2 * t
  const at = (axis: number) =>
    (2 * t3 - 3 * t2 + 1) * KEYS[i][field][axis] +
    (t3 - 2 * t2 + t) * span * slope(i, field, axis) +
    (3 * t2 - 2 * t3) * KEYS[i + 1][field][axis] +
    (t3 - t2) * span * slope(i + 1, field, axis)
  return new Vector3(at(0), at(1), at(2))
}

export function cameraAt(position: number, aspect: number) {
  const p = MathUtils.clamp(position, 0, STOPS.length - 1)
  let i = KEYS.findIndex((key) => key.at > p) - 1
  if (i < 0) i = KEYS.length - 2
  const t = (p - KEYS[i].at) / (KEYS[i + 1].at - KEYS[i].at)
  // Narrow screens keep the same width of view, up to a limit, so the framing holds.
  const half = Math.tan(MathUtils.degToRad(WIDE_FOV / 2)) * Math.max(1, WIDE_ASPECT / aspect)
  const fov = Math.min(MAX_FOV, MathUtils.radToDeg(Math.atan(half)) * 2)
  return { eye: sample(i, t, 'eye'), target: sample(i, t, 'target'), fov }
}
