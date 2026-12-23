import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { useEffect, useRef } from 'react'
import { FilmProvider } from './FilmProvider'
import { useFilm, type FilmApi } from './FilmContext'
import { STOPS, type StopId } from './stops'

let api: FilmApi
let tops: Record<string, number>
const scrollTo = vi.fn()

function FakeStop({ id }: { id: StopId }) {
  const ref = useRef<HTMLElement>(null)
  const film = useFilm()
  api = film
  const { registerStop } = film
  useEffect(() => {
    const el = ref.current!
    el.getBoundingClientRect = () => ({ top: tops[id] - window.scrollY, height: 1600 }) as DOMRect
    registerStop(id, el)
    return () => registerStop(id, null)
  }, [id, registerStop])
  return <section ref={ref} id={id}><h2 tabIndex={-1}>{id}</h2></section>
}

function setViewport(width: number, height: number) {
  Object.assign(window, { innerWidth: width, innerHeight: height })
}
function scroll(y: number) {
  act(() => {
    Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
    window.dispatchEvent(new Event('scroll'))
  })
}
const mount = () => render(<FilmProvider>{STOPS.map((s) => <FakeStop key={s.id} id={s.id} />)}</FilmProvider>)

beforeEach(() => {
  vi.useFakeTimers()
  tops = Object.fromEntries(STOPS.map((s, i) => [s.id, i * 1600]))
  setViewport(400, 800)
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
  window.scrollTo = scrollTo as never
  scrollTo.mockReset()
  history.replaceState(null, '', '/')
})
afterEach(() => vi.useRealTimers())

describe('FilmProvider', () => {
  it('follows the scroll and reports the active stop', () => {
    mount()
    expect(api.activeStop).toBe('city')
    scroll(api.anchorOf('engine'))
    expect(api.positionRef.current).toBe(2)
    expect(api.activeStop).toBe('engine')
  })
  it('does not jump when a phone address bar changes the height', () => {
    mount()
    scroll(api.anchorOf('storefront'))
    const before = api.positionRef.current
    act(() => { setViewport(400, 720); window.dispatchEvent(new Event('resize')); vi.runAllTimers() })
    expect(api.positionRef.current).toBe(before)
  })
  it('keeps the same resting points when only the address bar moves on a wide touch screen', () => {
    setViewport(1000, 800)
    mount()
    const before = api.anchorOf('engine')
    act(() => { setViewport(1000, 720); window.dispatchEvent(new Event('resize')); vi.runAllTimers() })
    expect(api.anchorOf('engine')).toBe(before)
  })
  it('measures again when the width changes', () => {
    mount()
    tops.engine = 5000
    act(() => { setViewport(900, 800); window.dispatchEvent(new Event('resize')); vi.runAllTimers() })
    expect(api.anchorOf('engine')).toBeGreaterThan(4900)
  })
  it('goToStop scrolls to the anchor, updates the hash and focuses the heading', () => {
    mount()
    act(() => { api.goToStop('engine'); vi.runAllTimers() })
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: api.anchorOf('engine') }))
    expect(location.hash).toBe('#engine')
    expect(screen.getByRole('heading', { name: 'engine' })).toHaveFocus()
  })
  it.each([
    ['a second click', () => api.goToStop('contact')],
    ['the Back button', () => window.dispatchEvent(new Event('popstate'))],
  ])('never stays black when %s interrupts a long jump', (_, interrupt) => {
    const { container } = mount()
    scrollTo.mockImplementation(({ top }: { top: number }) => scroll(top))
    act(() => api.goToStop('contact'))
    expect(container.querySelector('.film-cut')).toHaveAttribute('data-cutting', 'true')
    act(() => { vi.advanceTimersByTime(250) })
    act(() => { interrupt() })
    act(() => { vi.advanceTimersByTime(5000) })
    expect(container.querySelector('.film-cut')).toHaveAttribute('data-cutting', 'false')
  })
  it('honours a deep link on load', () => {
    history.replaceState(null, '', '/#control-room')
    mount()
    act(() => { vi.runAllTimers() })
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: api.anchorOf('control-room') }))
  })
})
