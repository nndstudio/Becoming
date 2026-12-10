/**
 * V — The Breaking. Eight environments designed in code (gl/sets/Breaking.ts)
 * around the artist's own works, one hung in each scene (content/breaking.ts
 * artOf): whole, never cropped, to the right on wide screens and above the
 * words on tall ones, alive by their own recipes (content/life.ts; the hearts
 * beat with the chapter's heartbeat, audio/heart.ts). A work comes and goes
 * through an ink veil; in the last scene it gathers out of fragments.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { artOf, BREAKING_ART, BREAKING_STEPS } from '../../content/breaking'
import { ARTWORKS, type ArtworkId } from '../../content/story'
import { phaseOf } from '../../director/director'
import { audio } from '../../audio/engine'
import { createMount, damp, visibleHeight } from '../kit'
import type { SceneProps } from '../Stage'
import { frameOf, useDeferredTextures } from './common'
import { breakingWorld, workVeil } from '../sets/Breaking'

const D = 6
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
    group.add(world.mesh, veil.mesh)
    return { group, world, veil, mounts, loaded: BREAKING_ART.map(() => false) }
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

    // The work: the veil closes over the one leaving, then opens on the next.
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
    } else if (ready && want) st.open = Math.min(1, st.open + dt * speed * (st.shards ? 0.35 : 1))

    const vh = visibleHeight(D)
    const vw = vh * f.aspect
    set.mounts.forEach((m) => (m.group.visible = false))
    const showing = st.shown ? BREAKING_ART.indexOf(st.shown) : -1
    if (showing >= 0 && set.loaded[showing]) {
      const a = ARTWORKS[st.shown!]
      const ar = (a.width * (a.crop[2] - a.crop[0])) / (a.height * (a.crop[3] - a.crop[1]))
      let w: number
      let h: number
      let cx: number
      let cy: number
      if (f.portrait) {
        h = vh * 0.46
        w = Math.min(h * ar, vw * 0.88)
        h = w / ar
        cx = 0
        cy = vh * 0.5 - vh * 0.08 - h / 2
      } else {
        h = vh * 0.84
        w = Math.min(h * ar, vw * 0.46)
        h = w / ar
        cx = vw * 0.5 - vw * 0.07 - w / 2
        cy = -vh * 0.01
      }
      // A breath of movement: the work settles in as it is revealed.
      const settle = reduced ? 0 : (1 - st.open) * 0.03
      c.copy(camera.position).addScaledVector(fwd, D).addScaledVector(right, cx).addScaledVector(up, cy)
      const m = set.mounts[showing]
      m.update(camera, c, w * (1 + settle), h * (1 + settle))
      m.group.visible = true
      set.veil.mesh.position.copy(c).addScaledVector(fwd, -0.01)
      set.veil.mesh.quaternion.copy(camera.quaternion)
      set.veil.mesh.scale.set(w * 1.002 * (1 + settle), h * 1.002 * (1 + settle), 1)
      set.veil.mesh.visible = st.open < 0.999
      set.veil.u.uOpen.value = st.open
      set.veil.u.uShards.value = st.shards
      u.uArt.value.set(0.5 + cx / vw, 0.5 + cy / vh)
    } else {
      set.veil.mesh.visible = false
      u.uArt.value.set(f.portrait ? 0.5 : 0.72, f.portrait ? 0.72 : 0.5)
    }
  })

  return <primitive object={set.group} />
}
