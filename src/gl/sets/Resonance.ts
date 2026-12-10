/**
 * Resonance: Chapter II's world since the artist's direction of 2026-12-10
 * ("a beautiful scene rather than just having an acoustic and electric
 * guitar … energetic and calming at the same time … like a movie"). The
 * earlier rooms (Chapel, Bedroom, Guitars, Concert) are kept, unstaged, and
 * on the branch backup-chapter-ii-sets-2026-12-10.
 *
 * No props: a guitar told in light. Six strings (drawn by the chapter,
 * scenes/Beginning.tsx, and played by the visitor) cross a sound hole of
 * light and its rosette, held in the frame; behind them an endless field of
 * strings in depth, each vibrating with its band of the music (bass strings
 * with the low end, trebles with the highs), with light travelling along
 * them; dust drifting through it all. Calm in its slow drift and long light;
 * energetic in how every string answers the music. One world, lit six ways:
 *
 *   The pastor's son   a dark church: stained-glass shafts of colour
 *   Six years old      an afternoon room: one warm window beam, dust
 *   Music and faith    gold over deep blue: light falling straight down
 *   The first stage    black, one white spot, magenta haze, the music hits
 *   The boy within     dusk: violet, and the colours of the portrait rising
 *
 * A designed world built in code; never presented as footage. Its motion is
 * gentle (no flashes; the onset lift is small) and still with reduced motion.
 */
import * as THREE from 'three'
import { audio } from '../../audio/engine'
import type { SetContext, WorldSet } from './types'
import { hourLight } from '../../content/localtime'

/**
 * The six strings over the frame (drawn by scenes/Beginning): centre and span
 * as shares of the frame's width from its centre, the first string's height
 * and the gap as shares of its height. They run off the right edge from a
 * bridge of light, across the sound hole.
 */
export const LAYOUT = {
  wide: { cx: 0.285, span: 0.53, top: 0.08, gap: 0.032 },
  tall: { cx: 0.06, span: 0.9, top: 0.22, gap: 0.026 },
}
/** Where the sound hole sits on screen (uv, 0..1 from the bottom left): under the six strings. */
export const HOLE = { wide: { x: 0.75, y: 0.5 }, tall: { x: 0.45, y: 0.655 } }

interface Mood {
  top: string
  bottom: string
  shaft: string
  /** Angle of the light from vertical (radians; positive: from the upper right). */
  angle: number
  /** Width of the light (uv). */
  width: number
  /** Stained glass: the shafts carry colours. */
  glass: number
  ring: string
  strA: string
  strB: string
  dust: string
  /** How hard the field answers the music. */
  energy: number
  /** Colours rise and turn (the boy within). */
  hue: number
  /** How many of the field's strings show (0..1). */
  density: number
}

const MOODS: Record<number, Mood> = {
  0: { top: '#2a160b', bottom: '#070403', shaft: '#ffcf8a', angle: 0.42, width: 0.34, glass: 1, ring: '#f2c27a', strA: '#c98a3e', strB: '#fff0d2', dust: '#ffd9a0', energy: 0.8, hue: 0, density: 0.75 },
  1: { top: '#4a2c14', bottom: '#0d0805', shaft: '#ffd49a', angle: -0.5, width: 0.42, glass: 0, ring: '#ffdcae', strA: '#d9a066', strB: '#fff3dc', dust: '#ffe7bf', energy: 0.6, hue: 0, density: 0.55 },
  2: { top: '#0d1640', bottom: '#04050d', shaft: '#f4c867', angle: 0.0, width: 0.3, glass: 0, ring: '#f4c867', strA: '#6b86ff', strB: '#ffe3a0', dust: '#ffe7b0', energy: 0.85, hue: 0, density: 0.9 },
  4: { top: '#2a0620', bottom: '#030203', shaft: '#ffffff', angle: 0.12, width: 0.18, glass: 0, ring: '#ff3fa4', strA: '#ff2d95', strB: '#ffffff', dust: '#ffc6e6', energy: 1.5, hue: 0, density: 1 },
  5: { top: '#2b1846', bottom: '#06040b', shaft: '#ff9ad5', angle: -0.25, width: 0.4, glass: 0, ring: '#ffffff', strA: '#e7137d', strB: '#5fe0ff', dust: '#ffd1ef', energy: 0.7, hue: 1, density: 0.7 },
}

