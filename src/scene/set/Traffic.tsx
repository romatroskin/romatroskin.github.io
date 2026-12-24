import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, type Group } from 'three'
import { seeded } from '../cityPlan'
import { glowTexture } from '../textures'

const FROM = 64
const TO = -136 // they turn off before the tower
const LANE = 5.4

/** A few cars, mostly headlights and wet reflections, on the avenue before the tower. */
export function Traffic({ count }: { count: number }) {
  const group = useRef<Group>(null)
  const glow = glowTexture()
  const cars = useMemo(() => {
    const random = seeded(77)
    return Array.from({ length: count }, (_, i) => ({ away: i % 2 === 0, speed: 9 + random() * 7, start: random() * (FROM - TO), color: ['#10131f', '#1b1020', '#0d1a22'][i % 3] }))
  }, [count])
  useFrame(({ clock }) => {
    group.current!.children.forEach((car, i) => {
      const { away, speed, start } = cars[i]
      const gone = (start + clock.elapsedTime * speed) % (FROM - TO)
      car.position.z = away ? FROM - gone : TO + gone
      // Shrinks out of sight at both ends instead of popping
      car.scale.setScalar(Math.min(1, gone / 12, (FROM - TO - gone) / 12))
    })
  })
  return (
    <group ref={group}>
      {cars.map(({ away, color }, i) => (
        <group key={i} position={[away ? LANE : -LANE, 0, 0]} rotation-y={away ? 0 : Math.PI}>
          <mesh position-y={0.52}>
            <boxGeometry args={[1.8, 0.5, 4.3]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh position={[0, 0.95, 0.25]}>
            <boxGeometry args={[1.5, 0.42, 2.1]} />
            <meshBasicMaterial color="#0a1522" />
          </mesh>
          <mesh position={[0, 0.6, 2.17]}>
            <boxGeometry args={[1.6, 0.07, 0.04]} />
            <meshBasicMaterial color="#ff2438" />
          </mesh>
          {[-0.66, 0.66].map((x) => (
            <mesh key={x} position={[x, 0.55, -2.17]}>
              <boxGeometry args={[0.34, 0.1, 0.04]} />
              <meshBasicMaterial color="#eef4ff" />
            </mesh>
          ))}
          <sprite position={[0, 0.6, 2.4]} scale={[3.4, 1.8, 1]}>
            <spriteMaterial map={glow} color="#ff2438" transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} />
          </sprite>
          <mesh position={[0, 0.05, -6]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[4.4, 11]} />
            <meshBasicMaterial map={glow} color="#cfe0ff" transparent opacity={0.4} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
