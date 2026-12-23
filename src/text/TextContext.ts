import { createContext, useContext } from 'react'
import { en, type Text } from './en'
import { es } from './es'

export type Language = 'en' | 'es'
export const TEXT: Record<Language, Text> = { en, es }

/** The page's words. English unless App says otherwise. */
export const TextContext = createContext<Text>(en)
export const useText = () => useContext(TextContext)
