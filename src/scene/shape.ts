import { useEffect, useState } from 'react'
import { BufferAttribute, BufferGeometry, type Texture } from 'three'
import { track } from './arrivals'
import { arrived } from './textures'

export interface ShapePlan<Part extends string> {
  min: number[]
  max: number[]
  parts: Record<Part, { verts: number; index: number }>
}
type Shapes<Part extends string> = Record<Part, BufferGeometry>

const FULL = 8191 // 13 bits, see render/shapes.mjs

/** Shapes from Blender, packed by render/shapes.mjs: for each part its places, its spots in the picture, its triangles. */
export function unpack<Part extends string>(data: Uint8Array, plan: ShapePlan<Part>) {
  let at = 0
  const row = (count: number) => {
    const values = new Uint16Array(count)
    let last = 0
    for (let i = 0; i < count; i++) {
      const folded = data[at + i] | (data[at + count + i] << 8)
      last = (last + ((folded >> 1) ^ -(folded & 1))) & 0xffff
      values[i] = last
    }
    at += count * 2
    return values
  }
  const shapes = {} as Shapes<Part>
  for (const part of Object.keys(plan.parts) as Part[]) {
    const { verts, index } = plan.parts[part]
    const places = new Float32Array(verts * 3)
    for (let axis = 0; axis < 3; axis++) {
      const size = plan.max[axis] - plan.min[axis]
      row(verts).forEach((value, i) => (places[i * 3 + axis] = plan.min[axis] + (value / FULL) * size))
    }
    const picture = new Float32Array(verts * 2)
    for (let axis = 0; axis < 2; axis++) row(verts).forEach((value, i) => (picture[i * 2 + axis] = value / FULL))
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(places, 3))
    g.setAttribute('uv', new BufferAttribute(picture, 2))
    g.setIndex(new BufferAttribute(row(index), 1))
    g.computeBoundingSphere()
    shapes[part] = g
  }
  if (at !== data.length) throw new Error('the shapes do not match their plan')
  return shapes
}

async function open(url: string) {
  const answer = await fetch(url)
  if (!answer.ok) throw new Error(`${url} ${answer.status}`)
  const plain = answer.body!.pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(plain).arrayBuffer())
}

const loading = new Map<string, Promise<unknown>>()
function load<Part extends string>(url: string, plan: ShapePlan<Part>) {
  let shapes = loading.get(url) as Promise<Shapes<Part>> | undefined
  if (!shapes) {
    shapes = track(open(url).then((data) => unpack(data, plan)))
    shapes.catch(() => loading.delete(url))
    loading.set(url, shapes)
  }
  return shapes
}

/** Undefined until the file and the pictures on it are here; if one never comes, the plain stand-in stays. */
export function useShapes<Part extends string>(url: string, plan: ShapePlan<Part>, ...pictures: Texture[]) {
  const [shapes, setShapes] = useState<Shapes<Part>>()
  const [needed] = useState(pictures) // chosen once, like the shapes
  useEffect(() => {
    let here = true
    Promise.all([load(url, plan), arrived(...needed)]).then(([loaded]) => here && setShapes(loaded), () => {})
    return () => {
      here = false
    }
  }, [url, plan, needed])
  return shapes
}
