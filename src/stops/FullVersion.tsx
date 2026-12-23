import styles from './stops.module.css'

/** Kumo Ramen is our own working product, not a client's. */
export function FullVersion() {
  return (
    <div className={styles.actions}>
      <a className="ghost" href="https://ramen.puffpuff.dev/" target="_blank" rel="noopener" aria-label="Try the full version (opens in a new tab)">
        Try the full version
      </a>
      <a className="ghost" href="/kumo-ramen">
        How we built it
      </a>
    </div>
  )
}
