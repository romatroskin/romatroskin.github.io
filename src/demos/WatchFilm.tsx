import { useEffect, useRef } from 'react'
import { useExperience } from '@/experience/ExperienceContext'
import { useText } from '@/text/TextContext'
import { DemoFrame } from './DemoFrame'
import { FRAMES, frameAt, nearest } from './watchFrames'
import styles from './demos.module.css'

const WIDE = 900 // where stops become sticky

/** How far the visitor has scrolled through this stop, from 0 to 1. */
function progressOf(section: Element, picture: Element) {
  const view = window.innerHeight
  if (window.innerWidth >= WIDE) {
    const { top, height } = section.getBoundingClientRect()
    return -top / Math.max(1, height - view)
  }
  const { top, height } = picture.getBoundingClientRect()
  return (0.85 - (top + height / 2) / view) / 0.5
}

/** Our own product film. Scrolling takes the watch apart and puts it back together. */
export function WatchFilm() {
  const { watch } = useText()
  const { experience } = useExperience()
  const canvas = useRef<HTMLCanvasElement>(null)
  const moving = experience !== 'still'

  useEffect(() => {
    const el = canvas.current!
    const section = el.closest('section')
    if (!moving || !section || typeof createImageBitmap === 'undefined') return
    const context = el.getContext('2d')
    if (!context) return
    const every = experience === 'lite' ? 2 : 1 // phones have less memory
    let stop: (() => void) | undefined

    const play = () => {
      const pictures: (ImageBitmap | undefined)[] = Array.from({ length: FRAMES })
      let alive = true
      let frame = 0
      let shown = frameAt(progressOf(section, el))
      let drawn: ImageBitmap | undefined
      const draw = () => {
        const goal = frameAt(progressOf(section, el))
        shown += (goal - shown) * 0.2
        const settled = Math.abs(goal - shown) < 0.05
        const picture = nearest(pictures, shown)
        if (picture && picture !== drawn) {
          context.drawImage(picture, 0, 0, el.width, el.height)
          drawn = picture
        }
        frame = settled ? 0 : requestAnimationFrame(draw)
      }
      const wake = () => { frame ||= requestAnimationFrame(draw) }
      const load = async (i: number) => {
        try {
          const answer = await fetch(`/watch/${i}.avif`)
          const picture = await createImageBitmap(await answer.blob())
          if (!alive) return picture.close()
          pictures[i] = picture
          wake()
        } catch {
          // The photo underneath stays, so nothing is missing.
        }
      }
      for (let i = 0; i < FRAMES; i += every) void load(i)
      window.addEventListener('scroll', wake, { passive: true })
      return () => {
        alive = false
        cancelAnimationFrame(frame)
        window.removeEventListener('scroll', wake)
        pictures.forEach((picture) => picture?.close())
      }
    }

    // Loads one screen ahead and gives the memory back once the visitor has moved on.
    const observer = new IntersectionObserver(
      ([entry]) => {
        stop?.()
        stop = entry.isIntersecting ? play() : undefined
      },
      { rootMargin: '100% 0px' },
    )
    observer.observe(section)
    return () => {
      observer.disconnect()
      stop?.()
    }
  }, [moving, experience])

  return (
    <DemoFrame name={watch.name} className={styles.watch}>
      <img src={moving ? '/watch/closed.webp' : '/watch/open.webp'} alt={watch.alt} width="960" height="600" loading="lazy" />
      <canvas ref={canvas} width="960" height="600" aria-hidden="true" />
    </DemoFrame>
  )
}
