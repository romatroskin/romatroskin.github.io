import { useCallback, useRef, useState } from 'react'
import { stopLink } from '@/film/stopLink'
import type { StopId } from '@/film/stops'
import { useText } from '@/text/TextContext'
import { MobileMenu } from './MobileMenu'
import { navItems } from './Header.types'
import styles from './Header.module.css'

interface HeaderProps {
  onNavigate: (stop: StopId) => void
  activeStop: StopId
}

export default function Header({ onNavigate, activeStop }: HeaderProps) {
  const { header, start } = useText()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    menuButton.current?.focus()
  }, [])

  return (
    <header className={styles.header}>
      <nav className={styles.bar} aria-label={header.main}>
        <a {...stopLink('city', onNavigate)} className={styles.brand} aria-label={header.home}>
          <img src="/dp_white.svg" alt="" width="14" height="32" />
          <span>Puff Puff Dev</span>
        </a>
        <ul className={styles.links}>
          {navItems.map((stop) => (
            <li key={stop}>
              <a {...stopLink(stop, onNavigate)} aria-current={activeStop === stop || undefined}>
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
        <a {...stopLink('contact', onNavigate)} className={`cta ${styles.cta}`}>
          {start}
        </a>
        <button
          ref={menuButton}
          type="button"
          className={styles.burger}
          onClick={() => setMenuOpen(true)}
          aria-label={header.open}
          aria-expanded={menuOpen}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
      </nav>
      <MobileMenu isOpen={menuOpen} onClose={closeMenu} onNavigate={onNavigate} activeStop={activeStop} />
    </header>
  )
}
