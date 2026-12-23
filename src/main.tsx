import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from '@/App'
import './index.css'
import { monitorLongAnimationFrames } from '@/performance/loafMonitor'
import { initWebVitals } from '@/performance/vitals'

if (import.meta.env.DEV) {
  initWebVitals()
  monitorLongAnimationFrames()
}

const root = document.getElementById('root')!
const page = <StrictMode><App language={document.documentElement.lang === 'es' ? 'es' : 'en'} /></StrictMode>

// The built page arrives already rendered; the dev server's does not.
if (root.hasChildNodes()) hydrateRoot(root, page)
else createRoot(root).render(page)
