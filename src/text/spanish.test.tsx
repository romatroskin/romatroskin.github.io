import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import App from '@/App'
import { STOPS } from '@/film/stops'

const ENGLISH = /\b(the|your|you|order|orders|bowl|bowls|add|remove|ready|cooking|open|start|project|more|about|message|send|required|menu to|sales|waiting|website|payment|kitchen|saved|total due)\b/i

/** Everything a visitor can read or hear, except the link to the English page and brand names. */
function words(root: HTMLElement) {
  const copy = root.cloneNode(true) as HTMLElement
  copy.querySelectorAll('[lang="en"], script').forEach((part) => part.remove())
  const labels = [...copy.querySelectorAll('[aria-label]')].map((part) => part.getAttribute('aria-label'))
  const texts: string[] = []
  const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) texts.push(walker.currentNode.textContent!)
  return [...labels, ...texts]
}

describe('the Spanish page', () => {
  it('is the same film with the same six stops', () => {
    render(<App language="es" />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Hacemos el software que mueve tu negocio.')
    const regions = within(screen.getByRole('main')).getAllByRole('region')
    expect(regions.map((region) => region.id)).toEqual(STOPS.map((stop) => stop.id))
    expect(screen.getByTestId('backdrop')).toBeInTheDocument()
  })

  it('leaves no English in the page, its demos or its form', async () => {
    const { container } = render(<App language="es" />)
    const leftovers = () => words(container).filter((text) => text && ENGLISH.test(text))
    expect(leftovers()).toEqual([])

    await userEvent.click(screen.getByRole('button', { name: 'Agregar Miso picante' }))
    await userEvent.click(screen.getByRole('button', { name: /Pedir/ }))
    await userEvent.click(screen.getByRole('button', { name: /Kumo Ramen/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Marcar listo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }))
    expect(screen.getByText('Tu pedido está listo')).toBeInTheDocument()
    expect(screen.getByText('Escribe tu nombre')).toBeInTheDocument()
    expect(leftovers()).toEqual([])

    await userEvent.click(screen.getByLabelText('Abrir menú'))
    expect(screen.getByRole('dialog', { name: 'Menú' })).toBeInTheDocument()
    expect(leftovers()).toEqual([])
  })

  it('keeps visitors in Spanish, with one link to English', () => {
    render(<App language="es" />)
    const inside = screen.getAllByRole('link').map((link) => link.getAttribute('href')!).filter((href) => href.startsWith('/'))
    expect(inside.filter((href) => !href.startsWith('/es/'))).toEqual(['/'])
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/')
  })

  it('has no accessibility violations', async () => {
    const { container } = render(<App language="es" />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
