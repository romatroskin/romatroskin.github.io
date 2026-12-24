import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BackSide, Color, FogExp2, MathUtils, ShaderMaterial, type Group, type Mesh } from 'three'
import { CLOUD_BASE } from '../cityPlan'
import { glowTexture } from '../textures'

const NIGHT = new Color('#17182f')
const DAWN = new Color('#a8566a')
const dawnAt = (position: number) => MathUtils.smoothstep(position, 5.4, 6)

const NIGHT_SKY = (noise: string) => `
  varying vec3 vWay; uniform float dawn; uniform float time; uniform vec3 haze; ${noise}
  void main() {
    vec3 way = normalize(vWay);
    float up = max(way.y, 0.0);
    // Low cloud, lit from below by the city; flattened towards the horizon like a real ceiling
    vec2 p = way.xz / (up + 0.16) * 1.5 + vec2(time * 0.012, 0.0);
    float body = cloud(p) * 0.65 + cloud(p * 2.7 + 4.0) * 0.35;
    float thick = smoothstep(0.34, 0.72, body);
    vec3 lit = mix(vec3(0.115, 0.072, 0.098), vec3(0.050, 0.060, 0.115), smoothstep(0.0, 0.55, up));
    vec3 c = mix(vec3(0.010, 0.013, 0.034), lit, 0.25 + 0.75 * thick);
    c = mix(haze * 1.25, c, smoothstep(0.0, 0.26, up));
    c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(c, 1.0 - dawn);
    #include <colorspace_fragment>
  }`

/** Background and haze: night blue until the climb, thick inside the cloud, warm above it. */
export function Sky({ filmRef }: { filmRef: RefObject<number> }) {
  const background = useMemo(() => NIGHT.clone(), [])
  const fog = useMemo(() => new FogExp2(NIGHT.getHex(), 0.0066), [])
  const dome = useRef<Mesh>(null)
  const clouds = useMemo(
    () => new ShaderMaterial({
      vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: NIGHT_SKY(NOISE),
      side: BackSide,
      transparent: true,
      depthWrite: false,
      uniforms: { dawn: { value: 0 }, time: { value: 0 }, haze: { value: background } },
    }),
    [background],
  )
  useFrame(({ camera, clock }) => {
    const dawn = dawnAt(filmRef.current!)
    background.lerpColors(NIGHT, DAWN, dawn)
    fog.color.copy(background)
    const inCloud = Math.exp(-(((camera.position.y - CLOUD_BASE) / 8) ** 2)) * MathUtils.smoothstep(filmRef.current!, 5.2, 5.5)
    fog.density = MathUtils.lerp(0.0066, 0.0034, dawn) + inCloud * 0.05
    clouds.uniforms.dawn.value = Math.min(1, dawn + inCloud)
    clouds.uniforms.time.value = clock.elapsedTime
    dome.current!.visible = dawn < 1
    dome.current!.position.copy(camera.position)
  })
  return (
    <>
      <primitive attach="background" object={background} />
      <primitive attach="fog" object={fog} />
      <mesh ref={dome} material={clouds} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[900, 32, 20]} />
      </mesh>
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
  varying vec2 vUv; uniform float dawn; uniform vec3 haze;
  void main() {
    vec3 low = vec3(1.0, 0.62, 0.36); vec3 mid = vec3(0.72, 0.28, 0.42); vec3 high = vec3(0.09, 0.08, 0.24);
    float up = (vUv.y - 0.5) * 3.0 + 0.5; // the colors fill the middle third; the rest covers tall screens
    vec3 c = mix(low, mid, smoothstep(0.28, 0.5, up));
    c = mix(c, high, smoothstep(0.46, 0.86, up));
    c = mix(haze, c, smoothstep(0.02, 0.3, up)); // melts into the haze over the far end of the road
    gl_FragColor = vec4(c, dawn);
    #include <colorspace_fragment>
  }`

const CLOUD_FRAGMENT = `
  varying vec2 vUv; uniform float dawn; uniform float time; ${NOISE}
  void main() {
    vec2 at = vec2(vUv.x, (vUv.y * 880.0 - 200.0) / 680.0); // 200 m of it lie behind the camera
    vec2 p = at * vec2(26.0, 17.0) + vec2(time * 0.02, 0.0);
    float density = cloud(p);
    float lit = clamp((density - cloud(p + vec2(0.0, 0.35))) * 3.0 + 0.5, 0.0, 1.0);
    float far = smoothstep(0.35, 1.0, at.y);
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
            uniforms: { dawn: { value: 0 }, time: { value: 0 }, haze: { value: DAWN } },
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
        <planeGeometry args={[2400, 1860]} />
      </mesh>
      <mesh ref={sun} position={[70, 84, -1040]} renderOrder={-2}>
        <planeGeometry args={[520, 520]} />
        <meshBasicMaterial map={glow} color="#ffd9a0" transparent blending={AdditiveBlending} depthWrite={false} fog={false} />
      </mesh>
      <mesh position={[0, CLOUD_BASE, -620]} rotation-x={-Math.PI / 2} material={clouds} renderOrder={-1}>
        <planeGeometry args={[1500, 880]} />
      </mesh>
    </group>
  )
}
