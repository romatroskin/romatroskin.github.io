import type { ReactNode } from 'react'
import styles from './stops.module.css'

export const Actions = ({ children }: { children: ReactNode }) => <div className={styles.actions}>{children}</div>

/** Leads to a page about one kind of work. */
export const More = ({ href, children }: { href: string; children: string }) => (
  <a className="ghost" href={href}>
    {children}
  </a>
)

/** Kumo Ramen is our own working product, not a client's. */
export const FullVersion = () => (
  <a className="ghost" href="https://ramen.puffpuff.dev/" target="_blank" rel="noopener" aria-label="Try the full version (opens in a new tab)">
    Try the full version
  </a>
)
