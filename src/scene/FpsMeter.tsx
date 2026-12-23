import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'

/** Shown only with ?fps in the address, for testing on real devices. */
export function FpsMeter({ label }: { label: string }) {
  const output = useRef<HTMLElement>()
  const stats = useRef({ start: 0, frames: 0, low: Infinity })
  const dpr = useThree((state) => state.viewport.dpr)

  useEffect(() => {
    const el = document.createElement('output')
    el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:30;padding:4px 8px;background:#000;color:#fff;font:14px monospace'
    document.body.append(el)
    output.current = el
    return () => el.remove()
  }, [])

  useFrame(() => {
    const now = performance.now()
    const s = stats.current
    if (!s.start) s.start = now
    s.frames++
    if (now - s.start < 1000) return
    const fps = Math.round((s.frames * 1000) / (now - s.start))
    s.low = Math.min(s.low, fps)
    if (output.current) output.current.textContent = `${fps} fps, lowest ${s.low}, ${label}, ${dpr}x`
    s.start = now
    s.frames = 0
  })
  return null
}
