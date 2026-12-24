import { useEffect, useState } from 'react'

// Below this the pinned demo would shrink its buttons under 44px.
const ROOMY = '(min-width: 1100px) and (min-height: 640px)'

/** Whether the window has room for demos on their 3D screens. */
export function useRoomy() {
  const [roomy, setRoomy] = useState(false)
  useEffect(() => {
    const query = window.matchMedia(ROOMY)
    const update = () => setRoomy(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return roomy
}
