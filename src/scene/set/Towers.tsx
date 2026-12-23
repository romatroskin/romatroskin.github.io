import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, InstancedMesh, MeshBasicMaterial, Object3D, type WebGLProgramParametersWithUniforms } from 'three'
import { buildTowers, HERO_WALLS, SETBACK, seeded, type Box } from '../cityPlan'
import { screenTexture, TILE, windowTexture, type ScreenKind } from '../textures'

const place = new Object3D()

/** Fits the window texture to each tower's real size and lifts the walls near street level with neon spill. */
function fitWindows(shader: WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
    .replace(
      '#include <uv_vertex>',
      `vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
       float across = abs(normal.x) > 0.5 ? size.z : size.x;
       vec2 windows = vec2(floor(across / ${(TILE.w / 16).toFixed(2)}) / 16.0, floor(size.y / ${(TILE.h / 32).toFixed(2)}) / 32.0);
       vec2 shift = floor(fract(instanceMatrix[3].xz * 0.137) * vec2(16.0, 32.0)) / vec2(16.0, 32.0);
       vMapUv = abs(normal.y) > 0.5 ? vec2(0.001) : uv * windows + shift;
       vPlace = (instanceMatrix * vec4(position, 1.0)).xyz;`,
    )
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
    .replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       vec3 spill = mix(vec3(0.9, 0.08, 0.42), vec3(0.03, 0.62, 0.8), 0.5 + 0.5 * sin(vPlace.z * 0.045 + sign(vPlace.x)));
       diffuseColor.rgb += spill * 0.16 * exp(-vPlace.y / 9.0);`,
    )
}

function Boxes({ boxes, material, colors }: { boxes: Box[]; material: MeshBasicMaterial; colors?: string[] }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const color = new Color()
    boxes.forEach((box, i) => {
      place.position.set(box.x, box.y, box.z)
      place.scale.set(box.w, box.h, box.d)
      place.updateMatrix()
      mesh.current!.setMatrixAt(i, place.matrix)
      if (colors) mesh.current!.setColorAt(i, color.set(colors[i % colors.length]))
    })
    mesh.current!.instanceMatrix.needsUpdate = true
    if (mesh.current!.instanceColor) mesh.current!.instanceColor.needsUpdate = true
  }, [boxes, colors])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, boxes.length]} material={material} frustumCulled={false}>
      <boxGeometry />
    </instancedMesh>
  )
}

const TINTS = ['#ffffff', '#c8d4ff', '#e6cfff', '#bfeeff', '#9fb0e0']
const NEON = ['#28e7ff', '#ff3d9a', '#7a5cff', '#28e7ff', '#ff3d9a']
const HERO_NEON = ['#28e7ff']

/** Light tubes up the corners of the towers that line the avenue. */
function tubes(towers: Box[]): Box[] {
  const random = seeded(99)
  return towers.slice(0, 60).flatMap((t) => {
    if (random() > 0.62) return []
    const inner = t.x - Math.sign(t.x) * (t.w / 2 + 0.1)
    const h = t.h * (0.35 + random() * 0.5)
    return [{ x: inner, y: t.h - h / 2, z: t.z + t.d / 2 + 0.1, w: 0.22, h, d: 0.22 }]
  })
}

const HERO_TUBES: Box[] = [
  { x: -8.6, y: 8.5, z: -149.2, w: 0.35, h: 17, d: 0.35 },
  { x: 8.6, y: 8.5, z: -149.2, w: 0.35, h: 17, d: 0.35 },
  { x: 0, y: 17, z: -149.2, w: 17.5, h: 0.35, d: 0.35 },
  { x: -16.6, y: 60, z: -149.2, w: 0.3, h: 86, d: 0.3 },
  { x: 16.6, y: 60, z: -149.2, w: 0.3, h: 86, d: 0.3 },
]

const BILLBOARDS: { kind: ScreenKind; x: number; y: number; z: number; h: number }[] = [
  { kind: 'dashboard', x: 13.4, y: 27, z: 14, h: 13 },
  { kind: 'shop', x: -13.6, y: 24, z: -8, h: 12 },
  { kind: 'app', x: 13.6, y: 19, z: -34, h: 12 },
  { kind: 'dashboard', x: -13.4, y: 30, z: -74, h: 14 },
  { kind: 'shop', x: 13.4, y: 33, z: -100, h: 15 },
  { kind: 'app', x: 0, y: 48, z: -149, h: 34 },
  { kind: 'shop', x: -13.5, y: 18, z: -330, h: 12 },
  { kind: 'dashboard', x: 13.5, y: 24, z: -352, h: 14 },
]

export function Towers({ count }: { count: number }) {
  const towers = useMemo(() => buildTowers(count), [count])
  const neon = useMemo(() => tubes(towers), [towers])
  const walls = useMemo(() => {
    const material = new MeshBasicMaterial({ map: windowTexture() })
    material.onBeforeCompile = fitWindows
    return material
  }, [])
  const light = useMemo(() => new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [])
  const screens = useMemo(
    () => ({ shop: screenTexture('shop'), dashboard: screenTexture('dashboard'), app: screenTexture('app') }),
    [],
  )

  return (
    <>
      <Boxes boxes={towers} material={walls} colors={TINTS} />
      <Boxes boxes={HERO_WALLS} material={walls} />
      <Boxes boxes={neon} material={light} colors={NEON} />
      <Boxes boxes={HERO_TUBES} material={light} colors={HERO_NEON} />
      {BILLBOARDS.map(({ kind, x, y, z, h }) => (
        <group key={`${x},${z}`} position={[x, y, z]}>
          <mesh>
            <planeGeometry args={[h * 0.714, h]} />
            <meshBasicMaterial map={screens[kind]} />
          </mesh>
          {/* Bracket back to the tower. */}
          <mesh position={[0, 0, -0.35]}>
            <boxGeometry args={[Math.min(h * 0.75, (SETBACK - Math.abs(x)) * 2 + 1), h * 1.04, 0.5]} />
            <meshBasicMaterial color="#0a0e20" />
          </mesh>
        </group>
      ))}
    </>
  )
}
