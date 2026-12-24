import { track } from './arrivals'
import { Color, DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, MeshBasicMaterial, RepeatWrapping, SRGBColorSpace, Vector3, type WebGLProgramParametersWithUniforms } from 'three'
import { groundTexture } from './textures'

/**
 * The towers' walls and rooms come from Blender (render/towers.py) as sheets of small pictures.
 * A wall picture holds four things in its channels: how the piece answers light from the street, from the sky and
 * from its own window, and where its glass is. The shader adds the light, and looks into a room behind every pane.
 */
const LAYERS = 16

function sheet(url: string, across: number, channels: number, plain: number[]) {
  const texture = new DataArrayTexture(new Uint8Array(Array.from({ length: LAYERS }, () => plain).flat()), 1, 1, LAYERS)
  const settle = () => {
    texture.colorSpace = SRGBColorSpace
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.magFilter = LinearFilter
    texture.minFilter = LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.anisotropy = 8
    texture.needsUpdate = true
  }
  settle()
  const image = new Image()
  image.onload = () => {
    const size = image.width / across
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(image, 0, 0)
    const data = new Uint8Array(size * size * 4 * LAYERS).fill(255)
    for (let k = 0; k < LAYERS * channels; k++) {
      const from = ctx.getImageData((k % across) * size, Math.floor(k / across) * size, size, size).data
      const layer = Math.floor(k / channels)
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const a = ((size - 1 - y) * size + x) * 4
          const b = (layer * size * size + y * size + x) * 4
          if (channels > 1) data[b + (k % channels)] = from[a]
          else data.set(from.subarray(a, a + 3), b)
        }
      }
    }
    texture.dispose()
    texture.image = { data, width: size, height: size, depth: LAYERS }
    settle()
  }
  track(new Promise((ok, fail) => {
    image.addEventListener('load', ok)
    image.addEventListener('error', fail)
  })).catch(() => {})
  image.src = url
  return texture
}

/** Until the sheets arrive, every piece is one plain tone. */
let sheets: { walls: DataArrayTexture; rooms: DataArrayTexture } | undefined
const loadSheets = (fine: boolean) =>
  (sheets ??= {
    walls: sheet(`/city/towers/walls${fine ? '' : '-small'}.webp`, 8, 4, [90, 100, 60, 90]),
    rooms: sheet(`/city/towers/rooms${fine ? '' : '-small'}.webp`, 4, 1, [150, 110, 80, 255]),
  })

export interface Glow {
  x: number
  y: number
  z: number
  h: number
  color: string
}

const LIGHT = (screens: number) => `
  uniform vec3 screenAt[${screens}];
  uniform vec3 screenLight[${screens}];
  float chance(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec3 streetTone(vec3 p) { return mix(vec3(1.0, 0.36, 0.34), vec3(0.22, 0.60, 0.82), 0.5 + 0.5 * sin(p.z * 0.045 + sign(p.x))); }
  /** low, high: how much this spot answers light from the street below and from the sky. */
  vec3 cityLight(vec3 p, vec3 n, float low, float high) {
    vec3 c = low * streetTone(p) * (0.085 + 0.95 * exp(-p.y / 12.0));
    c += high * vec3(0.105, 0.120, 0.205) * (0.75 + 0.25 * n.z);
    for (int i = 0; i < ${screens}; i++) {
      vec3 to = screenAt[i] - p;
      float d = dot(to, to);
      float seen = max(dot(n, to), 0.0) * max(-to.z, 0.0) / (d + 1.0);
      c += (low + high) * screenLight[i] * seen / (d + 30.0);
    }
    return c;
  }
  vec3 hazed(vec3 c, vec3 p, float depth, vec3 fog, float density) {
    float f = 1.0 - exp(-density * density * depth * depth);
    // The fog color is already in screen colors where the picture goes straight to the screen, as on phones
    float curve = linearToOutputTexel(vec4(0.5)).r > 0.6 ? 0.45 : 1.0;
    return mix(c, fog * pow(1.0 + vec3(2.3, 1.35, 1.1) * exp(-max(p.y, 0.0) / 24.0), vec3(curve)), f);
  }`

const HAZE = `
  #ifdef USE_FOG
    gl_FragColor.rgb = hazed(gl_FragColor.rgb, vPlace, vFogDepth, fogColor, fogDensity);
  #endif`

