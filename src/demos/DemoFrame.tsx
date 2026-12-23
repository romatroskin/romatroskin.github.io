import type { ReactNode } from 'react'
import styles from './demos.module.css'

/** Shared wrapper: names the demo and labels it as one. */
export function DemoFrame({ name, className, children }: { name: string; className: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={`${name}, demo`} className={`${styles.demo} ${className}`}>
      <span className={styles.badge}>Demo</span>
      {children}
    </div>
  )
}
