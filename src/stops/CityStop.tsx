import type { MouseEvent } from 'react'
import { useFilm } from '@/film/FilmContext'
import type { StopId } from '@/film/stops'
import { Stop } from './Stop'
import styles from './stops.module.css'

export function CityStop() {
  const { goToStop } = useFilm()
  const go = (stop: StopId) => (event: MouseEvent) => {
    event.preventDefault()
    goToStop(stop)
  }
  return (
    <Stop
      id="city"
      actions={
        <div className={styles.actions}>
          <a href="#contact" className="cta" onClick={go('contact')}>Start a project</a>
          <a href="#storefront" className="ghost" onClick={go('storefront')}>See what we build</a>
        </div>
      }
    />
  )
}
