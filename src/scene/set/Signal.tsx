import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, type Group } from 'three'
import { STOPS } from '@/film/stops'
import { cameraAt } from '../cameraPath'
import { ORDER } from '../lights'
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
    ORDER.at.copy(lights.current!.children[0].position)
    const breathe = Math.sin(clock.elapsedTime * 0.9) * 0.03
    lights.current!.children.forEach((light, i) => {
      const at = filmRef.current! + LEAD + breathe - i * 0.009
      const { eye } = cameraAt(at, 1.6)
      const beyond = Math.max(0, at - (STOPS.length - 1)) // past the last stop it flies on towards the sunrise
      light.position.set(eye.x + beyond * 30, eye.y - 1.1 + beyond * 22, eye.z - beyond * 190)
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
