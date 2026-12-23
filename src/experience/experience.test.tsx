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
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<Page load={() => Promise.reject(new Error('chunk missing'))} />)
    await order()
    await expectStillWithOrder()
  })

  it('returns to the still, with the order, when the graphics context is lost', async () => {
    let lose = () => {}
    render(<Page load={async () => ({ default: function Scene({ onReady, onLost }) { useEffect(() => { lose = onLost; onReady() }); return <i data-testid="scene" /> } })} />)
    await screen.findByTestId('scene')
    await order()
    act(() => lose())
    await expectStillWithOrder()
    expect(screen.queryByTestId('scene')).not.toBeInTheDocument()
  })
})
