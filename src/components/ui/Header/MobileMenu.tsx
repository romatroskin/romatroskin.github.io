import { useEffect, useRef, type KeyboardEvent } from 'react'
import { stopLink } from '@/film/stopLink'
import type { StopId } from '@/film/stops'
import { useText } from '@/text/TextContext'
import { navItems } from './Header.types'
import styles from './MobileMenu.module.css'

const WIDE = 1040 // the full menu takes over here

interface MobileMenuProps {
  isOpen: boolean
  onClose: () => void
  onNavigate: (stop: StopId) => void
  activeStop: StopId
}

export function MobileMenu({ isOpen, onClose, onNavigate, activeStop }: MobileMenuProps) {
  const { header } = useText()
  const menu = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return
    closeButton.current?.focus()
    const root = document.documentElement
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = ''
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const onResize = () => { if (window.innerWidth >= WIDE) onClose() }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') return onClose()
    if (event.key !== 'Tab') return
    const items = menu.current!.querySelectorAll<HTMLElement>('button, a[href]')
    const edge = event.shiftKey ? items[0] : items[items.length - 1]
    if (document.activeElement !== edge) return
    event.preventDefault()
    ;(event.shiftKey ? items[items.length - 1] : items[0]).focus()
  }

  const go = (stop: StopId) => {
    onClose()
    // Wait for the scroll lock to lift, or iOS ignores the scroll.
    setTimeout(() => onNavigate(stop), 50)
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        ref={menu}
        className={styles.menu}
        role="dialog"
        aria-modal="true"
        aria-label={header.menu}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <button ref={closeButton} type="button" onClick={onClose} className={styles.close} aria-label={header.close}>
          <span aria-hidden="true">&times;</span>
        </button>
        <ul>
          {navItems.map((stop) => (
            <li key={stop}>
              <a {...stopLink(stop, go)} aria-current={activeStop === stop || undefined}>
                {header.links[stop]}
              </a>
            </li>
          ))}
          <li>
            <a href={header.other.href} hrefLang={header.other.language} lang={header.other.language}>
              {header.other.label}
            </a>
          </li>
        </ul>
      </div>
    </div>
  )
}
