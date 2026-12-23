import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { detectEnvironment, type Experience } from './chooseExperience'

interface DiagnosticsProps {
  experience: Experience
  live: boolean
  failures: string[]
}

/** With ?fps in the address, says which version is running and why. For testing on real devices. */
export function Diagnostics({ experience, live, failures }: DiagnosticsProps) {
  const [environment, setEnvironment] = useState('')
  useEffect(() => {
    if (location.search.includes('fps')) setEnvironment(JSON.stringify(detectEnvironment()).replace(/["{}]/g, ''))
  }, [])
  if (!environment) return null
  return createPortal(
    <output style={{ position: 'fixed', left: 8, right: 8, bottom: 40, zIndex: 30, padding: '4px 8px', background: '#000', color: '#fff', font: '12px monospace', overflowWrap: 'anywhere' }}>
      {experience} {live ? 'live' : 'not live'} | {environment} | failures: {failures.join('; ') || 'none'}
    </output>,
    document.body,
  )
}
