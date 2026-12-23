import { useEffect, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Vector2, type PerspectiveCamera } from 'three'
import { cameraAt } from './cameraPath'

interface CameraRigProps {
  positionRef: RefObject<number>
  /** Receives the smoothed position the camera is really at. */
  filmRef: { current: number }
  parallax: boolean
}

export function CameraRig({ positionRef, filmRef, parallax }: CameraRigProps) {
  const pointer = useRef(new Vector2())
  const lean = useRef(new Vector2())

  useEffect(() => {
    if (!parallax) return
    // The canvas sits behind the page, so it never receives pointer events itself.
    const follow = (event: PointerEvent) =>
      pointer.current.set((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2)
    window.addEventListener('pointermove', follow, { passive: true })
    return () => window.removeEventListener('pointermove', follow)
  }, [parallax])

  useFrame(({ camera, clock, size }, delta) => {
    const goal = positionRef.current!
    const dt = Math.min(delta, 0.1)
    // Long jumps happen behind the fade, so the camera is simply placed there.
    filmRef.current = Math.abs(goal - filmRef.current) > 1.2 ? goal : MathUtils.damp(filmRef.current, goal, 5, dt)
    lean.current.lerp(pointer.current, 1 - Math.exp(-3 * dt))

    const { eye, target, fov } = cameraAt(filmRef.current, size.width / size.height)
    const opening = Math.max(0, 1 - filmRef.current * 2.5)
    const glide = Math.sin(clock.elapsedTime * 0.12)
    camera.position.set(
      eye.x + lean.current.x * 0.3 + Math.sin(clock.elapsedTime * 0.09) * 1.5 * opening,
      eye.y + lean.current.y * 0.3,
      eye.z - (glide * 6 + 6) * opening,
    )
    camera.lookAt(target)
    const lens = camera as PerspectiveCamera
    if (lens.fov !== fov) {
      lens.fov = fov
      lens.updateProjectionMatrix()
    }
    camera.updateMatrixWorld() // the pinned screens measure against this frame's camera
  }, -1)
  return null
}
