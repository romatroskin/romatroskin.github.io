import type { ReactNode } from 'react'
import { useText } from '@/text/TextContext'
import styles from './stops.module.css'

export const Actions = ({ children }: { children: ReactNode }) => <div className={styles.actions}>{children}</div>

/** Leads to a page about one kind of work. */
export const More = ({ to }: { to: { label: string; href: string } }) => (
  <a className="ghost" href={to.href}>
    {to.label}
  </a>
)

/** Kumo Ramen is our own working product, not a client's. */
export function FullVersion() {
  const { more } = useText()
  return (
    <a className="ghost" href="https://ramen.puffpuff.dev/" target="_blank" rel="noopener" aria-label={more.fullLabel}>
      {more.full}
    </a>
  )
}
