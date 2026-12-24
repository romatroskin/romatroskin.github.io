// Packs the shapes from bake.py for the web: about a quarter of their size.
import { gzipSync } from 'node:zlib'

const SPARE = 3 // bits dropped: places keep 13 of 16, which is 2 mm on a shop front and a third of a pixel in its picture

export function squeeze(bin, { parts }) {
  const from = new Uint16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length))
  const out = []
  let at = 0
  /** Neighbors are alike, so only the steps between them are kept, small ones first in each pair of bytes. */
  const row = (values) => {
    const low = Buffer.alloc(values.length)
    const high = Buffer.alloc(values.length)
    let last = 0
    values.forEach((value, i) => {
      const step = ((value - last) << 16) >> 16
      const folded = ((step << 1) ^ (step >> 15)) & 0xffff
      last = value
      low[i] = folded & 255
      high[i] = folded >> 8
    })
    out.push(low, high)
  }
  for (const { verts, index } of Object.values(parts)) {
    const places = from.subarray(at, at + verts * 4)
    const picture = from.subarray(at + verts * 4, at + verts * 6)
    const corners = from.subarray(at + verts * 6, at + verts * 6 + index)
    at = Math.ceil((at + verts * 6 + index) / 2) * 2
    // In the order the triangles use them, so each step is short
    const seat = new Map()
    const order = []
    const places2 = Array.from(corners, (corner) => {
      if (!seat.has(corner)) seat.set(corner, order.push(corner) - 1)
      return seat.get(corner)
    })
    if (order.length !== verts) throw new Error('some points belong to no triangle')
    const short = (value) => Math.min(8191, Math.round(value / (1 << SPARE)))
    for (let axis = 0; axis < 3; axis++) row(order.map((v) => short(places[v * 4 + axis])))
    for (let axis = 0; axis < 2; axis++) row(order.map((v) => short(picture[v * 2 + axis])))
    row(places2)
  }
  return gzipSync(Buffer.concat(out), { level: 9 })
}
