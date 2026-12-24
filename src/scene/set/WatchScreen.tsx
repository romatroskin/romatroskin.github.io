import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, MathUtils, SRGBColorSpace, TextureLoader, type MeshBasicMaterial } from 'three'
import { stopIndex } from '@/film/stops'
import { SCREENS, SETBACK } from '../cityPlan'
import { ScreenAnchor } from '../ScreenAnchor'
import { glowTexture } from '../textures'

const { position, yaw, width, height } = SCREENS.watch
const [x, y, z] = position
const STOP = stopIndex('watch')
const TOP = y + height / 2
const BOTTOM = y - height / 2

const picture = (name: string) => {
  const texture = new TextureLoader().load(`/watch/${name}.webp`)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** A giant screen hung between the towers, playing our watch film. */
export function WatchScreen({ filmRef }: { filmRef: RefObject<number> }) {
  const face = useRef<MeshBasicMaterial>(null)
  const [closed, open] = useMemo(() => [picture('closed'), picture('open')], [])
  const glow = glowTexture()
  useFrame(() => {
    const past = filmRef.current! - STOP
    face.current!.map = past > 0 ? open : closed
    // At the stop the film plays on the page itself, so the screen behind it goes dark.
    face.current!.color.setScalar(0.04 + 0.96 * MathUtils.smoothstep(Math.abs(past), 0.08, 0.28))
  })
  return (
    <>
      <sprite position={[x, y, z - 1.5]} scale={[width * 1.9, height * 2.2, 1]}>
        <spriteMaterial map={glow} color="#2f6bff" transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} />
      </sprite>
      <mesh position={[x, y, z - 0.4]}>
        <boxGeometry args={[width + 0.5, height + 0.5, 0.6]} />
        <meshBasicMaterial color="#0a0e20" />
      </mesh>
      {/* Beams that carry it across the avenue, from tower to tower. */}
      {[TOP - 0.6, BOTTOM + 0.6].map((at) => (
        <mesh key={at} position={[0, at, z - 0.9]}>
          <boxGeometry args={[SETBACK * 2 + 2, 0.35, 0.35]} />
          <meshBasicMaterial color="#1a2036" />
        </mesh>
      ))}
      {[TOP + 0.3, BOTTOM - 0.3].map((at) => (
        <mesh key={at} position={[x, at, z]}>
          <boxGeometry args={[width + 0.5, 0.12, 0.12]} />
          <meshBasicMaterial color="#28e7ff" toneMapped={false} />
        </mesh>
      ))}
      <ScreenAnchor stop="watch" width={width} height={height} position={position} rotation={[0, yaw, 0]}>
        <mesh>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial ref={face} map={closed} />
        </mesh>
      </ScreenAnchor>
    </>
  )
}
