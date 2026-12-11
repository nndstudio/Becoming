/**
 * V — The Breaking. The artist's dark works are the room (the artist,
 * 2026-12-10: "make sure the dark artwork is the background … come to life
 * like the other stories"): each covers the frame, alive by its own recipe
 * (content/life.ts; the hearts beat with the chapter's heartbeat,
 * audio/heart.ts) and drifting slowly, with its subject away from the words
 * and a shade under them. Where a
 * scene has no work (the title, the treatment) its environment designed in
 * code (gl/sets/Breaking.ts) is the room. Works come and go through an ink
 * veil across the frame; in the last scene it gathers out of fragments.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { artOf, BREAKING_ART, BREAKING_STEPS } from '../../content/breaking'
import { ARTWORKS, type ArtworkId } from '../../content/story'
import { phaseOf } from '../../director/director'
import { audio } from '../../audio/engine'
import { createMount, damp, look, visibleHeight } from '../kit'
import type { SceneProps } from '../Stage'
import { frameOf, useDeferredTextures } from './common'
import { breakingWorld, workVeil } from '../sets/Breaking'

const D = 6
const DRIFT = 48 // seconds for one pass across a work (then back)

/**
 * How each work fills the frame: where its heart is (image space, y down;
 * the drift centres on it), how close the view comes (1 = cover; paintings
 * of land and sky stay wide so their brushwork is not magnified), and how
 * deep the shade under the words is on a bright work.
 */
const FOCUS: Partial<Record<ArtworkId, [x: number, y: number, zoom: number, shade: number]>> = {
  n41: [0.5, 0.5, 1, 1.15],
  n46: [0.56, 0.3, 1.18, 1],
  n44: [0.42, 0.3, 1.18, 1],
  n45: [0.48, 0.36, 1.18, 1],
  n42: [0.46, 0.38, 1.12, 1.1],
  n47: [0.46, 0.38, 1.12, 1.1],
  n48: [0.5, 0.42, 1.1, 1],
  king: [0.62, 0.46, 1, 1.7],
  n39: [0.55, 0.3, 1, 1],
  n40: [0.4, 0.42, 1, 1],
  n43: [0.5, 0.38, 1.1, 1],
  n38: [0.5, 0.42, 1, 1.2],
}
/** Works that stand in a dusk over the whole frame (0..1). */
const DUSK: Partial<Record<ArtworkId, number>> = { n41: 0.86 }
const BLANK = (() => {
  const t = new THREE.DataTexture(new Uint8Array([5, 5, 6, 255]), 1, 1)
  t.needsUpdate = true
  return t
})()

