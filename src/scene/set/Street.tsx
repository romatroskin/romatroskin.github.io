import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import { AdditiveBlending, type Sprite } from 'three'
import { HERO, seeded } from '../cityPlan'
import { glowTexture } from '../textures'

const ROAD = { length: 700, z: -230 }

/** Low shopfronts between the towers and the avenue, each with a lit window. */
function shopfronts() {
  const random = seeded(5)
  return Array.from({ length: 56 }, (_, i) => {
    const side = i % 2 ? 1 : -1
    const z = 58 - Math.floor(i / 2) * 18
    return { side, z, h: 5 + random() * 3, color: ['#1d6f86', '#7d2458', '#3c3490', '#24566e'][Math.floor(random() * 4)] }
  }).filter(({ side, z }) => {
    const hero = z < HERO.front + 12 && z > HERO.back - 12
    const kumo = side === 1 && z < -48 && z > -74 // the ramen shop stands here
    return !hero && !kumo
  })
}

function Steam({ position, delay }: { position: [number, number, number]; delay: number }) {
  const sprite = useRef<Sprite>(null)
  const map = useMemo(glowTexture, [])
  useFrame(({ clock }) => {
    const life = ((clock.elapsedTime + delay) % 7) / 7
    sprite.current!.position.set(position[0] + life * 0.8, position[1] + life * 5, position[2])
    sprite.current!.scale.setScalar(2 + life * 6)
    sprite.current!.material.opacity = Math.sin(life * Math.PI) * 0.1
  })
  return (
    <sprite ref={sprite}>
      <spriteMaterial map={map} color="#9fb4e8" transparent depthWrite={false} opacity={0} />
    </sprite>
  )
}

const VENTS: [number, number, number][] = [[8, 0, -50], [-9, 0, -72], [6, 0, -106], [-6, 0, -300], [7, 0, -318]]

export function Street({ reflections }: { reflections: boolean }) {
  const shops = useMemo(shopfronts, [])
  const glow = useMemo(glowTexture, [])
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, ROAD.z]}>
        <planeGeometry args={[reflections ? 60 : 600, ROAD.length]} />
        {reflections ? (
          <MeshReflectorMaterial
            resolution={512}
            blur={[220, 60]}
            mixBlur={1.2}
            mixStrength={1.5}
            mixContrast={1.1}
            mirror={0.97}
            color="#aebdf0"
            metalness={0}
            roughness={1}
          />
        ) : (
          <meshBasicMaterial color="#080b19" />
        )}
      </mesh>
      {shops.map(({ side, z, h, color }) => (
        <group key={`${side}${z}`} position={[side * 15.5, 0, z]}>
          <mesh position-y={h / 2}>
            <boxGeometry args={[5, h, 15]} />
            <meshBasicMaterial color="#0b1024" />
          </mesh>
          <mesh position={[side * -2.55, 1.9, 0]} rotation-y={side * -Math.PI / 2}>
            <planeGeometry args={[12, 2.6]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh position={[side * -2.7, h - 0.6, 0]}>
            <boxGeometry args={[0.12, 0.14, 13]} />
            <meshBasicMaterial color={side * z > 0 ? '#ff3d9a' : '#28e7ff'} />
          </mesh>
          {/* Light spilling onto the wet road. */}
          <mesh position={[side * -6, 0.03, 0]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[14, 20]} />
            <meshBasicMaterial map={glow} color={color} transparent opacity={0.35} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ))}
      {VENTS.map((position, i) => (
        <Steam key={i} position={position} delay={i * 1.9} />
      ))}
    </>
  )
}
