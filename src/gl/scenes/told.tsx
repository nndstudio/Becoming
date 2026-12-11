/**
 * A told chapter: the artist's works are the room, one per scene or passage,
 * each covering the frame, alive by its own recipe (content/life.ts) and
 * drifting slowly with its subject away from the words, a shade under them.
 * Where a step has no work, the chapter's environment designed in code is
 * the room. Works come and go through an ink veil across the frame; in the
 * chapter's last scene a work gathers out of fragments.
 *
 * Shared by V — The Breaking (scenes/Breaking.tsx) and IV — I believe
 * (scenes/Faith.tsx), each with its own steps, works, framing and world.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ARTWORKS, type ArtworkId } from '../../content/story'
import { phaseOf } from '../../director/director'
import { audio } from '../../audio/engine'
import { createMount, damp, look, visibleHeight } from '../kit'
import type { SceneProps } from '../Stage'
import { frameOf, useDeferredTextures } from './common'
import { workVeil } from '../sets/Breaking'
import { createTreated, modeOf, type Treats } from './treat'

const D = 6
const DRIFT = 48 // seconds for one pass across a work (then back)

/**
 * How each work fills the frame: where its heart is (image space, y down;
 * the drift centres on it), how close the view comes (1 = cover; paintings
 * of land and sky stay wide so their brushwork is not magnified), and how
 * deep the shade under the words is on a bright work. A treated work
 * (`treat`, scenes/treat.ts) is drawn by its treatment instead.
 */
export type Focus = Partial<Record<ArtworkId, [x: number, y: number, zoom: number, shade: number]>>

export interface ToldStep {
  scene: number
  kind: string
  at: number
}

/** The uniforms every told world shares (sets/Breaking.ts breakingWorld, sets/Faith.ts faithWorld). */
export interface ToldWorld {
  mesh: THREE.Mesh
  u: {
    uTime: { value: number }
    uAspect: { value: number }
    uA: { value: number }
    uB: { value: number }
    uMix: { value: number }
    uAt: { value: number }
    uSince: { value: number }
    uLevel: { value: number }
    uPortrait: { value: number }
    uArt: { value: THREE.Vector2 }
  }
}

export interface ToldConfig<S extends ToldStep> {
  key: string
  steps: S[]
  artOf: (step: S) => ArtworkId | null
  art: ArtworkId[]
  focus: Focus
  /** Works that stand in a dusk over the whole frame (0..1). */
  dusk?: Partial<Record<ArtworkId, number>>
  world: () => ToldWorld
  /** Works drawn whole-frame with a treatment of light (scenes/treat.ts). */
  treat?: Treats
  /** The scene in which a work gathers out of fragments. */
  shardsScene: number
  /** The veil's colour (the chapter's darkness). */
  veil?: string
}

const BLANK = (() => {
  const t = new THREE.DataTexture(new Uint8Array([5, 5, 6, 255]), 1, 1)
  t.needsUpdate = true
  return t
})()

