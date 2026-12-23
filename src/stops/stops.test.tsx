import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ExperienceProvider } from '@/experience/ExperienceProvider'
import { FilmProvider } from '@/film/FilmProvider'
import { OrderProvider } from '@/order/OrderProvider'
import { ControlRoomStop } from './ControlRoomStop'
import { StorefrontStop } from './StorefrontStop'

it.each([['shop', StorefrontStop], ['dashboard', ControlRoomStop]])('the %s leads to the working product', (_, Stop) => {
  render(<ExperienceProvider><FilmProvider><OrderProvider><Stop /></OrderProvider></FilmProvider></ExperienceProvider>)
  const link = screen.getByRole('link', { name: /Try the full version/ })
  expect(link).toHaveAttribute('href', 'https://ramen.puffpuff.dev/')
  expect(link).toHaveAccessibleName('Try the full version (opens in a new tab)')
  expect(screen.getByRole('link', { name: 'How we built it' })).toHaveAttribute('href', '/kumo-ramen')
})