const FIELD = 220
const DUST = 2600
const SPAN = { x: 46, y: 14, z0: -2, z1: -70 }

const backdropVert = `varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.9999, 1.0); }`
const backdropFrag = `
uniform vec3 uTop; uniform vec3 uBottom; uniform vec3 uShaft; uniform vec3 uRing;
uniform float uAngle; uniform float uWidth; uniform float uGlass; uniform float uHue;
uniform float uTime; uniform float uAspect; uniform vec2 uHole; uniform vec3 uBridge; uniform float uLow; uniform float uRms; uniform float uOnset; uniform float uEnergy;
varying vec2 vUv;
vec3 hue(vec3 c, float a){ const vec3 k = vec3(0.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }
void main(){
  vec2 uv = vUv;
  vec3 col = mix(uBottom, uTop, smoothstep(-0.1, 1.05, uv.y));
  // The light: shafts from above, at an angle, breathing slowly.
  vec2 o = vec2(0.5 + tan(uAngle) * 0.9, 1.15);
  vec2 d = vec2(sin(uAngle), -cos(uAngle));
  vec2 rel = (uv - o) * vec2(uAspect, 1.0);
  float along = dot(rel, d);
  float across = dot(rel, vec2(-d.y, d.x));
  float beam = exp(-pow(across / (uWidth * (0.6 + along * 0.5)), 2.0));
  float bands = 0.55 + 0.45 * sin(across * 34.0 + uTime * 0.21) * sin(across * 13.0 - uTime * 0.13);
  float fall = smoothstep(1.9, 0.0, along);
  vec3 shaft = uShaft;
  if (uGlass > 0.5) {
    float cell = floor(across * 5.0 + 0.5);
    vec3 glass = cell == 0.0 ? vec3(1.0, 0.82, 0.45) : mod(cell, 4.0) < 1.0 ? vec3(0.95, 0.2, 0.22) : mod(cell, 4.0) < 2.0 ? vec3(0.25, 0.4, 1.0) : mod(cell, 4.0) < 3.0 ? vec3(1.0, 0.7, 0.2) : vec3(0.2, 0.8, 0.5);
    shaft = mix(shaft, glass, 0.38);
  }
  if (uHue > 0.5) shaft = hue(shaft, uTime * 0.12 + uv.y * 1.5);
  col += shaft * beam * bands * fall * (0.34 + uRms * 0.5 * uEnergy);
  // The sound hole: a dark mouth ringed with light, and its rosette.
  vec2 h = (uv - uHole) * vec2(uAspect, 1.0);
  float r = length(h);
  float R = 0.2 * (1.0 + uLow * 0.05 * uEnergy);
  col *= mix(0.22, 1.0, smoothstep(R - 0.05, R + 0.01, r));
  vec3 ring = uHue > 0.5 ? hue(uRing, atan(h.y, h.x) + uTime * 0.2) : uRing;
  float line = exp(-pow((r - R) / 0.0035, 2.0));
  float halo = exp(-pow((r - R) / 0.05, 2.0)) * 0.13;
  float a = atan(h.y, h.x);
  float beads = smoothstep(0.55, 0.9, 0.5 + 0.5 * cos(a * 48.0 + uTime * 0.05));
  float ros = exp(-pow((r - R * 1.14) / 0.006, 2.0)) * (0.25 + 0.6 * beads) + exp(-pow((r - R * 1.24) / 0.0025, 2.0)) * 0.6;
  col += ring * (line * (0.65 + uRms * 0.8) + halo * (1.0 + uLow * uEnergy) + ros * 0.4);
  col += ring * uOnset * 0.035 * uEnergy;
  // The bridge the strings start from: a short bar of light.
  float bx = exp(-pow((uv.x - uBridge.x) * uAspect / 0.0025, 2.0));
  float by = smoothstep(uBridge.y - 0.004, uBridge.y, uv.y) * smoothstep(uBridge.z + 0.004, uBridge.z, uv.y);
  col += ring * bx * by * 0.9 + ring * exp(-pow((uv.x - uBridge.x) * uAspect / 0.02, 2.0)) * by * 0.12;
  // The edges fall away.
  vec2 v = (uv - 0.5) * vec2(uAspect, 1.0);
  col *= 1.0 - smoothstep(0.55, 1.35, length(v)) * 0.75;
  gl_FragColor = vec4(col, 1.0);
#include <colorspace_fragment>
}`

