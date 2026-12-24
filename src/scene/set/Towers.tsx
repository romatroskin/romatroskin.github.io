import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, InstancedMesh, MathUtils, MeshBasicMaterial, Object3D, type WebGLProgramParametersWithUniforms } from 'three'
import { buildTowers, HERO_WALLS, SETBACK, seeded, type Box } from '../cityPlan'
import { groundTexture, screenTexture, TILE, windowTexture } from '../textures'

const place = new Object3D()

/**
 * Rooms behind the glass, worked out per pixel: a ray from the eye goes through the window and meets a wall,
 * the floor, a lamp or somebody standing there. The picture supplies the light of each room, and on its own
 * draws the towers too far away for any of this to show.
 */
const ROOMS = `
  float chance(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec3 room(vec2 at, vec3 ray, vec2 size, vec3 light, vec2 id) {
    float depth = 2.2 + chance(id) * 1.6;
    vec3 p = vec3(at * size, 0.0);
    vec3 far = (step(0.0, ray) * vec3(size, depth) - p) / (ray + 1e-5);
    float t = min(min(far.x, far.y), far.z);
    vec3 hit = p + ray * t;
    float deep = hit.z / depth;
    float shade = t == far.z ? 0.62 : t == far.x ? 0.46 : ray.y > 0.0 ? 0.8 : 0.24;
    vec3 c = light * shade * (1.0 - deep * 0.35);
    if (t == far.z) {
      vec2 w = hit.xy / size;
      float shelf = chance(id + 3.0);
      if (shelf > 0.45 && w.y < 0.3 + shelf * 0.35 && abs(w.x - shelf * 0.7 - 0.05) < 0.24) c *= 0.35 + 0.25 * step(0.5, fract(w.y * 7.0));
      if (shelf < 0.45 && abs(w.x - 0.5) < 0.2 && abs(w.y - 0.6) < 0.13) c *= 0.55 + chance(id + 5.0) * 0.8;
    }
    // A lamp under the ceiling
    vec2 lamp = p.xy + ray.xy * (depth * 0.5 / ray.z) - vec2(size.x * (0.3 + chance(id + 7.0) * 0.4), size.y * 0.86);
    c += light * 0.9 * exp(-dot(lamp, lamp) * 14.0);
    // Somebody near the window
    if (chance(id + 11.0) > 0.74) {
      vec2 body = p.xy + ray.xy * (0.7 / ray.z) - vec2(size.x * (0.2 + chance(id + 13.0) * 0.6), 0.0);
      float head = length((body - vec2(0.0, 1.58)) * vec2(1.0, 0.85)) - 0.13;
      float torso = max(abs(body.x) - 0.25 + 0.12 * smoothstep(1.1, 1.45, body.y), body.y - 1.42);
      c = mix(vec3(0.015, 0.016, 0.03), c, smoothstep(-0.01, 0.03, min(head, torso)));
    }
    return c;
  }`

