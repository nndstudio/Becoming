/**
 * The living collection (the artist's direction, 2026-12-10: "artworks
 * shouldn't just sit there … constant movement on each of them").
 *
 * Every work in "Still becoming" is its own small world, never a picture on a
 * wall. Each one is given, from its own seed, its recipe (content/life.ts) and
 * its colours (content/palettes.ts):
 *
 *   - a choreography: it floats free of the wall in its own Lissajous orbit,
 *     turns and leans on its own clock, drifts in depth, and tilts towards the
 *     visitor's pointer. No two share a rhythm;
 *   - an entrance: each work arrives its own way (rising, falling out of the
 *     dark, swinging in, sliding, unfolding) when its bay comes into view;
 *   - an aura: the work's own two colours breathing in the air behind it;
 *   - escaping pigment: motes of its colours stream from its edges, the way
 *     its own paint runs (the direction of its first flow), always behind it,
 *     never across it;
 *   - stronger pixel life on its own clock (life.frag uGain/uPhase), surging
 *     and ebbing so the movement never repeats mechanically;
 *   - its own animated sequence (content/sequences.ts, life.frag uSeq): it is
 *     painted into being as its bay arrives, then plays its acts in a loop.
 *
 * The pixels themselves stay the work's own: everything added sits behind the
 * work in depth and is occluded by it. Reduced motion and ?life=off show the
 * still, exact work with none of this.
 */
import * as THREE from 'three'
import type { ArtworkId } from '../content/story'
import { LIFE } from '../content/life'
import { PALETTES } from '../content/palettes'
import { sequenceOf, seqAt } from '../content/sequences'
import type { Mount } from './kit'

const MOTES = 28

