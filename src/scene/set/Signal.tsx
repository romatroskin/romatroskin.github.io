import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, type Group } from 'three'
import { cameraAt } from '../cameraPath'
import { glowTexture } from '../textures'

const LEAD = 0.42 // how far along the film the order runs ahead of the camera
const TRAIL = 14
const AMBER = new Color('#ffb347')
const BLOOMING = AMBER.clone().multiplyScalar(1.9) // without bloom this would clip to yellow

/** The order: an amber light that flies the route just ahead of the visitor. */
export function Signal({ filmRef, bloom }: { filmRef: RefObject<number>; bloom: boolean }) {
  const lights = useRef<Group>(null)
  const map = useMemo(glowTexture, [])
  useFrame(({ clock }) => {
    const breathe = Math.sin(clock.elapsedTime * 0.9) * 0.03
    lights.current!.children.forEach((light, i) => {
      const { eye } = cameraAt(filmRef.current! + LEAD + breathe - i * 0.009, 1.6)
      light.position.set(eye.x, eye.y - 1.1, eye.z)
    })
  })
  return (
    <group ref={lights}>
      {Array.from({ length: TRAIL }, (_, i) => (
        <sprite key={i} scale={i ? 1.5 * (1 - i / TRAIL) + 0.2 : 4.6}>
          <spriteMaterial map={map} color={bloom ? BLOOMING : AMBER} transparent opacity={i ? 0.7 * (1 - i / TRAIL) : 1} blending={AdditiveBlending} depthWrite={false} fog={false} />
        </sprite>
      ))}
    </group>
  )
}
