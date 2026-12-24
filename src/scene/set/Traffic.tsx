import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, MeshBasicMaterial, type Group } from 'three'
import { seeded } from '../cityPlan'
import plan from '../neighbors.json'
import { useShapes } from '../shape'
import { glowTexture, streetTexture } from '../textures'

const FROM = 64
const TO = -136 // they turn off before the tower
const LANE = 5.4
const PAINT = ['#8f96ad', '#c79aa6', '#7fa3b0', '#ffffff']

/** A few cars, mostly headlights and wet reflections, on the avenue before the tower. */
export function Traffic({ count, mirrored, fine }: { count: number; mirrored: boolean; fine: boolean }) {
  const group = useRef<Group>(null)
  const glow = glowTexture()
  const [size] = useState(fine ? '' : '-small')
  const shapes = useShapes('/city/street/shops.bin', plan, streetTexture(`front${size}.webp`))
  const [paint, twin] = useMemo(() => {
    const map = streetTexture(`front${size}.webp`)
    return [PAINT.map((color) => new MeshBasicMaterial({ map, color })), new MeshBasicMaterial({ map, color: '#6a6a78', side: 2 })] as const
  }, [size])
  useEffect(() => () => [...paint, twin].forEach((material) => material.dispose()), [paint, twin])
  const cars = useMemo(() => {
    const random = seeded(77)
    return Array.from({ length: count }, (_, i) => ({ away: i % 2 === 0, speed: 9 + random() * 7, start: random() * (FROM - TO)}))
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
      {cars.map(({ away }, i) => (
        <group key={i} position={[away ? LANE : -LANE, 0, 0]} rotation-y={away ? 0 : Math.PI}>
          {shapes && (
            <>
              <mesh geometry={shapes['CAR-front']} material={paint[i % paint.length]} rotation-y={Math.PI} />
              {mirrored && <mesh geometry={shapes['CAR-front']} material={twin} rotation-y={Math.PI} scale-y={-1} />}
              {/* The dark patch every car has under it */}
              <mesh position-y={0.04} rotation-x={-Math.PI / 2}>
                <planeGeometry args={[2.7, 5.4]} />
                <meshBasicMaterial map={glow} color="#000000" transparent opacity={0.9} depthWrite={false} />
              </mesh>
            </>
          )}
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
