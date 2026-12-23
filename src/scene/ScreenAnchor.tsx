import { useEffect, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, type Group } from 'three'
import type { Pt, Quad } from '@/film/filmMath'
import { publishQuad, type PanelStop } from '@/film/quads'

interface ScreenAnchorProps {
  stop: PanelStop
  width: number
  height: number
  position: [number, number, number]
  rotation?: [number, number, number]
  children?: ReactNode
}

const corner = new Vector3()

/** Marks where a demo sits in the world and reports its four corners on screen each frame. */
export function ScreenAnchor({ stop, width, height, position, rotation, children }: ScreenAnchorProps) {
  const group = useRef<Group>(null)
  useEffect(() => () => publishQuad(stop, null), [stop])

  useFrame(({ camera, size }) => {
    let inFront = true
    group.current!.updateWorldMatrix(true, false)
    const at = (x: number, y: number): Pt => {
      corner.set((x * width) / 2, (y * height) / 2, 0)
      group.current!.localToWorld(corner).project(camera)
      if (corner.z > 1) inFront = false
      return [((corner.x + 1) / 2) * size.width, ((1 - corner.y) / 2) * size.height]
    }
    const quad: Quad = [at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)]
    const [topLeft, topRight, , bottomLeft] = quad
    const facing =
      (topRight[0] - topLeft[0]) * (bottomLeft[1] - topLeft[1]) - (topRight[1] - topLeft[1]) * (bottomLeft[0] - topLeft[0]) > 0
    publishQuad(stop, inFront && facing ? quad : null)
  })

  return <group ref={group} position={position} rotation={rotation}>{children}</group>
}