/** Our own haze, brighter near the street, takes the place of the plain fog. */
function addLight(shader: WebGLProgramParametersWithUniforms, screens: Glow[]) {
  shader.uniforms.screenAt = { value: screens.map(({ x, y, z }) => new Vector3(x, y, z)) }
  shader.uniforms.screenLight = { value: screens.map(({ color, h }) => new Color(color).multiplyScalar(h * h * 0.12)).map((c) => new Vector3(c.r, c.g, c.b)) }
  shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', HAZE)
}

export function wallMaterial(screens: Glow[], fine: boolean) {
  const material = new MeshBasicMaterial()
  const { walls, rooms } = loadSheets(fine)
  material.onBeforeCompile = (shader) => {
    addLight(shader, screens)
    shader.uniforms.walls = { value: walls }
    shader.uniforms.rooms = { value: rooms }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 bays; // across x, across z, floors, kind of wall
        attribute float seed;
        varying vec3 vPlace; varying vec3 vFace; varying vec2 vCell; varying vec2 vSize;
        flat varying float vKind; flat varying float vSeed;`)
      .replace('#include <uv_vertex>', `
        vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        bool sideways = abs(normal.x) > 0.5;
        vec2 count = vec2(sideways ? bays.y : bays.x, bays.z);
        vCell = uv * count;
        vSize = vec2(sideways ? size.z : size.x, size.y) / count;
        vKind = bays.w;
        vSeed = seed + (sideways ? 40.0 : 0.0) + normal.x * 7.0 + normal.z * 3.0;
        vFace = normal;
        vPlace = (instanceMatrix * vec4(position, 1.0)).xyz;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPlace; varying vec3 vFace; varying vec2 vCell; varying vec2 vSize;
        flat varying float vKind; flat varying float vSeed;
        uniform sampler2DArray walls; uniform sampler2DArray rooms;
        ${LIGHT(screens.length)}
        const vec3 ROOM = vec3(3.6, 3.0, 3.5);
        /** Which room is behind this window. The last four are curtains and blinds. */
        float roomOf(vec2 id) {
          float a = chance(id + vSeed + 5.0);
          float b = chance(id + vSeed + 9.0);
          if (vKind > 0.5 && vKind < 1.5) { return b > 0.72 ? 13.0 : a < 0.34 ? 6.0 : a < 0.56 ? 7.0 : a < 0.62 ? 8.0 : a < 0.78 ? 9.0 : a < 0.88 ? 10.0 : 11.0; }
          if (vKind > 2.5 && a > 0.45) return b > 0.7 ? 13.0 : 6.0 + floor(b * 7.1);
          return b > 0.55 ? 12.0 + floor(chance(id + vSeed + 13.0) * 4.0) : floor(a * 6.0);
        }
        float litAt(vec2 id) {
          float own = chance(id + vSeed);
          float level = chance(vec2(id.y, vSeed));
          float share = vKind < 0.5 ? 0.46 : vKind < 1.5 ? (level > 0.60 ? 0.84 : 0.16) : vKind < 2.5 ? 0.4 : 0.42;
          return step(1.0 - share, own) * (0.45 + 0.75 * chance(id + vSeed + 21.0));
        }`)
      .replace('#include <map_fragment>', `
        vec3 tint = diffuseColor.rgb;
        if (abs(vFace.y) > 0.5) {
          diffuseColor.rgb = tint * cityLight(vPlace, vFace, 0.0, 0.32);
        } else {
          vec2 id = floor(vCell);
          vec2 f = fract(vCell);
          vec2 dx = dFdx(vCell);
          vec2 dy = dFdy(vCell);
          // Pipes run the whole height, so on brick and concrete a column keeps its version
          float version = floor(chance(vec2(id.x, vKind > 1.5 ? 0.0 : id.y) + vSeed + 31.0) * 4.0);
          vec4 wall = textureGrad(walls, vec3(vCell, vKind * 4.0 + version), dx, dy);
          float which = roomOf(id);
          float lit = litAt(id);
          vec3 glowing = textureLod(rooms, vec3(0.5, 0.5, which), 9.0).rgb;
          vec3 c = tint * cityLight(vPlace, vFace, wall.r, wall.g) * 1.5 + tint * wall.b * glowing * lit * 1.5;
          if (wall.a > 0.01) {
            vec3 eye = vPlace - cameraPosition;
            float slant = max(dot(eye, -vFace), 0.02 * length(eye));
            vec3 ray = vec3(dot(eye, cross(vec3(0.0, 1.0, 0.0), vFace)) * ROOM.x / vSize.x, eye.y * ROOM.y / vSize.y, slant);
            vec2 at = f;
            float close = 1.0;
            float turned = step(0.5, chance(id + vSeed + 41.0)); // half of the rooms are mirrored
            if (which < 11.5) {
              vec3 p = vec3(f * ROOM.xy, 0.0);
              vec3 far = (step(0.0, ray) * ROOM - p) / (ray + 1e-5);
              vec3 hit = p + ray * min(min(far.x, far.y), far.z);
              close = 6.0 / (6.0 + hit.z); // the room pictures were taken from 6 m away
              at = 0.5 + (hit.xy / ROOM.xy - 0.5) * close;
            }
            if (turned > 0.5) at.x = 1.0 - at.x;
            vec3 inside = textureGrad(rooms, vec3(clamp(at, 0.01, 0.99), which), dx * close, dy * close).rgb;
            // Every room has its own lamp: warmer, cooler or dimmer than the picture
            float mood = chance(id + vSeed + 51.0);
            vec3 lamp = mood > 0.97 ? vec3(1.1, 0.42, 0.75) : mood > 0.91 ? vec3(0.45, 0.95, 1.1) : mix(vec3(1.08, 0.94, 0.78), vec3(0.92, 0.98, 1.05), mood);
            vec3 behind = inside * lamp * (lit * (which > 5.5 && which < 11.5 ? 0.85 : 1.6) * ${fine ? '1.0' : '1.35'} + 0.02);
            // The other side of the street in the glass, stronger the flatter the angle
            float mirror = 0.05 + 0.5 * pow(1.0 - clamp(slant / length(eye), 0.0, 1.0), 4.0);
            vec2 other = vec2(vPlace.z + vPlace.x, vPlace.y + 1.3) / vec2(3.1, 3.2) + 0.12 * sin(vPlace.yz * 1.7);
            float lamps = step(0.7, chance(floor(other) + 3.0)) * smoothstep(0.5, 0.2, abs(fract(other.x) - 0.5)) * smoothstep(0.5, 0.25, abs(fract(other.y) - 0.5));
            behind += mirror * (cityLight(vPlace, vFace, 0.5, 1.6) + lamps * vec3(0.5, 0.36, 0.24) * smoothstep(0.7, 0.1, max(length(dx), length(dy))));
            c += behind * wall.a;
          }
          diffuseColor.rgb = c;
        }`)
      .replace('#include <color_fragment>', '')
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `vec4 diffuseColor = vec4( diffuse, opacity );
        #if defined( USE_INSTANCING_COLOR ) || defined( USE_COLOR )
          diffuseColor.rgb *= vColor;
        #endif`)
  }
  return material
}

