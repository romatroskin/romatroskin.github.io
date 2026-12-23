import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, type Group, type MeshBasicMaterial } from 'three'
import { labelTexture, rackTexture } from '../textures'

/** The route the order takes, on alternate sides of the aisle. */
const NODES: { name: string; x: number; z: number }[] = [
  { name: 'WEBSITE', x: -6.6, z: -174 },
  { name: 'API', x: 6.6, z: -179 },
  { name: 'PAYMENT', x: -6.6, z: -185 },
  { name: 'DATABASE', x: 6.6, z: -191 },
  { name: 'KITCHEN', x: -6.6, z: -198 },
]
const BACK_ROWS = [-158, -166, -174, -182, -190, -198]
const STEP = 0.6 // seconds per node, the same pace as the list on the page
const LOOP = 4.5
const CYAN = new Color('#28e7ff')
const AMBER = new Color('#ffb347')

export function ServerHall() {
  const nodes = useRef<Group>(null)
  const map = rackTexture()

  useFrame(({ clock }) => {
    const time = clock.elapsedTime % LOOP
    nodes.current!.children.forEach((node, i) => {
      const since = time - i * STEP
      const lit = since > 0 ? Math.max(0.25, 1 - since * 0.45) : 0.05
      node.traverse((part) => {
        if (part.name === 'light') ((part as unknown as { material: MeshBasicMaterial }).material).color.copy(CYAN).multiplyScalar(0.6).lerp(AMBER, lit)
      })
    })
  })

  return (
    <>
      {BACK_ROWS.flatMap((z) =>
        [-1, 1].map((side) => (
          <mesh key={`${side}${z}`} position={[side * 13, 6.5, z]}>
            <boxGeometry args={[5, 13, 5.4]} />
            <meshBasicMaterial map={map} color="#8fa3d8" />
          </mesh>
        )),
      )}
      <group ref={nodes}>
        {NODES.map(({ name, x, z }) => (
          <group key={name} position={[x, 0, z]}>
            <mesh position-y={4.5}>
              <boxGeometry args={[3.8, 9, 3]} />
              <meshBasicMaterial map={map} />
            </mesh>
            {[-1.95, 1.95].map((edge) => (
              <mesh key={edge} name="light" position={[edge, 4.5, 1.55]}>
                <boxGeometry args={[0.12, 9, 0.12]} />
                <meshBasicMaterial />
              </mesh>
            ))}
            <mesh name="light" position={[0, 10, 1.5]}>
              <planeGeometry args={[4.8, 0.9]} />
              <meshBasicMaterial map={labelTexture(name)} transparent blending={AdditiveBlending} depthWrite={false} fog={false} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Light strips leading the eye down the hall */}
      {[-9.6, 9.6].map((x) => (
        <mesh key={x} position={[x, 14.5, -178]}>
          <boxGeometry args={[0.16, 0.16, 54]} />
          <meshBasicMaterial color="#7a5cff" />
        </mesh>
      ))}
    </>
  )
}
