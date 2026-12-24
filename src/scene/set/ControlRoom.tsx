import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, DoubleSide, MathUtils, type Group, type MeshBasicMaterial } from 'three'
import { SCREENS } from '../cityPlan'
import { ScreenAnchor } from '../ScreenAnchor'
import { glowTexture, idleTexture, screenTexture } from '../textures'
import { OpenedDemo } from './OpenedDemo'

const { position, yaw, width, height } = SCREENS['control-room']
const FLOOR = 19.6

/** A deck high inside the tower, with the dashboard projected above its console. */
export function ControlRoom({ pinned }: { pinned: boolean }) {
  const board = useRef<MeshBasicMaterial>(null)
  const rings = useRef<Group>(null)
  const glow = glowTexture()
  useFrame(({ camera }, delta) => {
    // The dashboard opens on the board as the camera arrives; the logo must not shine through it
    board.current!.color.setScalar(pinned ? 0.12 + 0.88 * MathUtils.smoothstep(camera.position.z - position[2], 19, 27) : 1)
    rings.current!.children.forEach((ring, i) => (ring.rotation.z += delta * (i % 2 ? -0.12 : 0.08)))
  })
  return (
    <>
      <mesh position={[0, FLOOR, -217]}>
        <boxGeometry args={[33, 0.4, 16]} />
        <meshBasicMaterial color="#0a1024" />
      </mesh>
      <mesh position={[0, FLOOR + 0.25, -209]}>
        <boxGeometry args={[33, 0.1, 0.1]} />
        <meshBasicMaterial color="#28e7ff" />
      </mesh>
      {/* Projector and its beam */}
      <mesh position={[position[0], FLOOR + 0.7, position[2]]}>
        <boxGeometry args={[4.4, 1, 1.4]} />
        <meshBasicMaterial color="#121c3a" />
      </mesh>
      <mesh position={[position[0], (FLOOR + 1.2 + position[1] - height / 2) / 2, position[2]]}>
        <cylinderGeometry args={[width / 2, 1.8, position[1] - height / 2 - FLOOR - 1.2, 4, 1, true]} />
        <meshBasicMaterial color="#28e7ff" transparent opacity={0.035} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      <ScreenAnchor stop="control-room" width={width} height={height} position={position} rotation={[0, yaw, 0]}>
        <mesh>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial ref={board} map={idleTexture('board')} transparent opacity={0.92} />
        </mesh>
        {!pinned && <OpenedDemo screen="board" size={[width, height]} far={26} near={19} />}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[(side * (width + 0.3)) / 2, 0, 0]}>
            <boxGeometry args={[0.05, height * 0.7, 0.05]} />
            <meshBasicMaterial color="#28e7ff" />
          </mesh>
        ))}
      </ScreenAnchor>
      <sprite position={[position[0], position[1], position[2] - 1.5]} scale={[15, 11, 1]}>
        <spriteMaterial map={glow} color="#1390b8" transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} />
      </sprite>
      <group ref={rings} position={[position[0], position[1], position[2] - 4]}>
        {[5.4, 6.3, 7.6].map((radius) => (
          <mesh key={radius}>
            <ringGeometry args={[radius, radius + 0.06, 64, 1, 0, 4.6]} />
            <meshBasicMaterial color="#28e7ff" transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
          </mesh>
        ))}
      </group>
      {/* Smaller screens around the room */}
      {([['dashboard', -8.6, 26.5, -224], ['shop', -12.6, 25, -219], ['app', 11.5, 25.5, -222]] as const).map(([kind, x, y, z]) => (
        <mesh key={kind} position={[x, y, z]} rotation-y={x < 0 ? 0.35 : -0.35}>
          <planeGeometry args={[3.2, 4.5]} />
          <meshBasicMaterial map={screenTexture(kind)} color="#7fb4d8" transparent opacity={0.75} side={DoubleSide} />
        </mesh>
      ))}
    </>
  )
}
