import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { chooseExperience, detectEnvironment, type Experience } from './chooseExperience'
import { ExperienceContext } from './ExperienceContext'

interface ExperienceProviderProps {
  children: ReactNode
  detect?: typeof detectEnvironment
}

export function ExperienceProvider({ children, detect = detectEnvironment }: ExperienceProviderProps) {
  // The server knows nothing about the visitor's device, so everyone starts here.
  const [chosen, setChosen] = useState<Experience>('still')
  const [failed, setFailed] = useState(false)
  const [drawn, setLive] = useState(false)

  useEffect(() => {
    const choose = () => setChosen(chooseExperience(detect()))
    choose()
    const queries = ['(prefers-reduced-motion: reduce)', '(pointer: coarse)', '(min-width: 900px)'].map((query) =>
      window.matchMedia(query),
    )
    queries.forEach((query) => query.addEventListener('change', choose))
    return () => queries.forEach((query) => query.removeEventListener('change', choose))
  }, [detect])

  const giveUp = useCallback(() => setFailed(true), [])
  const experience = failed ? 'still' : chosen
  const live = drawn && experience !== 'still'
  const api = useMemo(() => ({ experience, live, setLive, giveUp }), [experience, live, giveUp])

  return <ExperienceContext.Provider value={api}>{children}</ExperienceContext.Provider>
}
