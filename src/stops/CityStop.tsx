import { useFilm } from '@/film/FilmContext'
import { stopLink } from '@/film/stopLink'
import { Stop } from './Stop'
import styles from './stops.module.css'

export function CityStop() {
  const { goToStop } = useFilm()
  return (
    <Stop
      id="city"
      actions={
        <div className={styles.actions}>
          <a {...stopLink('contact', goToStop)} className="cta">Start a project</a>
          <a {...stopLink('storefront', goToStop)} className="ghost">See what we build</a>
        </div>
      }
    />
  )
}
