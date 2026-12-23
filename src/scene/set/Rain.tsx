import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, ShaderMaterial, Vector3 } from 'three'
import { seeded } from '../cityPlan'

const BOX = new Vector3(44, 26, 44) // the rain travels with the camera and wraps inside this

export function Rain({ count }: { count: number }) {
  const geometry = useMemo(() => {
    const random = seeded(3)
    const seeds = new Float32Array(count * 6)
    const ends = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      const drop = [random(), random(), random()]
      seeds.set([...drop, ...drop], i * 6)
      ends[i * 2 + 1] = 1
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(seeds, 3))
    g.setAttribute('end', new BufferAttribute(ends, 1))
    return g
  }, [count])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { time: { value: 0 }, eye: { value: new Vector3() }, box: { value: BOX } },
        vertexShader: `
          uniform float time; uniform vec3 eye; uniform vec3 box;
          attribute float end; varying float vAlpha;
          void main() {
            vec3 p = position * box;
            p.y -= time * (22.0 + position.x * 10.0);
            p = eye + mod(p - eye, box) - box * 0.5;
            p.y += end * 0.7;
            vAlpha = (1.0 - end) * smoothstep(1.5, 6.0, distance(p, eye)) * step(0.0, p.y);
            gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: `
          varying float vAlpha;
          void main() { gl_FragColor = vec4(0.62, 0.76, 1.0, vAlpha * 0.34); }`,
      }),
    [],
  )

  useFrame(({ clock, camera }) => {
    material.uniforms.time.value = clock.elapsedTime % 1000
    material.uniforms.eye.value.copy(camera.position)
  })
  return <lineSegments geometry={geometry} material={material} frustumCulled={false} />
}
