import type { ComponentType } from 'react'
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ExperienceProvider } from '@/experience/ExperienceProvider'
import { FilmProvider } from '@/film/FilmProvider'
import { OrderProvider } from '@/order/OrderProvider'
import { ControlRoomStop } from './ControlRoomStop'
import { EngineStop } from './EngineStop'
import { PhoneStop } from './PhoneStop'
import { StorefrontStop } from './StorefrontStop'
import { WatchStop } from './WatchStop'

const show = (Stop: ComponentType) =>
  render(<ExperienceProvider><FilmProvider><OrderProvider><Stop /></OrderProvider></FilmProvider></ExperienceProvider>)

it.each([['shop', StorefrontStop], ['dashboard', ControlRoomStop]])('the %s leads to the working product', (_, Stop) => {
  show(Stop)
  const link = screen.getByRole('link', { name: /Try the full version/ })
  expect(link).toHaveAttribute('href', 'https://ramen.puffpuff.dev/')
  expect(link).toHaveAccessibleName('Try the full version (opens in a new tab)')
})

it.each([
  ['More about websites', '/websites-and-online-shops', StorefrontStop],
  ['How we built it', '/kumo-ramen', EngineStop],
  ['More about web apps', '/custom-web-apps', ControlRoomStop],
  ['More about mobile apps', '/mobile-apps', PhoneStop],
  ['How we made it', '/ovel-watch', WatchStop],
  ['Take it apart yourself (opens in a new tab)', 'https://watch.puffpuff.dev/', WatchStop],
])('%s leads to %s', (name, href, Stop) => {
  show(Stop)
  expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
})
