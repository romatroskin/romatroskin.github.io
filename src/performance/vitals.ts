import { onCLS, onFCP, onINP, onLCP, onTTFB, type Metric } from 'web-vitals'

/** Logs Web Vitals during development. The site has no analytics endpoint. */
export function initWebVitals() {
  const log = ({ name, value, rating }: Metric) => console.warn(`[Web Vitals] ${name}: ${value.toFixed(2)} (${rating})`)
  onLCP(log)
  onINP(log)
  onCLS(log)
  onFCP(log)
  onTTFB(log)
}