const fieldVert = `
attribute vec4 aOff; // y, z, x shift, tilt
attribute vec3 aStr; // length, phase, band (0 bass .. 1 treble)
uniform float uTime; uniform float uLow; uniform float uMid; uniform float uHigh; uniform float uRms; uniform float uOnset; uniform float uEnergy; uniform float uDensity;
uniform float uNear; uniform float uFar;
varying float vV; varying float vGlow; varying float vFog; varying float vBand; varying float vShow; varying float vAmp; varying vec2 vScr;
void main(){
  float u = position.x + 0.5;
  float band = aStr.z;
  float level = mix(uLow, mix(uMid, uHigh, smoothstep(0.5, 1.0, band)), smoothstep(0.0, 0.5, band));
  float mode = 1.0 + floor(band * 3.0);
  float amp = (0.05 + level * 0.9 + uOnset * 0.25) * uEnergy * (0.6 + 0.4 * band);
  float w = sin(3.14159 * u * mode) * sin(uTime * (2.0 + band * 6.0) + aStr.y * 6.28);
  float sway = sin(uTime * 0.17 + aStr.y * 9.0) * 0.12;
  vec3 p = vec3((position.x * aStr.x) + aOff.z, w * amp * 0.35 + sway * sin(3.14159 * u), 0.0);
  float c = cos(aOff.w), s = sin(aOff.w);
  p.xy = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  p += vec3(0.0, aOff.x, aOff.y);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  float dist = distance(wp.xyz, cameraPosition);
  // A line of light a pixel or two wide at any depth.
  wp.y += position.y * max(0.012, dist * 0.0021) * (1.0 + band * 0.4);
  gl_Position = projectionMatrix * viewMatrix * wp;
  vScr = gl_Position.xy / gl_Position.w * 0.5 + 0.5;
  vV = position.y + 0.5;
  float pulse = fract(uTime * (0.035 + band * 0.05) + aStr.y);
  vGlow = exp(-pow((u - pulse) * 9.0, 2.0)) * (0.5 + uRms * 2.5 * uEnergy);
  vFog = smoothstep(uNear, uFar, dist);
  vBand = band;
  vShow = step(aStr.y, uDensity) * sin(3.14159 * u);
  vAmp = amp;
}`
const fieldFrag = `
uniform vec3 uStrA; uniform vec3 uStrB; uniform float uHue; uniform float uTime; uniform vec2 uHole; uniform float uAspect;
varying float vV; varying float vGlow; varying float vFog; varying float vBand; varying float vShow; varying float vAmp; varying vec2 vScr;
vec3 hue(vec3 c, float a){ const vec3 k = vec3(0.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }
void main(){
  float edge = 1.0 - abs(vV * 2.0 - 1.0);
  vec3 col = mix(uStrA, uStrB, vBand);
  if (uHue > 0.5) col = hue(col, uTime * 0.1 + vBand * 2.0);
  // The sound hole is the six strings' own; the words' side of the frame stays quiet.
  float hole = smoothstep(0.17, 0.34, length((vScr - uHole) * vec2(uAspect, 1.0)));
  float words = uAspect < 0.85 ? smoothstep(0.12, 0.42, vScr.y) : smoothstep(0.15, 0.55, vScr.x);
  float b = (0.13 + vAmp * 0.4 + vGlow * 1.4) * edge * edge * vShow * (1.0 - vFog) * mix(0.12, 1.0, hole) * mix(0.18, 1.0, words);
  gl_FragColor = vec4(col * b, 1.0);
#include <colorspace_fragment>
}`

