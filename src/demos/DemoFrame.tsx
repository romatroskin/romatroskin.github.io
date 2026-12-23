import type { ReactNode } from 'react'
import styles from './demos.module.css'

/** Shared wrapper: names the demo, labels it as one and keeps its sample text out of search results. */
export function DemoFrame({ name, className, children }: { name: string; className: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={`${name}, demo`} className={`${styles.demo} ${className}`} data-nosnippet="">
      <span className={styles.badge}>Demo</span>
      {children}
    </div>
  )
}
