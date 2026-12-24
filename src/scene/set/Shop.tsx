import { useEffect, useMemo, useState } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry, MeshBasicMaterial } from 'three'
import { SCREENS } from '../cityPlan'
import plan from '../kumo.json'
import { shopMaterial } from '../relief'
import { ScreenAnchor } from '../ScreenAnchor'
import { glowTexture, kumoTexture, SHOP_WALL } from '../textures'

const { position, yaw, width: WIDTH, height: HEIGHT } = SCREENS.storefront
const LANTERNS = [-11.4, -8.9, -6.2, -3.8, 4.1, 6.4, 9]
const WINDOWS = [-10.4, -7.4, -4.9]

type Part = keyof typeof plan.parts
let loading: Promise<Record<Part, BufferGeometry>> | undefined

/** The shop's shape, saved by render/bake.py: packed positions, then picture places, then triangles. */
function loadShape() {
  loading ??= fetch('/city/kumo/shop.bin')
    .then((answer) => (answer.ok ? answer.arrayBuffer() : Promise.reject(new Error(`shop ${answer.status}`))))
    .then((data) => {
      let at = 0
      const take = (count: number) => {
        const part = new Uint16Array(data, at, count)
        at += count * 2
        return part
      }
      const read = (part: Part) => {
        const { verts, index } = plan.parts[part]
        const g = new BufferGeometry()
        const packed = take(verts * 4)
        const places = new Float32Array(verts * 3)
        for (let i = 0; i < verts * 3; i++) {
          const axis = i % 3
          places[i] = plan.min[axis] + (packed[Math.floor(i / 3) * 4 + axis] / 65535) * (plan.max[axis] - plan.min[axis])
        }
        g.setAttribute('position', new BufferAttribute(places, 3))
        g.setAttribute('uv', new BufferAttribute(take(verts * 2), 2, true))
        g.setIndex(new BufferAttribute(take(index), 1))
        at = Math.ceil(at / 4) * 4
        g.computeBoundingSphere()
        return g
      }
      return { front: read('front'), room: read('room') }
    })
  loading.catch(() => (loading = undefined))
  return loading
}

/** Kumo Ramen, modeled and lit in Blender. Faces the avenue; local +x runs along the wall, to the viewer's right. */
export function Shop({ pinned, mirrored, fine }: { pinned: boolean; mirrored: boolean; fine: boolean }) {
  const [shape, setShape] = useState<Record<Part, BufferGeometry>>()
  useEffect(() => {
    let here = true
    loadShape().then((loaded) => here && setShape(loaded), () => {}) // without it the plain wall stays
    return () => {
      here = false
    }
  }, [])
  const [size] = useState(fine ? '' : '-small') // chosen once, so a drop in quality never loads the pictures twice
  const look = useMemo(() => {
    const front = kumoTexture(`front${size}.webp`)
    const room = kumoTexture(`room${size}.webp`)
    return {
      front: shopMaterial(front, kumoTexture(`relief${size}.avif`), yaw),
      room: new MeshBasicMaterial({ map: room }),
      frontTwin: new MeshBasicMaterial({ map: front, color: '#9a9aa8', side: 2 }),
      roomTwin: new MeshBasicMaterial({ map: room, color: '#9a9aa8', side: 2 }),
    }
  }, [size])
  useEffect(() => () => Object.values(look).forEach((material) => material.dispose()), [look])
  const glow = useMemo(glowTexture, [])
  const screen = kumoTexture('menu.webp')
  return (
    <group position={[position[0], 0, position[2]]} rotation-y={yaw}>
      {shape ? (
        <>
          <mesh geometry={shape.front} material={look.front} />
          <mesh geometry={shape.room} material={look.room} />
          {/* Phones cannot afford real reflections: a dark twin hangs upside down under the see-through road */}
          {mirrored && (
            <group scale-y={-1}>
              <mesh geometry={shape.front} material={look.frontTwin} />
              <mesh geometry={shape.room} material={look.roomTwin} />
            </group>
          )}
        </>
      ) : (
        <mesh position={[-1, 5, -3.2]}>
          <boxGeometry args={[25, 10, 6]} />
          <meshBasicMaterial color={SHOP_WALL} />
        </mesh>
      )}
      {/* The street, faintly, in the window glass */}
      {WINDOWS.map((x) => (
        <mesh key={x} position={[x, 2.55, -0.1]}>
          <planeGeometry args={[2.1, 3.2]} />
          <meshBasicMaterial map={glow} color="#5f86c8" transparent opacity={0.1} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {/* Air glowing around the lanterns and the name */}
      {LANTERNS.map((x) => (
        <sprite key={x} position={[x, 4.78, 1.4]} scale={2.4}>
          <spriteMaterial map={glow} color="#ff4a2e" transparent opacity={0.4} blending={AdditiveBlending} depthWrite={false} />
        </sprite>
      ))}
      <mesh position={[0, 7.75, 0.35]}>
        <planeGeometry args={[13, 4.6]} />
        <meshBasicMaterial map={glow} color="#ff4f5e" transparent opacity={0.22} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <ScreenAnchor stop="storefront" width={WIDTH} height={HEIGHT} position={[0, position[1], 0.17]}>
        <mesh>
          <planeGeometry args={[WIDTH, HEIGHT]} />
          {/* Dimmed, or its glow would wash out the street. Darker still where the demo card sits in front of it. */}
          <meshBasicMaterial map={screen} color={pinned ? '#8a8a8a' : '#4a3a34'} />
        </mesh>
      </ScreenAnchor>
    </group>
  )
}
