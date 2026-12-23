import type { MouseEvent } from 'react'
import type { StopId } from './stops'

/** Props for a link to a stop. It is a plain anchor until the page has loaded. */
export const stopLink = (stop: StopId, go: (stop: StopId) => void) => ({
  href: `#${stop}`,
  onClick: (event: MouseEvent) => {
    event.preventDefault()
    go(stop)
  },
})
