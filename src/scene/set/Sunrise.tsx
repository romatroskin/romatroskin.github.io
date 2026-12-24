import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, FogExp2, MathUtils, ShaderMaterial, type Group, type Mesh } from 'three'
import { CLOUD_BASE } from '../cityPlan'
import { glowTexture } from '../textures'

const NIGHT = new Color('#141433')
const DAWN = new Color('#a8566a')
const dawnAt = (position: number) => MathUtils.smoothstep(position, 5.4, 6)

/** Background and haze: night blue until the climb, thick inside the cloud, warm above it. */
export function Sky({ filmRef }: { filmRef: RefObject<number> }) {
  const background = useMemo(() => NIGHT.clone(), [])
  const fog = useMemo(() => new FogExp2(NIGHT.getHex(), 0.0066), [])
  useFrame(({ camera }) => {
    const dawn = dawnAt(filmRef.current!)
    background.lerpColors(NIGHT, DAWN, dawn)
    fog.color.copy(background)
    const inCloud = Math.exp(-(((camera.position.y - CLOUD_BASE) / 8) ** 2)) * MathUtils.smoothstep(filmRef.current!, 5.2, 5.5)
    fog.density = MathUtils.lerp(0.0066, 0.0034, dawn) + inCloud * 0.05
  })
  return (
    <>
      <primitive attach="background" object={background} />
      <primitive attach="fog" object={fog} />
    </>
  )
}

const NOISE = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float cloud(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1) * 0.28 + noise(p * 4.3) * 0.17; }`

const SKY_FRAGMENT = `
  varying vec2 vUv; uniform float dawn;
  void main() {
    vec3 low = vec3(1.0, 0.62, 0.36); vec3 mid = vec3(0.72, 0.28, 0.42); vec3 high = vec3(0.09, 0.08, 0.24);
    vec3 c = mix(low, mid, smoothstep(0.28, 0.5, vUv.y));
    c = mix(c, high, smoothstep(0.46, 0.86, vUv.y));
    gl_FragColor = vec4(c, dawn);
    #include <colorspace_fragment>
  }`

const CLOUD_FRAGMENT = `
  varying vec2 vUv; uniform float dawn; uniform float time; ${NOISE}
  void main() {
    vec2 p = vUv * vec2(26.0, 17.0) + vec2(time * 0.02, 0.0);
    float density = cloud(p);
    float lit = clamp((density - cloud(p + vec2(0.0, 0.35))) * 3.0 + 0.5, 0.0, 1.0);
    float far = smoothstep(0.35, 1.0, vUv.y);
    vec3 c = mix(vec3(0.2, 0.12, 0.28), vec3(1.0, 0.6, 0.46), lit * (0.35 + far * 0.65));
    c = mix(c, vec3(1.0, 0.62, 0.38), far * far * 0.75);
    float edge = smoothstep(0.0, 0.08, vUv.y) * smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
    gl_FragColor = vec4(c, dawn * edge * smoothstep(0.24, 0.52, density + far * 0.3));
    #include <colorspace_fragment>
  }`

const VERTEX = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

/** A sea of cloud and the first light, only there for the climb. */
export function Sunrise({ filmRef }: { filmRef: RefObject<number> }) {
  const group = useRef<Group>(null)
  const sun = useRef<Mesh>(null)
  const glow = glowTexture()
  const [sky, clouds] = useMemo(
    () =>
      [SKY_FRAGMENT, CLOUD_FRAGMENT].map(
        (fragmentShader) =>
          new ShaderMaterial({
            vertexShader: VERTEX,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            uniforms: { dawn: { value: 0 }, time: { value: 0 } },
          }),
      ),
    [],
  )
  useFrame(({ clock }) => {
    const dawn = dawnAt(filmRef.current!)
    group.current!.visible = dawn > 0
    sky.uniforms.dawn.value = dawn
    clouds.uniforms.dawn.value = dawn
    clouds.uniforms.time.value = clock.elapsedTime
    sun.current!.position.y = 84 + dawn * 24
  })
  return (
    <group ref={group} visible={false}>
      <mesh position={[0, 160, -1060]} material={sky} renderOrder={-3}>
        <planeGeometry args={[2400, 620]} />
      </mesh>
      <mesh ref={sun} position={[70, 84, -1040]} renderOrder={-2}>
        <planeGeometry args={[520, 520]} />
        <meshBasicMaterial map={glow} color="#ffd9a0" transparent blending={AdditiveBlending} depthWrite={false} fog={false} />
      </mesh>
      <mesh position={[0, CLOUD_BASE, -720]} rotation-x={-Math.PI / 2} material={clouds} renderOrder={-1}>
        <planeGeometry args={[1500, 680]} />
      </mesh>
    </group>
  )
}
