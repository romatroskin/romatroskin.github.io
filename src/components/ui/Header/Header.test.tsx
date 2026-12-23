import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import Header from './Header'

const setup = (activeStop: 'city' | 'engine' = 'city') => {
  const onNavigate = vi.fn()
  const view = render(<Header onNavigate={onNavigate} activeStop={activeStop} />)
  return { onNavigate, ...view }
}

// The menu button is hidden by CSS at jsdom's desktop width, so it is found by label.
describe('Header', () => {
  it.each([
    ['What we build', 'storefront'],
    ['How it works', 'engine'],
    ['Contact', 'contact'],
    ['Start a project', 'contact'],
    ['Puff Puff Dev home', 'city'],
  ])('%s goes to %s', async (name, stop) => {
    const { onNavigate } = setup()
    const link = screen.getByRole('link', { name })
    expect(link).toHaveAttribute('href', `#${stop}`)
    await userEvent.click(link)
    expect(onNavigate).toHaveBeenCalledWith(stop)
  })

  it('marks the current stop', () => {
    setup('engine')
    expect(screen.getByRole('link', { name: 'How it works' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('link', { name: 'Contact' })).not.toHaveAttribute('aria-current')
  })

  it('opens the mobile menu, keeps focus inside and closes on Escape', async () => {
    setup()
    const user = userEvent.setup()
    await user.click(screen.getByLabelText('Open menu'))
    const menu = screen.getByRole('dialog')
    expect(within(menu).getByRole('button', { name: 'Close menu' })).toHaveFocus()
    await user.tab({ shift: true })
    expect(menu).toContainElement(document.activeElement as HTMLElement)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Open menu')).toHaveFocus()
  })

  it('navigates from the mobile menu', async () => {
    const { onNavigate } = setup()
    await userEvent.click(screen.getByLabelText('Open menu'))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'How it works' }))
    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('engine'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes the mobile menu when the window becomes wide enough for the full one', async () => {
    setup()
    await userEvent.click(screen.getByLabelText('Open menu'))
    window.innerWidth = 700
    fireEvent(window, new Event('resize'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    window.innerWidth = 1200
    fireEvent(window, new Event('resize'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('has no accessibility violations', async () => {
    const { container } = setup()
    expect(await axe(container)).toHaveNoViolations()
  })
})
