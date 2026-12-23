import { useCallback, useRef, useState, type MouseEvent } from 'react'
import type { StopId } from '@/film/stops'
import { MobileMenu } from './MobileMenu'
import { navItems } from './Header.types'
import styles from './Header.module.css'

interface HeaderProps {
  onNavigate: (stop: StopId) => void
  activeStop: StopId
}

export default function Header({ onNavigate, activeStop }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  const go = (stop: StopId) => (event: MouseEvent) => {
    event.preventDefault()
    onNavigate(stop)
  }
  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    menuButton.current?.focus()
  }, [])

  return (
    <header className={styles.header}>
      <nav className={styles.bar} aria-label="Main">
        <a href="#city" className={styles.brand} aria-label="Puff Puff Dev home" onClick={go('city')}>
          <img src="/dp_white.svg" alt="" width="14" height="32" />
          <span>Puff Puff Dev</span>
        </a>
        <ul className={styles.links}>
          {navItems.map(({ label, stop }) => (
            <li key={stop}>
              <a href={`#${stop}`} onClick={go(stop)} aria-current={activeStop === stop || undefined}>
                {label}
              </a>
            </li>
          ))}
        </ul>
        <a href="#contact" className={`cta ${styles.cta}`} onClick={go('contact')}>
          Start a project
        </a>
        <button
          ref={menuButton}
          type="button"
          className={styles.burger}
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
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
