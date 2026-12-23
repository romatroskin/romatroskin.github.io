import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from '@/App'
import type { Language } from '@/text/TextContext'

export const render = (language: Language) => renderToString(<StrictMode><App language={language} /></StrictMode>)
