import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useExperience } from '@/experience/ExperienceContext'
import { useFilm } from './FilmContext'
import { homography } from './filmMath'
import { onQuad, PANEL_SIZE, type PanelStop } from './quads'
import { stopIndex } from './stops'

// Below this the pinned demo would shrink its buttons under 44px.
const ROOMY = '(min-width: 1100px) and (min-height: 640px)'
const SHOWN = 0.3 // film distance at which the panel is fully visible
const HIDDEN = 0.5 // and at which it is gone

function useRoomy() {
  const [roomy, setRoomy] = useState(false)
  useEffect(() => {
    const query = window.matchMedia(ROOMY)
    const update = () => setRoomy(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return roomy
}

/** Lays a demo exactly over its 3D screen. Anywhere that cannot happen, it is an ordinary block. */
export function PinnedPanel({ stop, children }: { stop: PanelStop; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  const { positionRef, anchorOf } = useFilm()
  const { experience, live } = useExperience()
  const pinned = useRoomy() && live && experience === 'full'

  useEffect(() => {
    if (!pinned) return
    const el = panel.current!
    const { width, height } = PANEL_SIZE[stop]
    const distance = () => Math.abs(positionRef.current! - stopIndex(stop))

    Object.assign(el.style, { position: 'fixed', top: '0', left: '0', width: `${width}px`, height: `${height}px`, transformOrigin: '0 0', opacity: '0', pointerEvents: 'none' })
    const stopListening = onQuad(stop, (quad) => {
      const away = distance()
      const visible = quad !== null && away < HIDDEN
      if (visible) el.style.transform = homography(width, height, quad)
      el.style.opacity = visible ? String(Math.min(1, (HIDDEN - away) / (HIDDEN - SHOWN))) : '0'
      el.style.pointerEvents = visible ? 'auto' : 'none'
    })
    // A fixed element never scrolls into view by itself, so keyboard focus moves the film instead.
    const onFocus = () => {
      if (distance() > SHOWN) window.scrollTo({ top: anchorOf(stop), behavior: 'auto' })
    }
    el.addEventListener('focusin', onFocus)
    return () => {
      stopListening()
      el.removeEventListener('focusin', onFocus)
      el.removeAttribute('style')
    }
  }, [pinned, stop, positionRef, anchorOf])

  return <div ref={panel} data-testid={`panel-${stop}`}>{children}</div>
}
