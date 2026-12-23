import { useEffect } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import userEvent from '@testing-library/user-event'
import { Engine } from '@/demos/Engine'
import { Storefront } from '@/demos/Storefront'
import { FilmProvider } from '@/film/FilmProvider'
import { OrderProvider } from '@/order/OrderProvider'
import { Backdrop } from './Backdrop'
import { chooseExperience, type Environment } from './chooseExperience'
import { ExperienceProvider } from './ExperienceProvider'

const laptop: Environment = { reducedMotion: false, webgl2: true, coarsePointer: false, width: 1440, saveData: false }

describe('chooseExperience', () => {
  it.each([
    ['full', {}],
    ['lite', { coarsePointer: true }],
    ['lite', { width: 899 }],
    ['still', { reducedMotion: true }],
    ['still', { webgl2: false }],
    ['still', { saveData: true }],
    ['still', { coarsePointer: true, reducedMotion: true }],
  ] as const)('%s for %o', (expected, change) => {
    expect(chooseExperience({ ...laptop, ...change })).toBe(expected)
  })
})

function Page({ load, environment = laptop }: { load: () => Promise<{ default: React.ComponentType<{ onReady: () => void; onLost: () => void }> }>; environment?: Environment }) {
  return (
    <ExperienceProvider detect={() => environment}>
      <OrderProvider>
        <FilmProvider>
          <Backdrop load={load} />
          <Storefront />
          <Engine />
        </FilmProvider>
      </OrderProvider>
    </ExperienceProvider>
  )
}

async function order() {
  await userEvent.click(screen.getByRole('button', { name: 'Add Spicy Miso' }))
  await userEvent.click(screen.getByRole('button', { name: /Place order/ }))
}
const expectStillWithOrder = async () => {
  await waitFor(() => expect(screen.getByTestId('backdrop')).toHaveAttribute('data-live', 'false'))
  expect(screen.getByTestId('still')).toBeInTheDocument()
  expect(screen.getByText(/#1043: Spicy Miso/)).toBeInTheDocument()
}

describe('Backdrop', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders only the still on the server', () => {
    const load = vi.fn()
    const html = renderToString(<Page load={load} />)
    expect(html).toContain('data-testid="still"')
    expect(load).not.toHaveBeenCalled()
  })

  it('never loads the scene for the still version', async () => {
    const load = vi.fn()
    render(<Page load={load} environment={{ ...laptop, reducedMotion: true }} />)
    await new Promise((done) => setTimeout(done, 50))
    expect(load).not.toHaveBeenCalled()
  })

  it('shows the scene once it has drawn, hidden from assistive technology', async () => {
    let ready = () => {}
    render(<Page load={async () => ({ default: ({ onReady }) => { ready = onReady; return <i data-testid="scene" /> } })} />)
    await screen.findByTestId('scene')
    const backdrop = screen.getByTestId('backdrop')
    expect(backdrop).toHaveAttribute('aria-hidden', 'true')
    expect(backdrop).toHaveAttribute('data-live', 'false')
    act(() => ready())
    expect(backdrop).toHaveAttribute('data-live', 'true')
  })

  it('keeps the page and the order when the scene fails to download', async () => {
    const load = vi.fn(() => Promise.reject(new Error('chunk missing')))
    render(<Page load={load} />)
    await order()
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2), { timeout: 3000 }) // tries again
    await expectStillWithOrder()
  })

  /** A scene the test can break, counting how often it is started. */
  function breakable() {
    const scene = { started: 0, lose: () => {} }
    const load = async () => ({
      default: function Scene({ onReady, onLost }: { onReady: () => void; onLost: () => void }) {
        useEffect(() => {
          scene.started++
          onReady()
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [])
        useEffect(() => {
          scene.lose = onLost
        })
        return <i data-testid="scene" />
      },
    })
    return { scene, load }
  }

  it('starts the scene again when the phone takes the graphics context away', async () => {
    const { scene, load } = breakable()
    render(<Page load={load} />)
    await screen.findByTestId('scene')
    await order()
    act(() => scene.lose())
    await expectStillWithOrder()
    await waitFor(() => expect(scene.started).toBe(2), { timeout: 3000 })
    expect(screen.getByTestId('backdrop')).toHaveAttribute('data-live', 'true')
    expect(screen.getByText(/#1043: Spicy Miso/)).toBeInTheDocument()
  })

  it('waits for the page to be visible before starting again', async () => {
    const { scene, load } = breakable()
    render(<Page load={load} />)
    await screen.findByTestId('scene')
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    act(() => scene.lose())
    await new Promise((done) => setTimeout(done, 700))
    expect(scene.started).toBe(1)
    hidden.mockReturnValue(false)
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    await waitFor(() => expect(scene.started).toBe(2), { timeout: 3000 })
  })

  it('forgives old failures once the scene has run well for a while', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const { scene, load } = breakable()
      render(<Page load={load} />)
      for (let i = 1; i <= 6; i++) {
        await waitFor(() => expect(scene.started).toBe(i), { timeout: 3000 })
        await act(() => vi.advanceTimersByTimeAsync(31_000))
        expect(scene.started).toBe(i) // forgiving must not restart it
        act(() => scene.lose())
      }
      await waitFor(() => expect(scene.started).toBe(7), { timeout: 3000 })
    } finally {
      vi.useRealTimers()
    }
  })

  it('stays on the still, with the order, after repeated failures', async () => {
    const { scene, load } = breakable()
    render(<Page load={load} />)
    await order()
    for (let i = 1; i <= 4; i++) {
      await waitFor(() => expect(scene.started).toBe(i), { timeout: 3000 })
      act(() => scene.lose())
    }
    await new Promise((done) => setTimeout(done, 700))
    expect(scene.started).toBe(4)
    await expectStillWithOrder()
  })
})
