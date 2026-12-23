import type { StopId } from '@/film/stops'

export interface NavItem {
  label: string
  stop: StopId
}

export const navItems: NavItem[] = [
  { label: 'What we build', stop: 'storefront' },
  { label: 'How it works', stop: 'engine' },
  { label: 'Contact', stop: 'contact' },
]
