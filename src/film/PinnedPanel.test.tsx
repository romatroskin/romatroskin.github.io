import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import type { Experience } from '@/experience/chooseExperience'
import { ExperienceContext } from '@/experience/ExperienceContext'
import { FilmContext } from './FilmContext'
import type { Quad } from './filmMath'
import { PinnedPanel } from './PinnedPanel'
import { publishQuad } from './quads'

const QUAD: Quad = [[600, 150], [1200, 150], [1200, 540], [600, 540]]
const positionRef = { current: 1 }
const film = { positionRef, activeStop: 'storefront' as const, goToStop: vi.fn(), registerStop: vi.fn(), anchorOf: () => 1350 }

const show = (experience: Experience) =>
  render(
    <ExperienceContext.Provider value={{ experience, live: experience !== 'still', setLive: vi.fn(), giveUp: vi.fn() }}>
      <FilmContext.Provider value={film}>
        <PinnedPanel stop="storefront"><button>Add</button></PinnedPanel>
      </FilmContext.Provider>
    </ExperienceContext.Provider>,
  )
const panel = () => screen.getByTestId('panel-storefront')
const publish = (quad: Quad | null) => act(() => publishQuad('storefront', quad))

let roomy = true
beforeEach(() => {
  roomy = true
  positionRef.current = 1
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) => ({ matches: roomy, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as MediaQueryList,
  )
})
afterEach(() => {
  publish(null)
  vi.restoreAllMocks()
})

describe('PinnedPanel', () => {
  it('is fixed onto its 3D screen in the full version', () => {
    show('full')
    publish(QUAD)
    expect(panel().style.transform).toMatch(/^matrix3d/)
    expect(panel()).toHaveStyle({ opacity: '1', pointerEvents: 'auto' })
  })

  it.each(['lite', 'still'] as const)('stays in the page in the %s version', (experience) => {
    show(experience)
    publish(QUAD)
    expect(panel()).not.toHaveAttribute('style')
  })

  it('stays in the page when the window is too small for comfortable buttons', () => {
    roomy = false
    show('full')
    publish(QUAD)
    expect(panel().style.transform).toBe('')
  })

  it.each([
    ['its stop is far away', 1.6, QUAD],
    ['its screen is out of view', 1, null],
  ])('hides but can still take focus when %s', (_, position, quad) => {
    positionRef.current = position
    show('full')
    publish(quad)
    expect(panel()).toHaveStyle({ opacity: '0', pointerEvents: 'none' })
    expect(getComputedStyle(panel()).visibility).not.toBe('hidden') // that would drop it from the tab order
    screen.getByRole('button').focus()
    expect(screen.getByRole('button')).toHaveFocus()
  })

  it('brings its stop into view when a control inside it takes focus', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo')
    positionRef.current = 3
    show('full')
    publish(QUAD)
    act(() => screen.getByRole('button').focus())
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 1350 }))
  })

  it('does not scroll when its stop is already in view', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo')
    show('full')
    publish(QUAD)
    act(() => screen.getByRole('button').focus())
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