const dustVert = `
attribute vec4 aSeed;
uniform float uTime; uniform float uOnset; uniform float uPx; uniform float uEnergy;
varying float vA;
void main(){
  vec3 p = position;
  float t = uTime * (0.04 + aSeed.x * 0.05);
  p.x += sin(t + aSeed.y * 6.28) * 1.2;
  p.y += mod(position.y + 7.0 + uTime * (0.05 + aSeed.z * 0.08), 14.0) - 7.0 - position.y;
  p.z += cos(t * 0.7 + aSeed.w * 6.28) * 0.8;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float d = -mv.z;
  gl_PointSize = uPx * (0.6 + aSeed.x * 1.6) * (1.0 + uOnset * 0.6 * uEnergy) / max(d, 0.5);
  vA = (0.35 + 0.65 * aSeed.w) * smoothstep(70.0, 20.0, d) * smoothstep(0.3, 2.0, d);
}`
const dustFrag = `
uniform vec3 uDust;
varying float vA;
void main(){
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, r);
  gl_FragColor = vec4(uDust * a * a * vA, 1.0);
#include <colorspace_fragment>
}`

export function resonance(): WorldSet {
  const group = new THREE.Group()
  const col = (c: string) => new THREE.Color(c)
  const m0 = MOODS[0]
  const tint = new THREE.Color()

  // The sky, the light and the sound hole: held to the screen behind everything.
  const bu = {
    uTop: { value: col(m0.top) },
    uBottom: { value: col(m0.bottom) },
    uShaft: { value: col(m0.shaft) },
    uRing: { value: col(m0.ring) },
    uAngle: { value: m0.angle },
    uWidth: { value: m0.width },
    uGlass: { value: m0.glass },
    uHue: { value: 0 },
    uTime: { value: 0 },
    uAspect: { value: 1.6 },
    uHole: { value: new THREE.Vector2(HOLE.wide.x, HOLE.wide.y) },
    uBridge: { value: new THREE.Vector3() },
    uLow: { value: 0 },
    uRms: { value: 0 },
    uOnset: { value: 0 },
    uEnergy: { value: 1 },
  }
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ vertexShader: backdropVert, fragmentShader: backdropFrag, uniforms: bu, depthTest: false, depthWrite: false }),
  )
  backdrop.frustumCulled = false
  backdrop.renderOrder = -100
  group.add(backdrop)

  // The field of strings, in depth.
  const fu = {
    uTime: bu.uTime,
    uLow: bu.uLow,
    uMid: { value: 0 },
    uHigh: { value: 0 },
    uRms: bu.uRms,
    uOnset: bu.uOnset,
    uEnergy: bu.uEnergy,
    uDensity: { value: m0.density },
    uNear: { value: 8 },
    uFar: { value: 64 },
    uStrA: { value: col(m0.strA) },
    uStrB: { value: col(m0.strB) },
    uHue: bu.uHue,
    uHole: bu.uHole,
    uAspect: bu.uAspect,
  }
  const geo = new THREE.InstancedBufferGeometry()
  const line = new THREE.PlaneGeometry(1, 1, 96, 1)
  geo.index = line.index
  geo.setAttribute('position', line.getAttribute('position'))
  geo.instanceCount = FIELD
  const off = new Float32Array(FIELD * 4)
  const str = new Float32Array(FIELD * 3)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  for (let i = 0; i < FIELD; i++) {
    const z = SPAN.z0 + (SPAN.z1 - SPAN.z0) * Math.pow(rnd(), 0.8)
    // Strings come in courses of six, like a neck seen from the side.
    const course = Math.floor(rnd() * 14)
    const y = (course / 13 - 0.5) * SPAN.y + (i % 6) * 0.09 + (rnd() - 0.5) * 0.4
    off.set([y, z, (rnd() - 0.5) * 12, (rnd() - 0.5) * 0.16 + (course % 2 ? 0.05 : -0.05)], i * 4)
    str.set([SPAN.x * (0.6 + rnd() * 0.6), rnd(), (i % 6) / 5], i * 3)
  }
  geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4))
  geo.setAttribute('aStr', new THREE.InstancedBufferAttribute(str, 3))
  const field = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({ vertexShader: fieldVert, fragmentShader: fieldFrag, uniforms: fu, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  field.frustumCulled = false
  field.renderOrder = 1
  group.add(field)

  // Dust in the light.
  const du = { uTime: bu.uTime, uOnset: bu.uOnset, uEnergy: bu.uEnergy, uPx: { value: 60 }, uDust: { value: col(m0.dust) } }
  const dg = new THREE.BufferGeometry()
  const dp = new Float32Array(DUST * 3)
  const ds = new Float32Array(DUST * 4)
  for (let i = 0; i < DUST; i++) {
    dp.set([(rnd() - 0.5) * 34, (rnd() - 0.5) * 14, 6 - rnd() * 66], i * 3)
    ds.set([rnd(), rnd(), rnd(), rnd()], i * 4)
  }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3))
  dg.setAttribute('aSeed', new THREE.BufferAttribute(ds, 4))
  const dust = new THREE.Points(
    dg,
    new THREE.ShaderMaterial({ vertexShader: dustVert, fragmentShader: dustFrag, uniforms: du, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  dust.frustumCulled = false
  dust.renderOrder = 2
  group.add(dust)

  const fogColor = col(m0.bottom)
  let onset = 0
  let shown = 0

  return {
    group,
    fog: fogColor,
    fogNear: 20,
    fogFar: 80,
    parallax: 0.35,
    view(env, n, aspect, portrait) {
      // Each passage carries the camera a little further along the strings.
      const side = env % 2 ? -1 : 1
      const pos = new THREE.Vector3(side * (0.6 + n * 0.25), 0.4 + (portrait ? 0.4 : 0), 8 - n * 1.4)
      const target = new THREE.Vector3(side * -0.8 + (aspect > 1 ? 0.6 : 0), 0, pos.z - 20)
      return { pos, target }
    },
    mood(env) {
      shown = env
      const m = MOODS[env] ?? m0
      // Each world's own light, tinted by the hour where the visitor is.
      const h = hourLight()
      bu.uTop.value.set(m.top).lerp(tint.set(h.sky), h.mix)
      bu.uBottom.value.set(m.bottom).lerp(tint.set(h.sky).multiplyScalar(0.3), h.mix * 0.6)
      bu.uShaft.value.set(m.shaft).lerp(tint.set(h.shaft), h.mix)
      bu.uRing.value.set(m.ring)
      bu.uAngle.value = m.angle + h.lean
      bu.uWidth.value = m.width * h.width
      bu.uGlass.value = m.glass
      bu.uHue.value = m.hue
      bu.uEnergy.value = m.energy * h.energy
      fu.uDensity.value = m.density
      fu.uStrA.value.set(m.strA).lerp(tint.set(h.shaft), h.mix * 0.45)
      fu.uStrB.value.set(m.strB)
      du.uDust.value.set(m.dust).lerp(tint.set(h.shaft), h.mix * 0.5)
      fogColor.set(m.bottom)
    },
    update(c: SetContext) {
      const L = audio.levels
      const still = c.reduced
      bu.uTime.value = still ? 0 : c.time
      bu.uLow.value = still ? 0 : c.low
      fu.uMid.value = still ? 0 : L.mid
      fu.uHigh.value = still ? 0 : L.high
      bu.uRms.value = still ? 0 : c.rms
      // A note or a hit lifts everything a little, then lets go.
      onset = Math.max(onset * Math.exp(-c.dt * 5), still ? 0 : L.onset)
      bu.uOnset.value = onset
      // The whole field turns, very slowly.
      group.rotation.z = still ? 0 : Math.sin(c.time * 0.04) * 0.025
      void shown
    },
    follow(camera, aspect) {
      bu.uAspect.value = aspect
      const h = aspect < 0.85 ? HOLE.tall : HOLE.wide
      bu.uHole.value.set(h.x, h.y)
      const l = aspect < 0.85 ? LAYOUT.tall : LAYOUT.wide
      bu.uBridge.value.set(0.5 + l.cx - l.span / 2, 0.5 + l.top - 5 * l.gap - 0.02, 0.5 + l.top + 0.02)
      du.uPx.value = 60 * Math.min(2, window.devicePixelRatio || 1) * (camera.fov ? 32 / camera.fov : 1)
    },
  }
}
