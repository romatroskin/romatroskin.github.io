import type { Quad } from './filmMath'
import type { StopId } from './stops'

/** Size in CSS pixels of each demo that is fixed onto a 3D screen. */
export const PANEL_SIZE = {
  storefront: { width: 720, height: 460 },
  'control-room': { width: 860, height: 500 },
  phone: { width: 320, height: 640 },
  watch: { width: 800, height: 500 },
} satisfies Partial<Record<StopId, { width: number; height: number }>>

export type PanelStop = keyof typeof PANEL_SIZE

const listeners = new Map<PanelStop, (quad: Quad | null) => void>()

/** Called by the 3D scene every frame. Null means the screen cannot be seen. */
export const publishQuad = (stop: PanelStop, quad: Quad | null) => listeners.get(stop)?.(quad)

export function onQuad(stop: PanelStop, listener: (quad: Quad | null) => void) {
  listeners.set(stop, listener)
  return () => {
    if (listeners.get(stop) === listener) listeners.delete(stop)
  }
}
