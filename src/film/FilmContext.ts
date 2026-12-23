import { createContext, useContext, type RefObject } from 'react'
import type { StopId } from './stops'

export interface FilmApi {
  /** Eased film position, 0 to 5. Read it per frame; it never causes a render. */
  positionRef: RefObject<number>
  activeStop: StopId
  goToStop: (id: StopId) => void
  registerStop: (id: StopId, el: HTMLElement | null) => void
  anchorOf: (id: StopId) => number
}

export const FilmContext = createContext<FilmApi | null>(null)

export function useFilm(): FilmApi {
  const api = useContext(FilmContext)
  if (!api) throw new Error('useFilm must be used inside FilmProvider')
  return api
}
