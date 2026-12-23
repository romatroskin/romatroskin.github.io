import { useFilm } from '@/film/FilmContext'
import { stopLink } from '@/film/stopLink'
import { useText } from '@/text/TextContext'
import { Stop } from './Stop'
import styles from './stops.module.css'

export function CityStop() {
  const { goToStop } = useFilm()
  const { start, see } = useText()
  return (
    <Stop
      id="city"
      actions={
        <div className={styles.actions}>
          <a {...stopLink('contact', goToStop)} className="cta">{start}</a>
          <a {...stopLink('storefront', goToStop)} className="ghost">{see}</a>
        </div>
      }
    />
  )
}
