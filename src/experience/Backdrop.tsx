import { useEffect, useState, type ComponentType } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { useFilm } from '@/film/FilmContext'
import type { Experience } from './chooseExperience'
import { useExperience } from './ExperienceContext'
import styles from './Backdrop.module.css'

export interface SceneProps {
  experience: Exclude<Experience, 'still'>
  onReady: () => void
  onLost: () => void
}

type LoadScene = () => Promise<{ default: ComponentType<SceneProps> }>
const loadCity: LoadScene = () => import('@/scene/CityCanvas')

/** Runs after the page has painted, so the scene never delays the text. */
function whenIdle(run: () => void) {
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(run, { timeout: 2000 })
    return () => window.cancelIdleCallback(id)
  }
  const id = setTimeout(run, 200)
  return () => clearTimeout(id)
}

export function Backdrop({ load = loadCity }: { load?: LoadScene }) {
  const { activeStop } = useFilm()
  const { experience, live, setLive, giveUp } = useExperience()
  const [Scene, setScene] = useState<ComponentType<SceneProps> | null>(null)
  const moving = experience !== 'still'

  useEffect(() => {
    if (!moving) return
    let current = true
    const cancel = whenIdle(() => {
      load().then(
        (module) => current && setScene(() => module.default),
        () => current && giveUp(),
      )
    })
    return () => {
      current = false
      cancel()
      setLive(false)
    }
  }, [moving, load, giveUp, setLive])

  return (
    <div className={styles.backdrop} aria-hidden="true" data-testid="backdrop" data-backdrop data-live={live}>
      <div className={styles.still} data-testid="still" data-stop={activeStop} />
      {moving && Scene && (
        <div className={styles.scene}>
          <ErrorBoundary fallback={null} onError={giveUp}>
            <Scene experience={experience} onReady={() => setLive(true)} onLost={giveUp} />
          </ErrorBoundary>
        </div>
      )}
    </div>
  )
}
