import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { AdditiveBlending, Color, type Sprite } from 'three'
import { useOrder } from '@/order/OrderContext'
import { SCREENS } from '../cityPlan'
import { ScreenAnchor } from '../ScreenAnchor'
import { glowTexture, idleTexture } from '../textures'
import { OpenedDemo } from './OpenedDemo'

const { position, yaw, width, height } = SCREENS.phone

/** The customer's phone, standing in the rain. It lights the street amber when the order is ready. */
export function RainPhone({ pinned }: { pinned: boolean }) {
  const { order } = useOrder()
  const halo = useRef<Sprite>(null)
  const map = glowTexture()
  const goal = useMemo(() => new Color(order.status === 'ready' ? '#ffb347' : '#5a6cff'), [order.status])

  useFrame(({ clock }, delta) => {
    const { material } = halo.current!
    material.color.lerp(goal, 1 - Math.exp(-3 * delta))
    material.opacity = 0.6 + Math.sin(clock.elapsedTime * 1.6) * 0.1
  })

  return (
    <>
      <sprite ref={halo} position={[position[0], position[1], position[2] - 0.8]} scale={[8.5, 9.5, 1]}>
        <spriteMaterial map={map} transparent blending={AdditiveBlending} depthWrite={false} />
      </sprite>
      <RoundedBox args={[width - 0.06, height - 0.12, 0.22]} radius={0.1} position={[position[0], position[1], position[2] - 0.14]}>
        <meshBasicMaterial color="#1a2036" />
      </RoundedBox>
      <ScreenAnchor stop="phone" width={width} height={height} position={position} rotation={[0, yaw, 0]}>
        <mesh>
          <planeGeometry args={[width * 0.94, height * 0.96]} />
          <meshBasicMaterial map={idleTexture('phone')} color={pinned ? '#d8d8e4' : '#ffffff'} />
        </mesh>
        {!pinned && <OpenedDemo screen="phone" size={[width, height]} far={24} near={15} />}
      </ScreenAnchor>
      {[1.7, 2.5, 3.6].map((radius) => (
        <mesh key={radius} position={[position[0], 0.05, position[2]]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[radius, radius + 0.04, 64]} />
          <meshBasicMaterial color="#5a6cff" transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </>
  )
}
