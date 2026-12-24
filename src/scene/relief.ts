import { AddEquation, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, type Texture } from 'three'
import { SHOP_LAMPS, STREET_LAMPS } from './lights'
import { groundTexture, puddleTexture } from './textures'

const VERTEX = `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`

/** What every lamp adds to a rough or wet surface with this normal. */
const lamps = (count: number) => `
uniform vec3 lampAt[${count}];
uniform vec3 lampColor[${count}];
vec3 shine(vec3 at, vec3 n, float rough, vec3 albedo, float gloss) {
  vec3 view = normalize(cameraPosition - at);
  float a = max(rough * rough, 0.004);
  float a2 = a * a;
  float facing = max(dot(n, view), 0.05);
  vec3 total = vec3(0.0);
  for (int i = 0; i < ${count}; i++) {
    vec3 to = lampAt[i] - at;
    float d2 = dot(to, to);
    vec3 l = to * inversesqrt(d2);
    float lit = max(dot(n, l), 0.0);
    vec3 h = normalize(l + view);
    float nh = max(dot(n, h), 0.0);
    float d = nh * nh * (a2 - 1.0) + 1.0;
    float fresnel = 0.04 + 0.96 * pow(1.0 - max(dot(h, view), 0.0), 5.0);
    float mirror = min(a2 / (3.14159 * d * d), 60.0) * fresnel / (4.0 * mix(facing, 1.0, 0.25));
    total += lampColor[i] * lit * (albedo / 3.14159 + mirror * gloss) / (1.0 + d2 * 0.22);
  }
  return total;
}`

const lampUniforms = (list: typeof SHOP_LAMPS) => ({ lampAt: { value: list.map(({ at }) => at) }, lampColor: { value: list.map(({ color }) => color) } })

/** Baked light, plus live glints on the baked relief. The mesh carries no normals: they are all in the picture. */
export function shopMaterial(light: Texture, relief: Texture, yaw: number) {
  return new ShaderMaterial({
    uniforms: { light: { value: light }, relief: { value: relief }, turn: { value: [Math.cos(yaw), Math.sin(yaw)] }, ...lampUniforms(SHOP_LAMPS) },
    vertexShader: VERTEX,
    fragmentShader: `
uniform sampler2D light;
uniform sampler2D relief;
uniform vec2 turn;
varying vec2 vUv;
varying vec3 vWorld;
${lamps(SHOP_LAMPS.length)}
void main() {
  vec3 baked = texture2D(light, vUv).rgb;
  vec3 packed = texture2D(relief, vUv).rgb;
  vec2 f = packed.rg * 2.0 - 1.0;
  vec3 n = vec3(f, 1.0 - abs(f.x) - abs(f.y));
  float fold = max(-n.z, 0.0);
  n.x += n.x >= 0.0 ? -fold : fold;
  n.y += n.y >= 0.0 ? -fold : fold;
  n = normalize(vec3(n.x * turn.x + n.z * turn.y, n.y, -n.x * turn.y + n.z * turn.x));
  if (dot(n, cameraPosition - vWorld) < 0.0) n = -n;
  vec3 color = baked + shine(vWorld, n, clamp(packed.b, 0.16, 1.0), baked * 0.6 + 0.01, 1.0);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}`,
  })
}

/** A wet surface laid over the mirrored road: its relief, the puddles between, and every lamp's glint. */
export function wetMaterial(kind: 'road' | 'paving', lampCount = STREET_LAMPS.length) {
  const list = STREET_LAMPS.slice(0, lampCount)
  return new ShaderMaterial({
    uniforms: { relief: { value: groundTexture(kind === 'road' ? 'asphalt' : 'paving') }, puddles: { value: puddleTexture() }, ...lampUniforms(list) },
    vertexShader: VERTEX,
    transparent: true,
    depthWrite: false,
    // Glints are added to the mirror below; the dry parts also cover some of it
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    fragmentShader: `
uniform sampler2D relief;
uniform sampler2D puddles;
varying vec2 vUv;
varying vec3 vWorld;
${lamps(list.length)}
void main() {
  vec3 r = texture2D(relief, vWorld.xz / ${kind === 'road' ? '3.2' : '3.6'}).rgb;
  float dry = smoothstep(0.1, 0.85, texture2D(puddles, vec2((vWorld.x + 30.0) / 20.0, (120.0 - vWorld.z) / 20.0)).g);
  float far = length(cameraPosition - vWorld);
  float strength = ${kind === 'road' ? 'mix(0.04, 1.3, dry)' : 'mix(0.35, 1.0, dry)'} / (1.0 + far * 0.03);
  vec2 slope = (r.rg * 2.0 - 1.0) * strength;
  vec3 n = normalize(vec3(slope.x, 1.0, slope.y));
  ${kind === 'road'
    ? 'vec3 albedo = vec3(0.035, 0.036, 0.045); float rough = mix(0.10, 0.36, dry); float cover = 0.5 * dry / (1.0 + far * 0.03);'
    : 'vec3 albedo = vec3(0.10, 0.10, 0.12) * r.b; float rough = mix(0.16, 0.42, dry); float cover = mix(0.72, 0.93, dry);'}
  ${kind === 'road' ? `// Worn paint: a double line in the middle, a line at each side, two crossings
  vec2 soft = fwidth(vWorld.xz) + 0.01;
  float side = abs(vWorld.x);
  float line = max(smoothstep(0.06 + soft.x, 0.06, abs(side - 0.16)), smoothstep(0.07 + soft.x, 0.07, abs(side - 8.8)));
  float ahead = min(abs(vWorld.z + 41.0), abs(vWorld.z + 137.0));
  float crossing = smoothstep(1.7 + soft.y, 1.7, ahead);
  float bars = smoothstep(0.27 + soft.x, 0.27, abs(fract(vWorld.x / 1.1) - 0.5) * 1.1) * step(side, 8.6);
  line = mix(line, bars, crossing) * smoothstep(0.12, 0.55, texture2D(puddles, vWorld.xz / 5.3).g + (r.r - 0.5) * 0.9);
  albedo = mix(albedo, vec3(0.42, 0.44, 0.48), line * 0.8);
  cover = max(cover, line * 0.6);` : ''}
  vec3 color = shine(vWorld, n, rough, albedo, 1.0) + albedo * vec3(0.10, 0.11, 0.2);
  float edge = smoothstep(-149.0, -140.0, vWorld.z) * (1.0 - smoothstep(20.0, 45.0, vWorld.z));
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * edge * ${kind === 'road' ? '0.8' : '1.0'}, cover * edge);
}`,
  })
}
