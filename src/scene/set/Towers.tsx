import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, Color, InstancedBufferAttribute, DoubleSide, MathUtils, MeshBasicMaterial, Object3D, type BufferGeometry, type InstancedMesh } from 'three'
import { buildTowers, HERO_WALLS, SETBACK, seeded, type Box } from '../cityPlan'
import plan from '../roofs.json'
import { useShapes } from '../shape'
import { roofTexture, screenTexture, towerSignTexture } from '../textures'
import { trimMaterial, wallMaterial } from '../towerLook'
import { baysAcross, floorsUp, OFFICES, roofs, shapeCity, signs, type Part, type Trim } from '../towerParts'

const place = new Object3D()
const paint = new Color()

/** Many boxes in one draw. `extra` adds numbers of our own to each box for the shader. */
function Boxes<T extends Box & { tint?: string }>({ boxes, material, extra }: { boxes: T[]; material: MeshBasicMaterial; extra?: Record<string, { size: number; of: (box: T) => number[] }> }) {
  const mesh = useRef<InstancedMesh>(null)
  const shape = useMemo(() => {
    const box = new BoxGeometry()
    for (const [name, { size, of }] of Object.entries(extra ?? {})) box.setAttribute(name, new InstancedBufferAttribute(new Float32Array(boxes.flatMap(of)), size))
    return box
  }, [boxes, extra])
  useEffect(() => () => shape.dispose(), [shape])
  useLayoutEffect(() => {
    boxes.forEach((box, i) => {
      place.position.set(box.x, box.y, box.z)
      place.scale.set(box.w, box.h, box.d)
      place.updateMatrix()
      mesh.current!.setMatrixAt(i, place.matrix)
      mesh.current!.setColorAt(i, paint.set(box.tint ?? '#ffffff'))
    })
    mesh.current!.instanceMatrix.needsUpdate = true
    mesh.current!.instanceColor!.needsUpdate = true
  }, [boxes])
  return <instancedMesh key={boxes.length} ref={mesh} args={[shape, material, boxes.length]} frustumCulled={false} />
}

const WALL = {
  bays: { size: 4, of: (p: Part) => [baysAcross(p.w, p.style), baysAcross(p.d, p.style), floorsUp(p.h, p.style), p.style] },
  seed: { size: 1, of: (p: Part) => [p.seed] },
}
const TRIM = { kind: { size: 1, of: (t: Trim) => [t.glow ? 2 : t.bars ? 1 : 0] } }
const HERO_PARTS: Part[] = HERO_WALLS.map((wall, i) => ({ ...wall, tower: -1, style: OFFICES, seed: 700 + i, tint: '#7f8fa8' }))

const NEON = ['#28e7ff', '#ff3d9a', '#7a5cff']

/** Thin light tubes up the corners of a few towers on the avenue. */
function tubes(towers: Box[]) {
  const random = seeded(99)
  return towers.slice(0, 60).flatMap((t, i) => {
    if (random() > 0.34) return []
    const inner = t.x - Math.sign(t.x) * (t.w / 2 + 0.5)
    const h = t.h * (0.25 + random() * 0.3)
    return [{ x: inner, y: t.h * 0.7 - h / 2, z: t.z + t.d / 2 + 0.5, w: 0.12, h, d: 0.12, tint: NEON[i % 3] }]
  })
}

const HERO_TUBES = [
  { x: -8.6, y: 8.5, z: -149.2, w: 0.35, h: 17, d: 0.35, tint: '#28e7ff' },
  { x: 8.6, y: 8.5, z: -149.2, w: 0.35, h: 17, d: 0.35, tint: '#28e7ff' },
  { x: 0, y: 17, z: -149.2, w: 17.5, h: 0.35, d: 0.35, tint: '#28e7ff' },
  { x: -16.6, y: 60, z: -149.2, w: 0.3, h: 86, d: 0.3, tint: '#28e7ff' },
  { x: 16.6, y: 60, z: -149.2, w: 0.3, h: 86, d: 0.3, tint: '#28e7ff' },
]

/** Our showcases on the city's screens. With two pictures, a screen fades between them. For a new one, add its pictures here. */
const SHOWS = {
  watch: ['watch', 'watch-open'],
  ramen: ['shop'],
  ramenApp: ['app'],
  ramenSales: ['dashboard'],
}

/** The last two stand beside the watch film, which should be the only watch in view there. */
const BILLBOARDS: { show: keyof typeof SHOWS; x: number; y: number; z: number; h: number }[] = [
  { show: 'ramenSales', x: 13.4, y: 27, z: 14, h: 13 },
  { show: 'watch', x: -13.6, y: 24, z: -8, h: 12 },
  { show: 'ramenApp', x: 13.6, y: 19, z: -34, h: 12 },
  { show: 'ramen', x: -13.4, y: 30, z: -74, h: 14 },
  { show: 'ramenSales', x: 13.4, y: 33, z: -100, h: 15 },
  { show: 'watch', x: 0, y: 48, z: -149, h: 34 },
  { show: 'ramenApp', x: -13.5, y: 18, z: -330, h: 12 },
  { show: 'ramen', x: 13.5, y: 24, z: -352, h: 14 },
]

