import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'

/** Shown only with ?fps in the address, for testing on real devices. */
export function FpsMeter({ label }: { label: string }) {
  const output = useRef<HTMLElement>()
  const stats = useRef({ first: 0, last: 0, start: 0, frames: 0, low: Infinity, pause: 0 })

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
    if (!s.first) s.first = now
    // Frames stop while the page is hidden, so a very long gap is not a stutter.
    const gap = s.last ? now - s.last : 0
    s.last = now
    if (gap > 3000 || !s.start) {
      s.start = now
      s.frames = 0
      return
    }
    const settled = now - s.first > 3000
    if (settled) s.pause = Math.max(s.pause, gap)
    s.frames++
    if (now - s.start < 1000) return
    const fps = Math.round((s.frames * 1000) / (now - s.start))
    if (settled) s.low = Math.min(s.low, fps)
    const low = s.low === Infinity ? '-' : s.low
    if (output.current) output.current.textContent = `${fps} fps, lowest ${low}, pause ${Math.round(s.pause)}ms, ${label}`
    s.start = now
    s.frames = 0
  })
  return null
}
