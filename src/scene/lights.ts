import { Color, Vector3 } from 'three'
import { SCREENS } from './cityPlan'

/** Lights that move over the wet street and the ramen shop. They only add shine; the soft light is baked. */
interface Lamp {
  at: Vector3
  color: Color
}

const [shopX, , shopZ] = SCREENS.storefront.position
/** From the ramen shop's own axes: along the wall, up, out from the wall. */
const kumo = (x: number, y: number, out: number, color: string, power: number): Lamp => ({ at: new Vector3(shopX - out, y, shopZ + x), color: new Color(color).multiplyScalar(power) })
const street = (x: number, y: number, z: number, color: string, power: number): Lamp => ({ at: new Vector3(x, y, z), color: new Color(color).multiplyScalar(power) })

/** The order's light. Signal moves it every frame. */
export const ORDER: Lamp = { at: new Vector3(0, 40, 0), color: new Color('#ff9a2e').multiplyScalar(9) }

const KUMO: Lamp[] = [
  kumo(-8.9, 4.78, 1.4, '#ff4a1e', 7),
  kumo(-4.6, 4.78, 1.4, '#ff4a1e', 7),
  kumo(6.4, 4.78, 1.4, '#ff4a1e', 7),
  kumo(0, 3.2, 0.5, '#ffe2bd', 8),
  kumo(8.6, 1.7, 1.1, '#a9dcff', 5),
  kumo(0, 7.75, 0.4, '#ff4f6a', 8),
]

/** The shop only needs its own; the street sees the neighbors too. */
export const SHOP_LAMPS = [ORDER, ...KUMO]
export const STREET_LAMPS = [
  ORDER,
  ...KUMO,
  street(12, 3.4, -86, '#a8c4ff', 7),
  street(12, 3.4, -104, '#35c8ff', 7),
  street(12, 3.4, -122, '#ffa45e', 7),
  street(-12, 3.4, -50, '#ff8fc0', 7),
  street(-12, 3.4, -68, '#8fb4ff', 7),
  street(-12, 3.4, -86, '#35d8ff', 7),
  street(-12, 3.4, -104, '#ffa45e', 7),
]
/** Phones light the street with fewer. */
export const STREET_LAMPS_LITE = 7