export function makeTold<S extends ToldStep>(cfg: ToldConfig<S>) {
  const { steps, artOf, art: ART, focus: FOCUS, dusk: DUSK = {}, treat: TREAT = {} } = cfg
  return function Told({ index, camera, reduced }: SceneProps) {
    const set = useMemo(() => {
      const group = new THREE.Group()
      const world = cfg.world()
      const veil = workVeil()
      if (cfg.veil) veil.u.uColor.value.set(cfg.veil)
      const mounts = ART.map((id, k) => {
        const m = createMount(id, BLANK, `${cfg.key}-${k}`)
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
  // Dusk: the whole frame in shadow, deepest at the edges.
  float vig = smoothstep(0.25, 0.85, length(vUv - 0.5) * 1.4);
  a = max(a, min(0.9, uDusk * (0.62 + 0.35 * vig)));
  gl_FragColor = vec4(0.02, 0.02, 0.024, a);
}`,
        }),
      )
      shade.renderOrder = 30
      veil.mesh.renderOrder = 40
      const treated = createTreated()
      treated.mesh.renderOrder = 20
      group.add(world.mesh, treated.mesh, shade, veil.mesh)
      return { group, world, veil, shade, shadeU, mounts, treated, tex: ART.map(() => null as THREE.Texture | null), loaded: ART.map(() => false) }
    }, [])

    const textures = useDeferredTextures(
      ART,
      (i, t) => {
        set.mounts[i].setTexture(t)
        set.tex[i] = t
        set.loaded[i] = true
      },
      (i) => {
        set.mounts[i].setTexture(BLANK)
        set.tex[i] = null
        set.loaded[i] = false
      },
    )

    const st = useMemo(() => ({ scene: -1, since: 0, mix: 1, from: 0, at: 0, shown: null as ArtworkId | null, open: 0, shards: 0, beat: -1, want: new Set<number>() }), [])
    const fwd = useMemo(() => new THREE.Vector3(), [])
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
      const step = steps[ph.beat] ?? steps[0]
      const want = artOf(step)

      // Hold on the GPU only the work in view and the ones either side.
      if (ph.beat !== st.beat) {
        st.beat = ph.beat
        st.want.clear()
        for (const b of [ph.beat - 1, ph.beat, ph.beat + 1, ph.beat + 2]) {
          const s = steps[b]
          const a = s && artOf(s)
          if (a) st.want.add(ART.indexOf(a))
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

      // The work: an ink veil closes over the frame, then opens on the next
      // work (or on the world, where the step has none).
      const k = want ? ART.indexOf(want) : -1
      const ready = k < 0 || set.loaded[k]
      const speed = reduced ? 30 : 1 / 1.1
      if (st.shown !== want) {
        st.open = Math.max(0, st.open - dt * speed * 1.4)
        if (st.open <= 0 && ready) {
          st.shown = want
          // In the last scene the work gathers out of fragments.
          st.shards = step.scene === cfg.shardsScene ? 1 : 0
        }
      } else if (ready) st.open = Math.min(1, st.open + dt * speed * (st.shards ? 0.35 : 1))

      const vh = visibleHeight(D)
      const vw = vh * f.aspect
      set.mounts.forEach((m) => (m.group.visible = false))
      const showing = st.shown ? ART.indexOf(st.shown) : -1
      const full = showing >= 0 && set.loaded[showing]
      const tr = full ? TREAT[st.shown!] : undefined
      set.treated.mesh.visible = false
      if (tr) {
        // A treated work: the whole frame, its heart away from the words.
        const a = ARTWORKS[st.shown!]
        const ar = (a.width * (a.crop[2] - a.crop[0])) / (a.height * (a.crop[3] - a.crop[1]))
        const breathe = reduced ? 1 : 1 + 0.035 * (0.5 - 0.5 * Math.cos((time / 23) * Math.PI))
        const h = (f.portrait ? (tr.sizeTall ?? tr.size * 0.8) : tr.size) * breathe * (1 + (reduced ? 0 : (1 - st.open) * 0.05))
        const w = (h * ar) / f.aspect
        const hx = f.portrait ? 0.5 : 0.64
        const hy = f.portrait ? 0.3 : 0.46
        const phase = reduced ? 0.5 : 0.5 - 0.5 * Math.cos((time / DRIFT) * Math.PI)
        const x0 = hx - tr.x * w - (reduced ? 0 : look.x * 0.006)
        const y0 = hy - tr.y * h + (phase - 0.5) * 0.03 + (reduced ? 0 : look.y * 0.006)
        const T = set.treated
        T.u.uMap.value = set.tex[showing]
        ;(T.u.uCrop.value as THREE.Vector4).set(a.crop[0], a.crop[1], a.crop[2], a.crop[3])
        T.u.uRect.value.set(x0, y0, w, h)
        T.u.uHeart.value.set(hx, hy)
        T.u.uMode.value = modeOf(tr)
        T.u.uTime.value = reduced ? 20 : time
        T.u.uAspect.value = f.aspect
        T.u.uOpen.value = st.open
        c.copy(camera.position).addScaledVector(fwd, D)
        T.mesh.position.copy(c)
        T.mesh.quaternion.copy(camera.quaternion)
        T.mesh.scale.set(vw * 1.002, vh * 1.002, 1)
        T.mesh.visible = !!T.u.uMap.value
        u.uArt.value.set(hx, 1 - hy)
      } else if (full) {
        // The work is the room: it covers the frame, alive, and drifts slowly
        // from one part of it to another. Its subject stands on the side away
        // from the words.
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
      // A bright work takes a deeper, wider shade so the words read over it.
      const bright = (FOCUS[st.shown!]?.[3] ?? 1) > 1.4
      set.shadeU.uReach.value = damp(set.shadeU.uReach.value, bright ? (f.portrait ? 0.98 : 0.82) : 0.6, 2, dt)
      set.shadeU.uAmount.value = damp(set.shadeU.uAmount.value, full && step.kind !== 'title' ? (FOCUS[st.shown!]?.[3] ?? 1) : 0, 1.2, dt)
      set.shadeU.uDusk.value = damp(set.shadeU.uDusk.value, full && st.shown && DUSK[st.shown] ? DUSK[st.shown]! : 0, 1.2, dt)
      set.shade.visible = set.shadeU.uAmount.value > 0.002 || set.shadeU.uDusk.value > 0.002
      if (import.meta.env.DEV) (window as unknown as Record<string, unknown>)[`__${cfg.key}`] = set
    })

    return <primitive object={set.group} />
  }
}