export function Breaking({ index, camera, reduced }: SceneProps) {
  const set = useMemo(() => {
    const group = new THREE.Group()
    const world = breakingWorld()
    const veil = workVeil()
    const mounts = BREAKING_ART.map((id, k) => {
      const m = createMount(id, BLANK, `breaking-${k}`)
      m.group.children[0].visible = false // no panel edge: the work hangs in its world
      m.group.visible = false
      m.group.renderOrder = 20
      group.add(m.group)
      return m
    })
    const shadeU = { uPortrait: { value: 0 }, uAmount: { value: 0 }, uReach: { value: 0.6 }, uDusk: { value: 0 } }
    const shade = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: shadeU,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uPortrait, uAmount, uReach, uDusk; varying vec2 vUv;
void main(){
  float side = mix(1.0 - smoothstep(0.0, uReach, vUv.x), 1.0 - smoothstep(0.0, uReach, vUv.y), uPortrait);
  float a = min(0.94, (0.8 * side * side * (3.0 - 2.0 * side) + 0.12) * uAmount);
  // Dusk: the whole frame in shadow, deepest at the edges (the opening scene).
  float vig = smoothstep(0.25, 0.85, length(vUv - 0.5) * 1.4);
  a = max(a, min(0.9, uDusk * (0.62 + 0.35 * vig)));
  gl_FragColor = vec4(0.02, 0.02, 0.024, a);
}`,
      }),
    )
    shade.renderOrder = 30
    veil.mesh.renderOrder = 40
    group.add(world.mesh, shade, veil.mesh)
    return { group, world, veil, shade, shadeU, mounts, loaded: BREAKING_ART.map(() => false) }
  }, [])

  const textures = useDeferredTextures(
    BREAKING_ART,
    (i, t) => {
      set.mounts[i].setTexture(t)
      set.loaded[i] = true
    },
    (i) => {
      set.mounts[i].setTexture(BLANK)
      set.loaded[i] = false
    },
  )

  const st = useMemo(() => ({ scene: -1, since: 0, mix: 1, from: 0, at: 0, shown: null as ArtworkId | null, open: 0, shards: 0, beat: -1, want: new Set<number>() }), [])
  const fwd = useMemo(() => new THREE.Vector3(), [])
  const right = useMemo(() => new THREE.Vector3(), [])
  const up = useMemo(() => new THREE.Vector3(), [])
  const c = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) {
      if (st.want.size) {
        st.want.clear()
        textures.ensure(st.want)
      }
      return
    }
    const f = frameOf(state)
    const time = state.clock.elapsedTime
    const step = BREAKING_STEPS[ph.beat] ?? BREAKING_STEPS[0]
    const want = artOf(step)

    // Hold on the GPU only the work in view and the ones either side.
    if (ph.beat !== st.beat) {
      st.beat = ph.beat
      st.want.clear()
      for (const b of [ph.beat - 1, ph.beat, ph.beat + 1, ph.beat + 2]) {
        const s = BREAKING_STEPS[b]
        const a = s && artOf(s)
        if (a) st.want.add(BREAKING_ART.indexOf(a))
      }
      textures.ensure(st.want)
    }

    // The world: a new scene comes in through an ink edge.
    const u = set.world.u
    if (step.scene !== st.scene) {
      st.from = st.scene < 0 ? step.scene : st.scene
      st.mix = st.scene < 0 || reduced ? 1 : 0
      st.scene = step.scene
      st.since = 0
      if (st.from !== step.scene) st.at = 0
    }
    st.mix = Math.min(1, st.mix + dt / 2.4)
    st.since += dt
    st.at = reduced ? step.at : damp(st.at, step.at, 0.35, dt)
    u.uTime.value = reduced ? 20 : time
    u.uAspect.value = f.aspect
    u.uA.value = st.from
    u.uB.value = step.scene
    u.uMix.value = st.mix * st.mix * (3 - 2 * st.mix)
    u.uAt.value = st.at
    u.uSince.value = reduced ? 30 : st.since
    u.uLevel.value = audio.levels.rms
    u.uPortrait.value = f.portrait ? 1 : 0

    // The camera rests; the works and the world move.
    camera.position.set(0, 0, D)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    camera.getWorldDirection(fwd)
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)

    // The work: an ink veil closes over the frame, then opens on the next
    // work (or on the world, where the scene has none).
    const k = want ? BREAKING_ART.indexOf(want) : -1
    const ready = k < 0 || set.loaded[k]
    const speed = reduced ? 30 : 1 / 1.1
    if (st.shown !== want) {
      st.open = Math.max(0, st.open - dt * speed * 1.4)
      if (st.open <= 0 && ready) {
        st.shown = want
        // In the last scene the work gathers out of fragments.
        st.shards = step.scene === 7 ? 1 : 0
      }
    } else if (ready) st.open = Math.min(1, st.open + dt * speed * (st.shards ? 0.35 : 1))

    const vh = visibleHeight(D)
    const vw = vh * f.aspect
    set.mounts.forEach((m) => (m.group.visible = false))
    const showing = st.shown ? BREAKING_ART.indexOf(st.shown) : -1
    const full = showing >= 0 && set.loaded[showing]
    if (full) {
      // The work is the room (as in the story chapters): it covers the frame,
      // alive, and drifts slowly from one part of it to another. Its subject
      // stands on the side away from the words.
      const a = ARTWORKS[st.shown!]
      const fr = FOCUS[st.shown!] ?? [0.5, 0.45, 1.1, 1]
      const ar = (a.width * (a.crop[2] - a.crop[0])) / (a.height * (a.crop[3] - a.crop[1]))
      const phase = reduced ? 0.5 : 0.5 - 0.5 * Math.cos((time / DRIFT) * Math.PI)
      const breathe = reduced ? 1 : 1 + 0.04 * (0.5 - 0.5 * Math.cos((time / 23) * Math.PI))
      // Arriving, the work settles from a little closer.
      const zoom = fr[2] * (f.portrait ? 1.12 : 1) * breathe * (1 + (reduced ? 0 : (1 - st.open) * 0.05))
      let su = 1
      let sv = 1
      if (ar > f.aspect) su = f.aspect / ar
      else sv = ar / f.aspect
      su /= zoom
      sv /= zoom
      const sx = fr[0] + (reduced ? 0 : look.x * 0.01)
      const sy = fr[1] + (phase - 0.5) * 0.08 - (reduced ? 0 : look.y * 0.01)
      // Where the subject should sit on screen: right of centre on wide
      // screens, in the upper part on tall ones.
      const px = f.portrait ? 0.5 : 0.64
      const py = f.portrait ? 0.34 : 0.46
      const u0 = THREE.MathUtils.clamp(sx - su * px, 0, 1 - su)
      const v0 = THREE.MathUtils.clamp(sy - sv * py, 0, 1 - sv)
      const m = set.mounts[showing]
      const base = a.crop
      const bw = base[2] - base[0]
      const bh = base[3] - base[1]
      ;(m.uniforms.uCrop.value as THREE.Vector4).set(base[0] + bw * u0, base[1] + bh * v0, base[0] + bw * (u0 + su), base[1] + bh * (v0 + sv))
      c.copy(camera.position).addScaledVector(fwd, D)
      m.update(camera, c, vw, vh)
      m.group.visible = true
      u.uArt.value.set(f.portrait ? 0.5 : 0.64, f.portrait ? 0.66 : 0.5)
    } else {
      u.uArt.value.set(f.portrait ? 0.5 : 0.72, f.portrait ? 0.72 : 0.5)
    }
    // The veil covers the whole frame while it is not open.
    c.copy(camera.position).addScaledVector(fwd, D - 0.02)
    set.veil.mesh.position.copy(c)
    set.veil.mesh.quaternion.copy(camera.quaternion)
    set.veil.mesh.scale.set(vw * 1.01, vh * 1.01, 1)
    set.veil.mesh.visible = st.open < 0.999
    set.veil.u.uOpen.value = st.open
    set.veil.u.uShards.value = st.shards
    // The shade under the words, over the work: the left on wide screens, the foot on tall ones.
    c.copy(camera.position).addScaledVector(fwd, D - 0.01)
    set.shade.position.copy(c)
    set.shade.quaternion.copy(camera.quaternion)
    set.shade.scale.set(vw * 1.01, vh * 1.01, 1)
    set.shadeU.uPortrait.value = f.portrait ? 1 : 0
    // A bright work (Jesus is King) takes a deeper, wider shade so the words read over it.
    const bright = (FOCUS[st.shown!]?.[3] ?? 1) > 1.4
    set.shadeU.uReach.value = damp(set.shadeU.uReach.value, bright ? (f.portrait ? 0.98 : 0.82) : 0.6, 2, dt)
    set.shadeU.uAmount.value = damp(set.shadeU.uAmount.value, full && step.kind !== 'title' ? (FOCUS[st.shown!]?.[3] ?? 1) : 0, 1.2, dt)
    // The opening scene's bright work (the road under a summer sky) stands in
    // the dark of the storm (the artist, 2026-12-11: "dark / black … Using
    // light colors for that beginning section isn't good"): a dusk over the
    // whole frame, the work itself unaltered beneath it.
    set.shadeU.uDusk.value = damp(set.shadeU.uDusk.value, full && st.shown && DUSK[st.shown] ? DUSK[st.shown]! : 0, 1.2, dt)
    set.shade.visible = set.shadeU.uAmount.value > 0.002 || set.shadeU.uDusk.value > 0.002
    if (import.meta.env.DEV) (window as unknown as { __breaking: typeof set }).__breaking = set
  })

  return <primitive object={set.group} />
}