/** A small deterministic random from an integer seed. */
function rand(seed: number) {
  let s = (seed * 9301 + 49297) % 233280
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

const auraVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const auraFragment = /* glsl */ `
uniform vec3 uA, uB;
uniform float uTime, uAlpha, uSeed;
uniform vec2 uInner;   // the work's half size, as a share of the aura's half size
varying vec2 vUv;
void main() {
  vec2 d = vUv * 2.0 - 1.0;
  // Distance outside the work's rectangle, so the light hugs its edges.
  vec2 o = max(abs(d) - uInner, 0.0) / max(1.0 - uInner, vec2(1e-3));
  float r = length(o);
  float fall = exp(-r * r * 5.0) * (1.0 - smoothstep(0.85, 1.0, max(abs(d.x), abs(d.y))));
  float ang = atan(d.y, d.x);
  float turn = 0.5 + 0.5 * sin(ang * 2.0 + uTime * (0.25 + uSeed * 0.2) + uSeed * 6.28);
  float beat = 0.72 + 0.28 * sin(uTime * (0.6 + uSeed * 0.5) + uSeed * 11.0);
  vec3 c = mix(uA, uB, turn);
  gl_FragColor = vec4(c, fall * uAlpha * beat);
  #include <colorspace_fragment>
}`

const moteVertex = /* glsl */ `
attribute vec4 aSeed;          // edge position, lifetime offset, speed, size
uniform float uTime, uSpread, uPx;
uniform vec2 uHalf, uDir;
varying float vLife;
varying float vMix;
void main() {
  float life = fract(uTime * (0.05 + aSeed.z * 0.07) + aSeed.y);
  // A point on the rectangle's edge, walked round by aSeed.x.
  float e = aSeed.x * 4.0;
  vec2 p;
  if (e < 1.0) p = vec2(mix(-1.0, 1.0, e), -1.0);
  else if (e < 2.0) p = vec2(1.0, mix(-1.0, 1.0, e - 1.0));
  else if (e < 3.0) p = vec2(mix(1.0, -1.0, e - 2.0), 1.0);
  else p = vec2(-1.0, mix(1.0, -1.0, e - 3.0));
  p *= uHalf;
  // Drift out with the work's own current, curling as it goes.
  vec2 n = normalize(p / max(uHalf, vec2(1e-4)) + 1e-4);
  vec2 dir = normalize(mix(n, uDir, 0.65));
  float dist = life * uSpread * (0.6 + aSeed.z);
  vec2 curl = vec2(-dir.y, dir.x) * sin(life * 6.0 + aSeed.y * 30.0) * uSpread * 0.12 * life;
  vec3 pos = vec3(p + dir * dist + curl, -0.06 - life * 0.05);
  vLife = life;
  vMix = aSeed.y;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uPx * (0.5 + aSeed.w) * (1.0 - life * 0.5) / -mv.z;
}`
const moteFragment = /* glsl */ `
uniform vec3 uA, uB;
uniform float uAlpha;
varying float vLife;
varying float vMix;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float d = dot(c, c);
  if (d > 1.0) discard;
  float soft = 1.0 - d;
  float fade = sin(vLife * 3.14159);
  gl_FragColor = vec4(mix(uA, uB, step(0.5, vMix)), soft * soft * fade * uAlpha);
  #include <colorspace_fragment>
}`

export type Entrance = 'rise' | 'fall' | 'swing' | 'slide' | 'unfold'
const ENTRANCES: Entrance[] = ['rise', 'fall', 'swing', 'slide', 'unfold']

export interface Living {
  aura: THREE.Mesh
  motes: THREE.Points
  /** Place the work (after mount.update has set its rest pose) at time t. */
  animate(mount: Mount, t: number, arrive: number, look: { x: number; y: number }, vh: number, on: boolean): void
  /** The work's own pixel life and sequence of acts only: no movement of the work, no aura (the full-screen gallery). */
  pulse(mount: Mount, t: number, arrive: number, on: boolean): void
}

export function createLiving(art: ArtworkId, k: number): Living {
  const r = rand(k * 7 + 3)
  const pal = PALETTES[art]
  const A = new THREE.Color(pal?.colors[0] ?? '#e7137d')
  const B = new THREE.Color(pal?.colors[1] ?? '#f4df1e')
  for (const c of [A, B]) {
    const hsl = { h: 0, s: 0, l: 0 }
    c.getHSL(hsl)
    c.setHSL(hsl.h, Math.min(1, hsl.s * 1.3 + 0.1), THREE.MathUtils.clamp(hsl.l, 0.35, 0.62))
  }
  // Its rhythm: periods between 7 and 19 s, never shared.
  const w = [0.33 + r() * 0.22, 0.27 + r() * 0.2, 0.18 + r() * 0.15, 0.12 + r() * 0.1]
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28]
  const amp = 0.55 + r() * 0.6
  const roll = (0.6 + r() * 1.1) * (r() < 0.5 ? -1 : 1) * (Math.PI / 180)
  const lean = 0.6 + r() * 0.7
  const entrance = ENTRANCES[k % ENTRANCES.length]
  const delay = r() * 0.7
  const depth = r() * 0.5
  // Its paint's own direction: the first flow in its recipe, else its light.
  const flow = LIFE[art]?.effects.find((e) => e.kind === 'flow') as { angle: number } | undefined
  const a = flow ? (flow.angle * Math.PI) / 180 : Math.atan2(-(pal?.light[1] ?? 0.3), pal?.light[0] ?? 0.4)
  const dir = new THREE.Vector2(Math.cos(a), -Math.sin(a))

  const auraU = {
    uA: { value: A.clone().lerp(new THREE.Color(1, 1, 1), 0.1) },
    uB: { value: B.clone() },
    uTime: { value: 0 },
    uAlpha: { value: 0 },
    uSeed: { value: r() },
    uInner: { value: new THREE.Vector2(0.6, 0.6) },
  }
  const aura = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({ vertexShader: auraVertex, fragmentShader: auraFragment, uniforms: auraU, transparent: true, depthWrite: false, toneMapped: false }),
  )
  aura.position.z = -0.12
  aura.renderOrder = -2

  const seeds = new Float32Array(MOTES * 4)
  for (let i = 0; i < MOTES; i++) seeds.set([r(), r(), r(), r()], i * 4)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3))
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
  const moteU = {
    uA: { value: A },
    uB: { value: B },
    uTime: { value: 0 },
    uSpread: { value: 1 },
    uPx: { value: 40 },
    uHalf: { value: new THREE.Vector2(0.5, 0.5) },
    uDir: { value: dir },
    uAlpha: { value: 0 },
  }
  const motes = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: moteVertex, fragmentShader: moteFragment, uniforms: moteU, transparent: true, depthWrite: false, toneMapped: false }))
  motes.frustumCulled = false
  motes.renderOrder = -1

  // Its sequence (content/sequences.ts).
  const seq = sequenceOf(art)
  const seqRad = (seq.angle * Math.PI) / 180
  const seqSeed = r()

  const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3)

  return {
    aura,
    motes,
    animate(mount, t, arrive, look, vh, on) {
      const g = mount.group
      if (!aura.parent) g.add(aura, motes)
      const life = mount.uniforms as Record<string, THREE.IUniform | undefined>
      if (!on) {
        aura.visible = motes.visible = false
        g.scale.set(1, 1, 1)
        if (life.uGain) life.uGain.value = 1
        return
      }
      aura.visible = motes.visible = true
      const e = ease((arrive - delay) / 1.6)
      const out = 1 - e
      // Choreography: a free orbit, a turn and a lean, all on its own clock.
      const s = vh * 0.014 * amp
      const fx = Math.sin(t * w[0] + ph[0]) * s + Math.sin(t * w[2] * 2.3 + ph[2]) * s * 0.35
      const fy = Math.sin(t * w[1] + ph[1]) * s * 0.8
      const fz = (Math.sin(t * w[3] + ph[3]) * 0.5 + 0.5) * 0.18 * amp
      let ox = fx
      let oy = fy
      let oz = -fz - depth
      let rz = Math.sin(t * w[2] + ph[2]) * roll
      let sx = 1
      switch (entrance) {
        case 'rise':
          oy -= out * vh * 0.35
          break
        case 'fall':
          oz -= out * 2.4
          break
        case 'swing':
          rz += out * 0.35 * Math.sign(roll)
          oy += out * vh * 0.12
          break
        case 'slide':
          // Out of the depth on a diagonal, settling in its place.
          ox += out * vh * 0.06 * Math.sign(roll)
          oy += out * vh * 0.06
          oz -= out * 1.2
          break
        case 'unfold':
          sx = Math.max(0.001, e)
          break
      }
      g.translateX(ox)
      g.translateY(oy)
      g.translateZ(oz)
      g.rotateY(look.x * 0.14 * lean)
      g.rotateX(-look.y * 0.1 * lean)
      g.rotateZ(rz)
      g.scale.set(sx, 1, 1)
      // Not yet arrived (or long gone): out of sight, never peeking into another bay.
      if (e <= 0.002) g.scale.setScalar(1e-4)
      g.updateMatrixWorld()

      // The aura and the pigment, sized from the work.
      const half = new THREE.Vector2(mount.w / 2, mount.h / 2)
      const pad = Math.max(mount.w, mount.h) * 0.45
      aura.scale.set(mount.w + pad * 2, mount.h + pad * 2, 1)
      auraU.uInner.value.set(mount.w / (mount.w + pad * 2), mount.h / (mount.h + pad * 2))
      auraU.uTime.value = t
      auraU.uAlpha.value = 0.16 * e
      moteU.uTime.value = t
      moteU.uHalf.value.copy(half)
      moteU.uSpread.value = Math.max(mount.w, mount.h) * 0.7
      moteU.uPx.value = vh * 34
      moteU.uAlpha.value = 0.55 * e

      this.pulse(mount, t, arrive, true)
    },
    pulse(mount, t, arrive, on) {
      const life = mount.uniforms as Record<string, THREE.IUniform | undefined>
      if (!on) {
        if (life.uGain) life.uGain.value = 1
        if (life.uSeq) (life.uSeq.value as THREE.Vector4).set(0, 0, 0, 0)
        return
      }
      // Stronger pixel life, surging and ebbing on its own clock.
      if (life.uGain) life.uGain.value = 1.7 + 0.9 * Math.sin(t * w[3] * 0.8 + ph[0])
      if (life.uPhase) life.uPhase.value = ph[1] * 7

      // Its sequence: painted in as the bay arrives, then its acts in turn.
      if (life.uSeq && life.uSeqF) {
        const local = arrive - delay
        const u = life.uSeq.value as THREE.Vector4
        ;(life.uSeqF.value as THREE.Vector4).set(seq.focus[0], seq.focus[1], Math.cos(seqRad), Math.sin(seqRad))
        // DEV: QA can hold every work on one act (window.__seq = { act, y }).
        const qa = import.meta.env.DEV ? (window as unknown as { __seq?: { act: number; y: number } }).__seq : undefined
        if (qa) u.set(qa.act, qa.y, 1, seqSeed)
        else {
          const [k, y, seed] = seqAt(seq, local, seqSeed)
          u.set(k, y, 1, seed)
        }
      }
    },
  }
}
