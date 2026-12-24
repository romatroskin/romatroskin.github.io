import { useEffect, useState } from 'react'
import { BufferAttribute, BufferGeometry } from 'three'

export interface ShapePlan<Part extends string> {
  min: number[]
  max: number[]
  parts: Record<Part, { verts: number; index: number }>
}
type Shapes<Part extends string> = Record<Part, BufferGeometry>

/** Shapes saved by render/bake.py: packed positions, then picture places, then triangles, part after part. */
function unpack<Part extends string>(data: ArrayBuffer, plan: ShapePlan<Part>) {
  let at = 0
  const take = (count: number) => {
    const part = new Uint16Array(data, at, count)
    at += count * 2
    return part
  }
  const shapes = {} as Shapes<Part>
  for (const part of Object.keys(plan.parts) as Part[]) {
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
    shapes[part] = g
  }
  return shapes
}

const loading = new Map<string, Promise<unknown>>()
function load<Part extends string>(url: string, plan: ShapePlan<Part>) {
  let shapes = loading.get(url) as Promise<Shapes<Part>> | undefined
  if (!shapes) {
    shapes = fetch(url)
      .then((answer) => (answer.ok ? answer.arrayBuffer() : Promise.reject(new Error(`${url} ${answer.status}`))))
      .then((data) => unpack(data, plan))
    shapes.catch(() => loading.delete(url))
    loading.set(url, shapes)
  }
  return shapes
}

/** Undefined until the file is here; if it never comes, the plain stand-in stays. */
export function useShapes<Part extends string>(url: string, plan: ShapePlan<Part>) {
  const [shapes, setShapes] = useState<Shapes<Part>>()
  useEffect(() => {
    let here = true
    load(url, plan).then((loaded) => here && setShapes(loaded), () => {})
    return () => {
      here = false
    }
  }, [url, plan])
  return shapes
}
