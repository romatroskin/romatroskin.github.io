import { createContext, useContext } from 'react'
import type { Experience } from './chooseExperience'

export interface ExperienceApi {
  experience: Experience
  /** True once the 3D scene has drawn and is on show. */
  live: boolean
  setLive: (live: boolean) => void
  /** Drops to the still version for the rest of the visit. */
  giveUp: () => void
}

export const ExperienceContext = createContext<ExperienceApi | null>(null)

export function useExperience(): ExperienceApi {
  const api = useContext(ExperienceContext)
  if (!api) throw new Error('useExperience must be used inside ExperienceProvider')
  return api
}
