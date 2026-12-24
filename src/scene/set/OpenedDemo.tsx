import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Vector3, type Mesh, type MeshBasicMaterial } from 'three'
import { screenTexture } from '../textures'

const at = new Vector3()

/** On phones the demo is a card in the page, so its big screen opens a picture of it as the camera comes near (scripts/screens.mjs). */
export function OpenedDemo({ screen, size, far, near }: { screen: 'board' | 'phone'; size: [number, number]; far: number; near: number }) {
  const mesh = useRef<Mesh>(null)
  const map = screenTexture(`${screen}-${document.documentElement.lang === 'es' ? 'es' : 'en'}`)
  useFrame(({ camera }) => {
    const opened = map.image ? 1 - MathUtils.smoothstep(mesh.current!.getWorldPosition(at).distanceTo(camera.position), near, far) : 0
    ;(mesh.current!.material as MeshBasicMaterial).opacity = opened
    mesh.current!.visible = opened > 0
  })
  return (
    <mesh ref={mesh} position-z={0.02}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={map} transparent opacity={0} />
    </mesh>
  )
}
