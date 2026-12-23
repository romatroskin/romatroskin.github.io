import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { filmPosition, progressFromScroll } from './filmMath'
import { FilmContext, type FilmApi } from './FilmContext'
import { STOPS, isStopId, stopIndex, type StopId } from './stops'

const WIDE = 900 // matches the breakpoint where stops become sticky
const ADDRESS_BAR = 160 // height-only changes below this are browser chrome
const CUT_MS = 180

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function FilmProvider({ children }: { children: ReactNode }) {
  const positionRef = useRef(0)
  const elements = useRef(new Map<StopId, HTMLElement>())
  const anchors = useRef<number[]>([])
  const [activeStop, setActiveStop] = useState<StopId>('city')
  const [cutting, setCutting] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const measure = useCallback(() => {
    if (elements.current.size < STOPS.length) return
    const wide = window.innerWidth >= WIDE
    anchors.current = STOPS.map(({ id }, i) => {
      if (i === 0) return 0
      const { top, height } = elements.current.get(id)!.getBoundingClientRect()
      // Sticky stops rest in the middle of their pinned stretch; flowing ones at their top.
      const rest = wide ? Math.max(0, height - window.innerHeight) / 2 : 0
      return top + window.scrollY + rest
    })
  }, [])

  const update = useCallback(() => {
    const u = progressFromScroll(window.scrollY, anchors.current)
    positionRef.current = filmPosition(u)
    setActiveStop(STOPS[Math.round(u)].id)
  }, [])

  const registerStop = useCallback((id: StopId, el: HTMLElement | null) => {
    if (el) elements.current.set(id, el)
    else elements.current.delete(id)
    measure()
  }, [measure])

  const anchorOf = useCallback((id: StopId) => anchors.current[stopIndex(id)] ?? 0, [])

  const travel = useCallback((id: StopId, instant: boolean) => {
    const land = (behavior: ScrollBehavior) => {
      measure()
      window.scrollTo({ top: anchorOf(id), behavior })
      elements.current.get(id)?.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true })
    }
    clearTimeout(timer.current)
    setCutting(false) // this may interrupt a jump that is still black
    const from = progressFromScroll(window.scrollY, anchors.current)
    const far = Math.abs(stopIndex(id) - from) > 1.5
    if (instant || prefersReducedMotion()) land('auto')
    else if (!far) land('smooth')
    else {
      setCutting(true)
      timer.current = setTimeout(() => {
        land('auto')
        timer.current = setTimeout(() => setCutting(false), CUT_MS)
      }, CUT_MS)
    }
  }, [anchorOf, measure])

  const goToStop = useCallback((id: StopId) => {
    if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`)
    travel(id, false)
  }, [travel])

  useEffect(() => {
    let width = window.innerWidth
    let height = window.innerHeight
    const remeasure = () => { measure(); update() }
    const onResize = () => {
      const chromeOnly = window.innerWidth === width && Math.abs(window.innerHeight - height) < ADDRESS_BAR
      if (chromeOnly) return
      width = window.innerWidth
      height = window.innerHeight
      remeasure()
    }
    const followHash = () => {
      const id = location.hash.slice(1)
      if (isStopId(id)) travel(id, true)
    }
    remeasure()
    followHash()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('popstate', followHash)
    const observer = new ResizeObserver(remeasure) // fonts and demos changing height
    elements.current.forEach((el) => observer.observe(el))
    return () => {
      clearTimeout(timer.current)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('popstate', followHash)
      observer.disconnect()
    }
  }, [measure, travel, update])

  const api = useMemo<FilmApi>(
    () => ({ positionRef, activeStop, goToStop, registerStop, anchorOf }),
    [activeStop, goToStop, registerStop, anchorOf],
  )
  return (
    <FilmContext.Provider value={api}>
      {children}
      <div className="film-cut" data-cutting={cutting} aria-hidden="true" />
    </FilmContext.Provider>
  )
}
