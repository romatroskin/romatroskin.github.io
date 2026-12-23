import { useMemo } from 'react'
import { AdditiveBlending } from 'three'
import { PANEL_SIZE } from '@/film/quads'
import { ScreenAnchor } from '../ScreenAnchor'
import { glowTexture, SHOP_WALL, shopScreenTexture, signTexture } from '../textures'

const PX_PER_UNIT = 115
const WIDTH = PANEL_SIZE.storefront.width / PX_PER_UNIT
const HEIGHT = PANEL_SIZE.storefront.height / PX_PER_UNIT

/** Kumo Ramen's front. Faces the avenue; local +x runs along the wall, to the viewer's right. */
export function Shop({ pinned }: { pinned: boolean }) {
  const glow = useMemo(glowTexture, [])
  const sign = useMemo(signTexture, [])
  const screen = useMemo(shopScreenTexture, [])
  return (
    <group position={[12.4, 0, -60]} rotation-y={-Math.PI / 2}>
      {/* Building */}
      <mesh position={[-1, 5, -3.2]}>
        <boxGeometry args={[25, 10, 6]} />
        <meshBasicMaterial color={SHOP_WALL} />
      </mesh>
      {/* Warm interior seen through the windows left of the screen */}
      {[-10.4, -7.4, -4.9].map((x) => (
        <mesh key={x} position={[x, 2.5, -0.15]}>
          <planeGeometry args={[2.1, 3.2]} />
          <meshBasicMaterial color="#8a3a1e" />
        </mesh>
      ))}
      <mesh position={[-7.6, 2.6, -0.05]}>
        <planeGeometry args={[11, 6]} />
        <meshBasicMaterial map={glow} color="#ff6a3c" transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Awning and name */}
      <mesh position={[-1, 6.05, 0.7]} rotation-x={0.45}>
        <boxGeometry args={[24, 0.14, 2]} />
        <meshBasicMaterial color="#8f1a14" />
      </mesh>
      <mesh position={[0, 7.7, 0.1]}>
        <planeGeometry args={[9, 1.7]} />
        <meshBasicMaterial map={sign} />
      </mesh>
      {/* Lanterns */}
      {[-11.4, -8.9, -6.2, -3.8, 4.1, 6.4].map((x) => (
        <group key={x} position={[x, 5.1, 1.2]}>
          <mesh scale={[1, 1.25, 1]}>
            <sphereGeometry args={[0.36, 16, 12]} />
            <meshBasicMaterial color="#ff4a2e" />
          </mesh>
          <sprite scale={2.6}>
            <spriteMaterial map={glow} color="#ff4a2e" transparent opacity={0.55} blending={AdditiveBlending} depthWrite={false} />
          </sprite>
        </group>
      ))}
      {/* Screen housing */}
      <mesh position={[0, 3.3, -0.12]}>
        <boxGeometry args={[WIDTH + 0.4, HEIGHT + 0.4, 0.2]} />
        <meshBasicMaterial color="#1a1020" />
      </mesh>
      <mesh position={[0, 3.3 - HEIGHT / 2 - 0.3, 0.02]}>
        <boxGeometry args={[WIDTH + 0.4, 0.07, 0.07]} />
        <meshBasicMaterial color="#ff3d9a" />
      </mesh>
      <ScreenAnchor stop="storefront" width={WIDTH} height={HEIGHT} position={[0, 3.3, 0]}>
        <mesh>
          <planeGeometry args={[WIDTH, HEIGHT]} />
          {/* Dimmed, or its glow would wash out the street. Darker still where the demo card sits in front of it. */}
          <meshBasicMaterial map={screen} color={pinned ? '#8a8a8a' : '#4a3a34'} />
        </mesh>
      </ScreenAnchor>
      {/* Light on the wet pavement */}
      <mesh position={[-2, 0.04, 4]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[26, 12]} />
        <meshBasicMaterial map={glow} color="#ff7a48" transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  )
}
