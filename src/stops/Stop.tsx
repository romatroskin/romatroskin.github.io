import { useEffect, useRef, type ReactNode } from 'react'
import { useFilm } from '@/film/FilmContext'
import type { StopId } from '@/film/stops'
import { useText } from '@/text/TextContext'
import styles from './stops.module.css'

interface StopProps {
  id: StopId
  /** Sits under the copy, in the same panel. */
  actions?: ReactNode
  /** The demo or form beside the copy. */
  children?: ReactNode
}

export function Stop({ id, actions, children }: StopProps) {
  const section = useRef<HTMLElement>(null)
  const { registerStop } = useFilm()
  const { title, body } = useText().stops[id]
  const headingId = `${id}-title`
  const Heading = id === 'city' ? 'h1' : 'h2'

  useEffect(() => {
    registerStop(id, section.current)
    return () => registerStop(id, null)
  }, [id, registerStop])

  return (
    <section ref={section} id={id} className={styles.stop} aria-labelledby={headingId}>
      <div className={styles.frame} data-stop={id}>
        <div className={styles.copy}>
          <Heading id={headingId} tabIndex={-1}>{title}</Heading>
          <p>{body}</p>
          {actions}
        </div>
        {children && <div className={styles.stage}>{children}</div>}
      </div>
    </section>
  )
}