function fitWindows(shader: WebGLProgramParametersWithUniforms) {
  shader.uniforms.concrete = { value: groundTexture('wall') }
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;\nvarying vec3 vFace;')
    .replace(
      '#include <uv_vertex>',
      `vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
       float across = abs(normal.x) > 0.5 ? size.z : size.x;
       vec2 windows = vec2(floor(across / ${(TILE.w / 16).toFixed(2)}) / 16.0, floor(size.y / ${(TILE.h / 32).toFixed(2)}) / 32.0);
       vec2 shift = floor(fract(instanceMatrix[3].xz * 0.137) * vec2(16.0, 32.0)) / vec2(16.0, 32.0);
       vMapUv = abs(normal.y) > 0.5 ? vec2(0.001) : uv * windows + shift;
       vFace = normal;
       vPlace = (instanceMatrix * vec4(position, 1.0)).xyz;`,
    )
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying vec3 vPlace;\nvarying vec3 vFace;\nuniform sampler2D concrete;\n${ROOMS}`)
    .replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       vec2 cells = vMapUv * vec2(16.0, 32.0);
       float near = 1.0 - smoothstep(0.03, 0.11, max(fwidth(cells.x), fwidth(cells.y)));
       if (abs(vFace.y) > 0.5) near = 0.0;
       if (near > 0.0) {
         vec2 id = floor(cells);
         vec2 f = fract(cells);
         vec2 pane = (f - vec2(0.125, 0.219)) / vec2(0.75, 0.594); // where the picture has its glass
         vec3 eye = vPlace - cameraPosition;
         float slant = max(dot(eye, -vFace), 0.02 * length(eye));
         vec3 ray = normalize(vec3(dot(eye, cross(vec3(0.0, 1.0, 0.0), vFace)), eye.y, slant));
         vec3 light = textureLod(map, (id + 0.5) / vec2(16.0, 32.0), 0.0).rgb;
         float lit = smoothstep(0.03, 0.12, max(light.r, light.b));
         float soft = max(fwidth(pane.x), fwidth(pane.y));
         vec2 inside = smoothstep(vec2(0.0), vec2(soft), pane) * smoothstep(vec2(0.0), vec2(soft), 1.0 - pane);
         float glass = inside.x * inside.y;
         // Wall: panels, a sill and a little grime
         vec3 face = texture2D(concrete, cells * 0.5).rgb;
         vec3 bump = normalize(vec3((face.rg * 2.0 - 1.0) * 1.4, 1.0));
         vec3 street = mix(vec3(1.0, 0.16, 0.45), vec3(0.08, 0.62, 0.85), 0.5 + 0.5 * sin(vPlace.z * 0.045 + sign(vPlace.x)));
         float tone = face.b * (0.8 + 0.4 * chance(id + 17.0));
         vec3 c = tone * (vec3(0.026, 0.034, 0.074) * max(dot(bump, vec3(0.25, 0.75, 0.6)), 0.0)
           + street * (0.012 + 0.42 * exp(-vPlace.y / 10.0)) * max(dot(bump, vec3(-0.2, -0.8, 0.56)), 0.0));
         // The wall is thick: shadow under the lintel, light on the sill and on the wall beside a lit window
         vec2 rim = max(abs(f - vec2(0.5, 0.516)) - vec2(0.375, 0.297), 0.0);
         c += tone * light * lit * 0.32 * exp(-length(rim * vec2(1.8, 2.3)) * 16.0) * max(dot(bump, normalize(vec3(-(f - 0.5), 0.5))), 0.0);
         float sill = smoothstep(0.17, 0.18, f.y) * step(f.y, 0.219) * step(abs(f.x - 0.5), 0.41);
         c = mix(c, c * 1.5 + light * lit * 0.12, sill);
         c *= 1.0 - 0.6 * smoothstep(0.17, 0.12, f.y) * smoothstep(0.08, 0.12, f.y) * step(abs(f.x - 0.5), 0.41);
         if (glass > 0.0) {
           vec3 behind = room(clamp(pane, 0.0, 1.0), ray, vec2(1.8, 2.3), light, id) * lit;
           float blind = chance(id + 23.0);
           float drop = blind > 0.55 ? (blind - 0.5) * 1.5 : 0.0;
           if (pane.y > 1.0 - drop) behind = light * lit * (0.3 + 0.16 * step(0.35, fract(pane.y * 16.0)));
           float curtain = step(chance(id + 29.0), 0.35) * step(0.34, abs(pane.x - 0.5));
           behind = mix(behind, light * lit * (0.26 + 0.1 * sin(pane.x * 90.0)), curtain);
           // The street in the glass, stronger the flatter the angle
           float mirror = 0.03 + 0.3 * pow(1.0 - ray.z, 3.0);
           behind += mix(vec3(0.5, 0.06, 0.28), vec3(0.03, 0.4, 0.55), 0.5 + 0.5 * sin(vPlace.z * 0.21 + vPlace.y * 0.13)) * mirror * (0.6 + 0.4 * sin(pane.x * 3.0 + pane.y * 5.0 + id.y));
           float bar = step(abs(pane.x - 0.5), 0.018) + step(abs(pane.y - 0.72), 0.014) * step(0.4, chance(id.yy));
           behind *= 1.0 - 0.85 * min(1.0, bar);
           c = mix(c, behind, glass);
         }
         diffuseColor.rgb = mix(diffuseColor.rgb, c, near);
       }
       vec3 spill = mix(vec3(0.9, 0.08, 0.42), vec3(0.03, 0.62, 0.8), 0.5 + 0.5 * sin(vPlace.z * 0.045 + sign(vPlace.x)));
       diffuseColor.rgb += spill * 0.16 * exp(-vPlace.y / 9.0) * (1.0 - 0.75 * near);`,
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

export function Towers({ count }: { count: number }) {
  const towers = useMemo(() => buildTowers(count), [count])
  const neon = useMemo(() => tubes(towers), [towers])
  const walls = useMemo(() => {
    const material = new MeshBasicMaterial({ map: windowTexture() })
    material.onBeforeCompile = fitWindows
    return material
  }, [])
  const light = useMemo(() => new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [])

  return (
    <>
      <Boxes boxes={towers} material={walls} colors={TINTS} />
      <Boxes boxes={HERO_WALLS} material={walls} />
      <Boxes boxes={neon} material={light} colors={NEON} />
      <Boxes boxes={HERO_TUBES} material={light} colors={HERO_NEON} />
      {BILLBOARDS.map((board) => <Billboard key={`${board.x},${board.z}`} {...board} />)}
    </>
  )
}
