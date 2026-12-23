import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { useFilm } from '@/film/FilmContext'
import type { Experience } from './chooseExperience'
import { Diagnostics } from './Diagnostics'
import { useExperience } from './ExperienceContext'
import { loadCity } from './loadCity'
import styles from './Backdrop.module.css'

export interface SceneProps {
  experience: Exclude<Experience, 'still'>
  onReady: () => void
  onLost: () => void
}

type LoadScene = () => Promise<{ default: ComponentType<SceneProps> }>

const MAX_RETRIES = 3
const SETTLED = 30_000 // running this long means earlier failures no longer count

/** Runs once the page is visible and has painted, so the scene never delays the text. */
function whenReady(run: () => void, delay: number) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const start = () => {
    if (document.hidden) return
    document.removeEventListener('visibilitychange', start)
    timer = setTimeout(run, delay)
  }
  document.addEventListener('visibilitychange', start)
  start()
  return () => {
    document.removeEventListener('visibilitychange', start)
    clearTimeout(timer)
  }
}

export function Backdrop({ load = loadCity }: { load?: LoadScene }) {
  const { activeStop } = useFilm()
  const { experience, live, setLive, giveUp } = useExperience()
  const [Scene, setScene] = useState<ComponentType<SceneProps> | null>(null)
  const [failures, setFailures] = useState<string[]>([])
  // While the scene covers it, the still keeps its picture instead of downloading the next one.
  const [stillStop, setStillStop] = useState(activeStop)
  if (!live && stillStop !== activeStop) setStillStop(activeStop)
  const moving = experience !== 'still'
  const attempt = failures.length
  const forgiven = useRef(0)

  // Phones take graphics memory back from background pages, so one failure is not the end.
  const fail = useCallback(
    (reason: string) => {
      setScene(null)
      setLive(false)
      // One broken attempt can report itself twice; count it once.
      setFailures((all) => (all.length === attempt ? [...all, reason] : all))
    },
    [attempt, setLive],
  )

  useEffect(() => {
    if (!moving) return
    if (attempt - forgiven.current > MAX_RETRIES) return giveUp()
    let current = true
    const cancel = whenReady(() => {
      load().then(
        (module) => current && setScene(() => module.default),
        (error) => current && fail(`download: ${error}`),
      )
    }, attempt ? 400 : 150)
    return () => {
      current = false
      cancel()
    }
  }, [moving, load, giveUp, fail, attempt])

  useEffect(() => {
    if (!live) return
    const timer = setTimeout(() => { forgiven.current = attempt }, SETTLED)
    return () => clearTimeout(timer)
  }, [live, attempt])

  return (
    <div className={styles.backdrop} aria-hidden="true" data-testid="backdrop" data-backdrop data-live={live}>
      <div className={styles.still} data-testid="still" data-stop={stillStop} />
      {moving && Scene && (
        <div className={styles.scene}>
          <ErrorBoundary key={attempt} fallback={null} onError={(error) => fail(`scene: ${error}`)}>
            <Scene experience={experience} onReady={() => setLive(true)} onLost={() => fail('context lost')} />
          </ErrorBoundary>
        </div>
      )}
      <Diagnostics experience={experience} live={live} failures={failures} />
    </div>
  )
}
