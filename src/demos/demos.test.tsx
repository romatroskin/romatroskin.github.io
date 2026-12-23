import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { OrderProvider } from '@/order/OrderProvider'
import { ControlRoom } from './ControlRoom'
import { Engine } from './Engine'
import { Phone } from './Phone'
import { Storefront } from './Storefront'

const demo = (name: string) => within(screen.getByRole('group', { name }))
const shop = () => demo('Kumo Ramen shop, demo')
const engine = () => demo('Order journey, demo')
const dashboard = () => demo('Kitchen dashboard, demo')
const phone = () => demo('Customer app, demo')

let view: ReturnType<typeof render>
beforeEach(() => {
  view = render(
    <OrderProvider>
      <main><h1>Page</h1><h2>Demos</h2><Storefront /><Engine /><ControlRoom /><Phone /></main>
    </OrderProvider>,
  )
})

describe('connected demos', () => {
  it('tells the story with a default order when nothing was ordered', () => {
    for (const area of [engine(), dashboard(), phone()]) {
      expect(area.getByText(/#1042/)).toBeInTheDocument()
      expect(area.getByText(/Tonkotsu/)).toBeInTheDocument()
    }
  })

  it('carries the visitor’s own order through every screen', async () => {
    await userEvent.click(shop().getByRole('button', { name: 'Add Spicy Miso' }))
    await userEvent.click(shop().getByRole('button', { name: /Place order/ }))
    for (const area of [engine(), dashboard(), phone()]) {
      expect(area.getByText(/#1043/)).toBeInTheDocument()
      expect(area.getByText(/Spicy Miso/)).toBeInTheDocument()
    }
    expect(shop().getByRole('status')).toHaveTextContent('Order #1043 placed')
  })

  it('cannot place an empty order, and dishes can be removed', async () => {
    const place = shop().getByRole('button', { name: /Place order/ })
    expect(place).toBeDisabled()
    await userEvent.click(shop().getByRole('button', { name: 'Add Tonkotsu' }))
    expect(place).toBeEnabled()
    expect(place).toHaveTextContent('$14')
    await userEvent.click(shop().getByRole('button', { name: 'Remove Tonkotsu' }))
    expect(place).toBeDisabled()
  })

  it('marking ready reaches the customer’s phone and the figures', async () => {
    const completed = () => Number(dashboard().getByTestId('completed').textContent)
    const before = completed()
    await userEvent.click(dashboard().getByRole('button', { name: 'Mark ready' }))
    expect(completed()).toBe(before + 1)
    expect(phone().getByRole('status')).toHaveTextContent('Your order is ready')
    expect(dashboard().queryByRole('button', { name: 'Mark ready' })).not.toBeInTheDocument()
    expect(dashboard().getByText('Ready')).toHaveFocus() // the button that had it is gone
  })

  it('shows what each part of the engine did with this order', async () => {
    await userEvent.click(shop().getByRole('button', { name: 'Add Spicy Miso' }))
    await userEvent.click(shop().getByRole('button', { name: 'Add Veggie Shoyu' }))
    await userEvent.click(shop().getByRole('button', { name: /Place order/ }))
    const results = engine().getAllByRole('listitem').map((item) => item.lastElementChild!.textContent)
    expect(results).toEqual(['2 bowls', 'Accepted', '$25', 'Saved', 'Cooking'])
    await userEvent.click(dashboard().getByRole('button', { name: 'Mark ready' }))
    expect(engine().getAllByRole('listitem')[4].lastElementChild).toHaveTextContent('Ready')
  })

  it('draws the ordered bowls on the phone and marks the step', async () => {
    const bowls = () => phone().getByTestId('bowls').querySelectorAll('svg')
    expect(bowls()).toHaveLength(1)
    expect(view.container.querySelector('[aria-current=step]')).toHaveTextContent('Cooking')
    await userEvent.click(dashboard().getByRole('button', { name: 'Mark ready' }))
    expect(view.container.querySelector('[aria-current=step]')).toHaveTextContent('Ready')
    await userEvent.click(phone().getByRole('button', { name: /Kumo Ramen/ }))
    expect(phone().queryByTestId('bowls')).toBeNull() // the receipt takes its place
  })

  it('opens the order from the phone notification', async () => {
    const notification = phone().getByRole('button', { name: /Kumo Ramen/ })
    expect(notification).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(notification)
    expect(notification).toHaveAttribute('aria-expanded', 'true')
    expect(phone().getByText('Total')).toBeInTheDocument()
  })

  it('labels every demo and asks for nothing personal', () => {
    expect(screen.getAllByText('Demo')).toHaveLength(4)
    expect(view.container.querySelector('input')).toBeNull()
  })

  it('has no accessibility violations', async () => {
    expect(await axe(view.container)).toHaveNoViolations()
  })
})
