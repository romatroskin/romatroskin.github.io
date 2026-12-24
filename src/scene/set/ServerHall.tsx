import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, MeshBasicMaterial, Object3D, type BufferGeometry, type Group, type InstancedMesh, type WebGLProgramParametersWithUniforms } from 'three'
import { useText } from '@/text/TextContext'
import { HERO } from '../cityPlan'
import plan from '../hall.json'
import { useShapes } from '../shape'
import { bakedTexture, labelTexture } from '../textures'

/** The route the order takes, on alternate sides of the aisle. */
const NODES: { x: number; z: number }[] = [
  { x: -6.6, z: -174 },
  { x: 6.6, z: -179 },
  { x: -6.6, z: -185 },
  { x: 6.6, z: -191 },
  { x: -6.6, z: -198 },
]
const STEP = 0.6 // seconds per node, the same pace as the list on the page
const LOOP = 4.5
const CYAN = new Color('#28e7ff')
const AMBER = new Color('#ffb347')

type Spot = [x: number, y: number, z: number, yaw: number, wide?: number]
/** Ten bays from the door to the way out, each stretched a little to fill the length. */
const STRETCH = 8.9 / 8.4
const PIECES = Array.from({ length: 10 }, (_, i) => -154.95 - i * 8.9)
const SIDES = [-1, 1]
const place = new Object3D()

const SPOTS: Record<'BAY' | 'PANEL' | 'NODE' | 'FLOOR', Spot[]> = {
  BAY: PIECES.flatMap((z) => SIDES.map((side): Spot => [side * 11.2, 0, z, (side * -Math.PI) / 2, STRETCH])),
  PANEL: [
    ...PIECES.flatMap((z) => SIDES.flatMap((side) => [13.2, 27.2, 41.2, 55.2].map((y): Spot => [side * 15.9, y, z, (side * -Math.PI) / 2, STRETCH]))),
    // The wall over the way out
    ...[38, 52, 66].flatMap((y) => [-12.6, -4.2, 4.2, 12.6].map((x): Spot => [x, y, HERO.back + 1, 0])),
  ],
  NODE: NODES.map(({ x, z }) => [x, 0, z + 1.5, 0]),
  // The last two lie on the dashboard's deck
  FLOOR: [...PIECES.map((z): Spot => [0, 0.06, z, 0]), [0, 19.86, -213.2, 0, 1.5], [0, 19.86, -221.6, 0, 1.5]],
}

function Copies({ shape, material, spots }: { shape: BufferGeometry; material: MeshBasicMaterial; spots: Spot[] }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    spots.forEach(([x, y, z, yaw, wide = 1], i) => {
      place.position.set(x, y, z)
      place.rotation.y = yaw
      place.scale.x = wide
      place.updateMatrix()
      mesh.current!.setMatrixAt(i, place.matrix)
    })
    mesh.current!.instanceMatrix.needsUpdate = true
  }, [spots])
  return <instancedMesh ref={mesh} args={[shape, material, spots.length]} frustumCulled={false} />
}

/** The small lamps in the picture flicker, a few at a time. */
function flicker(shader: WebGLProgramParametersWithUniforms, time: { value: number }) {
  shader.uniforms.time = time
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float time;\nfloat chance(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }')
    .replace('#include <map_fragment>', `#include <map_fragment>
      vec3 seen = diffuseColor.rgb;
      float peak = max(seen.r, max(seen.g, seen.b));
      float lamp = smoothstep(0.16, 0.4, peak - min(seen.r, min(seen.g, seen.b)));
      vec2 spot = floor(vMapUv * 170.0);
      diffuseColor.rgb *= 1.0 - 0.75 * lamp * step(0.72, chance(spot + floor(time * (1.0 + 3.0 * chance(spot)))));`)
}

/** The data hall inside the tower, modeled and lit in Blender (render/hall.py). */
export function ServerHall({ fine, mirrored }: { fine: boolean; mirrored: boolean }) {
  const { engine } = useText()
  const nodes = useRef<Group>(null)
  const [size] = useState(fine ? '' : '-small')
  const shapes = useShapes('/city/hall/hall.bin', plan, bakedTexture(`hall/hall${size}.webp`))
  const [time] = useState(() => ({ value: 0 }))
  const look = useMemo(() => {
    const map = bakedTexture(`hall/hall${size}.webp`)
    const steel = new MeshBasicMaterial({ map, color: new Color().setScalar(1.25), side: DoubleSide })
    steel.onBeforeCompile = (shader) => flicker(shader, time)
    // A polished floor: the mirror below shows through
    return { steel, floor: new MeshBasicMaterial({ map, transparent: mirrored, opacity: mirrored ? 0.72 : 1 }) }
  }, [size, time, mirrored])
  useEffect(() => () => Object.values(look).forEach((material) => material.dispose()), [look])

  useFrame(({ clock }) => {
    time.value = clock.elapsedTime
    const now = clock.elapsedTime % LOOP
    nodes.current!.children.forEach((node, i) => {
      const since = now - i * STEP
      const lit = since > 0 ? Math.max(0.25, 1 - since * 0.45) : 0.05
      node.traverse((part) => {
        if (part.name === 'light') ((part as unknown as { material: MeshBasicMaterial }).material).color.copy(CYAN).multiplyScalar(0.6).lerp(AMBER, lit)
      })
    })
  })

  return (
    <>
      {shapes && (
        <>
          {(['BAY', 'PANEL', 'NODE'] as const).map((piece) => <Copies key={piece} shape={shapes[`${piece}-front`]} material={look.steel} spots={SPOTS[piece]} />)}
          <Copies shape={shapes['FLOOR-front']} material={look.floor} spots={SPOTS.FLOOR} />
        </>
      )}
      {/* On top of the cabinets */}
      {SIDES.map((side) => (
        <mesh key={side} position={[side * 13.6, 13.15, -195]}>
          <boxGeometry args={[5, 0.12, 89]} />
          <meshBasicMaterial color="#0b0f1a" />
        </mesh>
      ))}
      <group ref={nodes}>
        {NODES.map(({ x, z }, i) => (
          <group key={z} position={[x, 0, z]}>
            {[-1.98, 1.98].map((edge) => (
              <mesh key={edge} name="light" position={[edge, 4.5, 1.56]}>
                <boxGeometry args={[0.07, 8.7, 0.07]} />
                <meshBasicMaterial />
              </mesh>
            ))}
            <mesh name="light" position={[0, 9.75, 1.54]}>
              <planeGeometry args={[4.6, 0.86]} />
              <meshBasicMaterial map={labelTexture(engine.racks[i])} transparent blending={AdditiveBlending} depthWrite={false} fog={false} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  )
}
