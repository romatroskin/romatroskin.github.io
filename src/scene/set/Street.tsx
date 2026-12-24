import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import { AdditiveBlending, CatmullRomCurve3, DoubleSide, TubeGeometry, Vector3, type Mesh, type Sprite } from 'three'
import { SCREEN_LIGHT } from '../billboards'
import { CLOUD_BASE, HERO } from '../cityPlan'
import { STREET_LAMPS_LITE } from '../lights'
import { wetMaterial } from '../relief'
import { shopfronts } from '../shopfronts'
import { bladeTexture, glowTexture, puddleTexture, shopfrontTexture, type ShopKind } from '../textures'
import { Neighbors } from './Neighbors'

const ROAD = { length: 700, z: -230 }

const WINDOW_LIGHT: Record<ShopKind, string | undefined> = { COFFEE: '#ff9a4a', BOOKS: '#ffa55c', REPAIR: '#4fb4dc', LAUNDRY: '#9cc4e0', FLOWERS: '#ff8f68', CLOSED: undefined }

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

const CABLES: [z: number, y: number][] = [[-84, 11.5], [-96, 12.4], [-109, 11.8], [-121, 13], [-134, 12.2]]
const sag = (x: number) => (x / 18) ** 2 * 2.2 - 2.2

/** `near`: the camera is still on this stretch, so the road and paving get their relief and glints. */
export function Street({ reflections, near, fine }: { reflections: boolean; near: boolean; fine: boolean }) {
  const [road, paving] = useMemo(() => (['road', 'paving'] as const).map((kind) => wetMaterial(kind, reflections ? undefined : STREET_LAMPS_LITE)), [reflections])
  // The tower stands across the avenue, so only the shops on the camera's side of it are drawn
  const shops = useMemo(() => shopfronts().filter(({ z }) => z > HERO.front === near), [near])
  // Gone once the camera is in the cloud, or its far end shows through the gaps at sunrise
  const ground = useRef<Mesh>(null)
  useFrame(({ camera }) => { ground.current!.visible = camera.position.y < CLOUD_BASE })
  const puddles = useMemo(puddleTexture, [])
  const glow = useMemo(glowTexture, [])
  const cable = useMemo(() => {
    const line = new CatmullRomCurve3([-18, -9, 0, 9, 18].map((x) => new Vector3(x, sag(x), 0)))
    return new TubeGeometry(line, 24, 0.035, 5)
  }, [])
  return (
    <>
      <mesh ref={ground} rotation-x={-Math.PI / 2} position={[0, 0, ROAD.z]}>
        <planeGeometry args={[reflections ? 60 : 600, ROAD.length]} />
        {reflections ? (
          <MeshReflectorMaterial
            resolution={768}
            blur={[160, 170]}
            roughnessMap={puddles}
            mixBlur={1.6}
            mixStrength={1.5}
            mixContrast={1.1}
            mirror={0.97}
            color="#aebdf0"
            metalness={0}
            roughness={1}
          />
        ) : (
          <meshBasicMaterial color="#080b19" transparent opacity={0.8} />
        )}
      </mesh>
      {near && (
        <>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, -52]} material={road} renderOrder={1}>
            <planeGeometry args={[19.2, 194]} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh rotation-x={-Math.PI / 2} position={[side * 11.3, 0.14, -52]} material={paving} renderOrder={1}>
                <planeGeometry args={[3.4, 194]} />
              </mesh>
              {/* The curb */}
              <mesh position={[side * 9.6, 0.07, -52]}>
                <boxGeometry args={[0.16, 0.15, 194]} />
                <meshBasicMaterial color="#171a28" />
              </mesh>
            </group>
          ))}
        </>
      )}
      <Neighbors fronts={shops} mirrored={!reflections} fine={fine}>
        {shops.map(({ side, z, h, kind }) => (
          <group key={`${side}${z}`} position={[side * 15.5, 0, z]}>
            <mesh position-y={h / 2}>
              <boxGeometry args={[5, h, 15]} />
              <meshBasicMaterial color="#0b1024" />
            </mesh>
            <mesh position={[side * -2.55, 2.5, 0]} rotation-y={side * -Math.PI / 2}>
              <planeGeometry args={[15, 5]} />
              <meshBasicMaterial map={shopfrontTexture(kind)} />
            </mesh>
            {/* Phones cannot afford real reflections: a dark twin hangs upside down under the see-through road */}
            {!reflections && (
              <mesh position={[side * -2.55, -2.5, 0]} rotation-y={side * -Math.PI / 2} scale-y={-1}>
                <planeGeometry args={[15, 5]} />
                <meshBasicMaterial map={shopfrontTexture(kind)} side={DoubleSide} />
              </mesh>
            )}
            {/* A canopy, and a sign that sticks out over the pavement */}
            <mesh position={[side * -3.1, 3.66, 0]}>
              <boxGeometry args={[1.1, 0.1, 14.4]} />
              <meshBasicMaterial color="#070a16" />
            </mesh>
            {kind !== 'CLOSED' && (
              <mesh position={[side * -3.4, 5.6, 6.2]}>
                <boxGeometry args={[0.8, 3.7, 0.22]} />
                <meshBasicMaterial map={bladeTexture(kind)} />
              </mesh>
            )}
            {/* On the roof */}
            <mesh position={[side * -0.6, h + 0.5, -3]}>
              <boxGeometry args={[1.8, 1, 2.6]} />
              <meshBasicMaterial color="#0e1428" />
            </mesh>
            <mesh position={[side * -2.7, h - 0.6, 0]}>
              <boxGeometry args={[0.12, 0.14, 13]} />
              <meshBasicMaterial color={side * z > 0 ? '#ff3d9a' : '#28e7ff'} />
            </mesh>
          </group>
        ))}
      </Neighbors>
      {/* Light from the windows, on the wet road and close by on the paving */}
      {shops.map(({ side, z, kind }) => {
        const color = WINDOW_LIGHT[kind]
        return color && (
          <group key={`${side}${z}`} position={[side * 11.3, 0, z - side * 1.9]} rotation-x={-Math.PI / 2}>
            <mesh position={[side * -2, 0, 0.03]}>
              <planeGeometry args={[14, 20]} />
              <meshBasicMaterial map={glow} color={color} transparent opacity={0.22} blending={AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[side * 0.6, 0, 0.17]} renderOrder={2}>
              <planeGeometry args={[4.6, 13]} />
              <meshBasicMaterial map={glow} color={color} transparent opacity={0.42} blending={AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
        )
      })}
      {/* Without a mirror, the big screens leave long streaks of their color on the wet road */}
      {!reflections && SCREEN_LIGHT.filter(({ x, z }) => x && z > HERO.front === near).map(({ x, z, h, color }) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[x * 0.42, 0.05, z + 7]}>
          <planeGeometry args={[h * 0.8, 46]} />
          <meshBasicMaterial map={glow} color={color} transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {/* Cables over the avenue, with small lamps */}
      {CABLES.map(([z, y]) => (
        <group key={z} position={[0, y, z]}>
          <mesh geometry={cable}>
            <meshBasicMaterial color="#05070f" />
          </mesh>
          {[-9, -4.5, 0, 4.5, 9].map((x) => (
            <mesh key={x} position={[x, sag(x) - 0.22, 0]}>
              <sphereGeometry args={[0.07, 10, 8]} />
              <meshBasicMaterial color="#ffe9d6" />
            </mesh>
          ))}
        </group>
      ))}
      {VENTS.map((position, i) => (
        <Steam key={i} position={position} delay={i * 1.9} />
      ))}
    </>
  )
}
