import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Color, MeshBasicMaterial, Object3D, type BufferGeometry, type InstancedMesh } from 'three'
import plan from '../neighbors.json'
import { useShapes } from '../shape'
import { SHOPS, streetTexture, type ShopKind } from '../textures'

export interface Front {
  side: number
  z: number
  kind: ShopKind
}
const place = new Object3D()
const TINTS = ['#ffffff', '#e4e8ff', '#fff0e2'] // the same shop twice in a row of shops should not look copied

function Copies({ shape, material, fronts }: { shape: BufferGeometry; material: MeshBasicMaterial; fronts: Front[] }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    fronts.forEach(({ side, z }, i) => {
      place.position.set(side * 12.95, 0, z)
      place.rotation.y = (side * -Math.PI) / 2
      place.updateMatrix()
      mesh.current!.setMatrixAt(i, place.matrix)
      mesh.current!.setColorAt(i, new Color(TINTS[i % TINTS.length]))
    })
    mesh.current!.instanceMatrix.needsUpdate = true
    mesh.current!.instanceColor!.needsUpdate = true
  }, [fronts])
  return <instancedMesh ref={mesh} args={[shape, material, fronts.length]} frustumCulled={false} />
}

/** The shops along the avenue, modeled and lit in Blender like the ramen shop. Until they arrive, `children` stands in. */
export function Neighbors({ fronts, mirrored, fine, children }: { fronts: Front[]; mirrored: boolean; fine: boolean; children: React.ReactNode }) {
  const [size] = useState(fine ? '' : '-small')
  const shapes = useShapes('/city/street/shops.bin', plan, streetTexture(`front${size}.webp`), streetTexture(`room${size}.webp`))
  const look = useMemo(() => {
    const front = streetTexture(`front${size}.webp`)
    const room = streetTexture(`room${size}.webp`)
    return {
      front: new MeshBasicMaterial({ map: front, color: new Color().setScalar(1.25) }),
      room: new MeshBasicMaterial({ map: room, color: new Color().setScalar(2.1) }), // lit rooms are the brightest thing on the street
      frontTwin: new MeshBasicMaterial({ map: front, color: '#9a9aa8', side: 2 }),
      roomTwin: new MeshBasicMaterial({ map: room, color: '#ffffff', side: 2 }),
    }
  }, [size])
  useEffect(() => () => Object.values(look).forEach((material) => material.dispose()), [look])
  const groups = useMemo(() => SHOPS.map((kind) => ({ kind, fronts: fronts.filter((front) => front.kind === kind) })).filter((group) => group.fronts.length), [fronts])
  if (!shapes) return children
  return groups.map(({ kind, fronts }) => (
    <group key={`${kind}${fronts.length}${fronts[0].z}`}>
      <Copies shape={shapes[`${kind}-front`]} material={look.front} fronts={fronts} />
      <Copies shape={shapes[`${kind}-room`]} material={look.room} fronts={fronts} />
      {mirrored && (
        <group scale-y={-1}>
          <Copies shape={shapes[`${kind}-front`]} material={look.frontTwin} fronts={fronts} />
          <Copies shape={shapes[`${kind}-room`]} material={look.roomTwin} fronts={fronts} />
        </group>
      )}
    </group>
  ))
}
