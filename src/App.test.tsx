import { describe, it, expect } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import App from '@/App'
import { STOPS } from '@/film/stops'

describe('App', () => {
  it('leads with one headline about the visitor’s business', () => {
    render(<App />)
    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent('We build the software your business runs on.')
  })

  it('shows all six stops in story order', () => {
    render(<App />)
    const main = screen.getByRole('main')
    const regions = STOPS.map((stop) => within(main).getByRole('region', { name: stop.title }))
    expect(regions.map((region) => region.id)).toEqual(STOPS.map((stop) => stop.id))
  })

  it('has dropped the old mobile-only copy', () => {
    render(<App />)
    expect(document.body.textContent).not.toMatch(/Craft Applications Workshop|Dreams Take Shape/)
  })

  it('takes "Start a project" to the contact form', async () => {
    history.replaceState(null, '', '/')
    render(<App />)
    const main = within(screen.getByRole('main'))
    await userEvent.click(main.getByRole('link', { name: 'Start a project' }))
    expect(location.hash).toBe('#contact')
    await waitFor(() => expect(main.getByRole('heading', { name: "Let's build yours." })).toHaveFocus())
  })

  it('has no accessibility violations', async () => {
    const { container } = render(<App />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