function Billboard({ show, x, y, z, h }: (typeof BILLBOARDS)[number]) {
  const second = useRef<MeshBasicMaterial>(null)
  const [front, back] = SHOWS[show].map((name) => screenTexture(name))
  useFrame(({ clock }) => {
    // About four seconds on each picture, one second to change
    if (second.current) second.current.opacity = MathUtils.clamp(Math.sin((clock.elapsedTime * Math.PI) / 5) * 3.2 + 0.5, 0, 1)
  })
  return (
    <group position={[x, y, z]}>
      <mesh>
        <planeGeometry args={[h * 0.714, h]} />
        <meshBasicMaterial map={front} />
      </mesh>
      {back && (
        <mesh position-z={0.06}>
          <planeGeometry args={[h * 0.714, h]} />
          <meshBasicMaterial ref={second} map={back} transparent opacity={0} />
        </mesh>
      )}
      {/* Bracket back to the tower. */}
      <mesh position={[0, 0, -0.35]}>
        <boxGeometry args={[Math.min(h * 0.75, (SETBACK - Math.abs(x)) * 2 + 1), h * 1.04, 0.5]} />
        <meshBasicMaterial color="#0a0e20" />
      </mesh>
    </group>
  )
}

/** The color each show throws on the walls around it. */
const THROWS: Record<keyof typeof SHOWS, string> = { watch: '#5f86c8', ramen: '#d0452c', ramenApp: '#6a4ce0', ramenSales: '#1f8fa6' }
const SCREEN_LIGHT = BILLBOARDS.map(({ show, x, y, z, h }) => ({ x, y, z, h, color: THROWS[show] }))

const KITS = ['STAIRS', 'TANK', 'GARDEN'] as const
type Roof = ReturnType<typeof roofs>[number]

function Kits({ shape, material, at }: { shape: BufferGeometry; material: MeshBasicMaterial; at: Roof[] }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    at.forEach(({ x, y, z, size, flip }, i) => {
      place.position.set(x, y, z)
      place.scale.set(flip ? -size : size, size, size)
      place.updateMatrix()
      mesh.current!.setMatrixAt(i, place.matrix)
    })
    place.scale.setScalar(1)
    mesh.current!.instanceMatrix.needsUpdate = true
  }, [at])
  return <instancedMesh key={at.length} ref={mesh} args={[shape, material, at.length]} frustumCulled={false} />
}

/** Tanks, air units, stair houses and a rooftop dinner, modeled and lit in Blender (render/roofs.py). */
function Roofs({ parts, fine }: { parts: Part[]; fine: boolean }) {
  const shapes = useShapes('/city/towers/roofs.bin', plan)
  const material = useMemo(() => new MeshBasicMaterial({ map: roofTexture(`roofs${fine ? '' : '-small'}.webp`), side: DoubleSide }), [fine])
  useEffect(() => () => material.dispose(), [material])
  const kits = useMemo(() => KITS.map((name, kit) => ({ name, at: roofs(parts).filter((roof) => roof.kit === kit) })), [parts])
  return shapes && kits.map(({ name, at }) => <Kits key={name} shape={shapes[`${name}-front`]} material={material} at={at} />)
}

function Sign({ x, y, z, w, h, word }: ReturnType<typeof signs>[number]) {
  return (
    <group position={[x, y, z]}>
      <mesh>
        <boxGeometry args={[w, h, 0.4]} />
        <meshBasicMaterial attach="material-0" color="#141824" />
        <meshBasicMaterial attach="material-1" color="#141824" />
        <meshBasicMaterial attach="material-2" color="#0c0f18" />
        <meshBasicMaterial attach="material-3" color="#0c0f18" />
        <meshBasicMaterial attach="material-4" map={towerSignTexture(word)} />
        <meshBasicMaterial attach="material-5" map={towerSignTexture(word)} />
      </mesh>
      {[-0.35, 0.35].map((at) => (
        <mesh key={at} position={[Math.sign(x) * (w / 2 + 0.2), at * h, 0]}>
          <boxGeometry args={[1, 0.14, 0.14]} />
          <meshBasicMaterial color="#20242f" />
        </mesh>
      ))}
    </group>
  )
}

export function Towers({ count, fine }: { count: number; fine: boolean }) {
  const towers = useMemo(() => buildTowers(count), [count])
  const { parts, trims } = useMemo(() => shapeCity(towers), [towers])
  const neon = useMemo(() => tubes(towers), [towers])
  const hung = useMemo(() => signs(parts, BILLBOARDS), [parts])
  const [sharp] = useState(fine)
  const walls = useMemo(() => wallMaterial(SCREEN_LIGHT, sharp), [sharp])
  const trim = useMemo(() => trimMaterial(SCREEN_LIGHT), [])
  const light = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), [])

  return (
    <>
      <Boxes boxes={parts} material={walls} extra={WALL} />
      <Boxes boxes={HERO_PARTS} material={walls} extra={WALL} />
      <Boxes boxes={trims} material={trim} extra={TRIM} />
      <Boxes boxes={neon} material={light} />
      <Boxes boxes={HERO_TUBES} material={light} />
      <Roofs parts={parts} fine={sharp} />
      {hung.map((sign) => <Sign key={sign.z + sign.x} {...sign} />)}
      {BILLBOARDS.map((board) => <Billboard key={`${board.x},${board.z}`} {...board} />)}
    </>
  )
}