/** Balconies, ledges, fins, rails and masts: plain boxes that take the same light as the walls. */
export function trimMaterial(screens: Glow[]) {
  const material = new MeshBasicMaterial()
  material.onBeforeCompile = (shader) => {
    addLight(shader, screens)
    shader.uniforms.concrete = { value: groundTexture('wall') }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kind;\nvarying vec3 vPlace; varying vec3 vFace; flat varying float vKind;')
      .replace('#include <uv_vertex>', 'vKind = kind; vFace = normal; vPlace = (instanceMatrix * vec4(position, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPlace; varying vec3 vFace; flat varying float vKind; uniform sampler2D concrete;
        ${LIGHT(screens.length)}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 tint = diffuseColor.rgb;
        if (vKind > 1.5) {
          diffuseColor.rgb = tint * 1.6;
        } else {
          vec2 flatAt = abs(vFace.x) > 0.5 ? vPlace.zy : abs(vFace.y) > 0.5 ? vPlace.xz : vPlace.xy;
          if (vKind > 0.5) {
            float bar = flatAt.x / 0.14;
            float wide = fwidth(bar);
            float solid = mix(step(0.62, fract(bar)), step(0.5, chance(floor(gl_FragCoord.xy))), smoothstep(0.35, 0.7, wide));
            if (solid < 0.5) discard;
          }
          float grain = mix(0.8, texture2D(concrete, flatAt * 0.17 + 0.31).b, 0.8);
          float low = vFace.y < -0.5 ? 0.55 : vFace.y > 0.5 ? 0.0 : 0.26;
          float high = vFace.y > 0.5 ? 0.50 : vFace.y < -0.5 ? 0.02 : 0.24;
          diffuseColor.rgb = tint * grain * cityLight(vPlace, vFace, low, high) * 1.5;
        }`)
  }
  return material
}
