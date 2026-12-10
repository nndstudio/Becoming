/**
 * Still becoming, the gallery (the artist's direction, 2026-12-10: "make my
 * artwork be the gallery and all artwork needs to fill the screen … floating
 * images aren't going to cut it"; "use the mouse to flow through the artwork,
 * glide at ease, without numbers").
 *
 * No wall and no frames: the work is the room. Movement 1 holds the closing
 * words over a work. Movement 2 is the collection side by side, each work
 * filling the screen, glided through with wheel, drag, swipe or keys
 * (director/glide.ts). Each work moves within its own panel more slowly than
 * the panel (a window sliding over it), and while it is in view it is alive:
 * its own pixel life and sequence of acts (gl/living.ts pulse, life.frag
 * uSeq), and a slow documentary drift across the part the screen cannot hold.
 * "View the whole work" opens it uncropped and alive (LiveArt).
 *
 * Fidelity: as in the story chapters, the one place a work is shown larger
 * than its native pixels (the artist's request). Reduced motion: no drift, no
 * acts, no inner parallax.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ARTWORKS, GALLERY } from '../../content/story'
import { director, phaseOf } from '../../director/director'
import { glide, stepGlide } from '../../director/glide'
import { createMount, LIFE_U, look, smooth, visibleHeight, type Mount } from '../kit'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { createLiving } from '../living'
import { frameOf, useDeferredTextures } from './common'

const D = 6
const DRIFT = 26 // seconds for one pass across a work's hidden part (then back)
const INNER = 0.4 // how much the work slides inside its panel as the panel passes
const ZOOM = 1.1 // a little more than cover, so the work has room to slide

export function Gallery({ index, camera, reduced }: SceneProps) {
  const set = useMemo(() => {
    const blank = new THREE.Texture()
    const mounts = GALLERY.ids.map((id, k) => {
      const m = createMount(id, blank, `gallery-${k}`)
      m.group.children[0].visible = false // no edge: the work is the room
      m.group.visible = false
      return m
    })
    const living = GALLERY.ids.map((id, k) => createLiving(id, k))
    const group = new THREE.Group()
    group.add(...mounts.map((m) => m.group))
    return { mounts, living, group, ready: new Set<number>() }
  }, [])

  const deferred = useDeferredTextures(
    GALLERY.ids,
    (i, t) => {
      set.mounts[i].setTexture(t)
      set.ready.add(i)
      stage.awakeUntil = performance.now() + 1500
    },
    (i) => set.ready.delete(i),
  )

  const view = useMemo(() => ({ want: '', enter: 0, since: new Map<number, number>() }), [])
  const fwd = useMemo(() => new THREE.Vector3(), [])
  const right = useMemo(() => new THREE.Vector3(), [])
  const c = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    // Hold the works in reach on the GPU (and the cover), fetched as the visitor approaches.
    const near = director.to >= index - 1
    const at = Math.round(glide.x)
    const key = near ? `${at}` : 'none'
    if (key !== view.want) {
      view.want = key
      const want = new Set<number>()
      if (near) for (const k of [GALLERY.cover, at - 2, at - 1, at, at + 1, at + 2]) if (k >= 0 && k < GALLERY.ids.length) want.add(k)
      deferred.ensure(want)
    }

    const ph = phaseOf(index)
    if (!ph.live) return
    stepGlide(dt, reduced)
    const f = frameOf(state)
    const now = state.clock.elapsedTime
    // Movement 1 → 2: the strip slides in after the cover, as one continuous wall.
    const goal = ph.beat >= 1 ? 1 : 0
    view.enter = reduced ? goal : view.enter + (goal - view.enter) * (1 - Math.exp(-dt * 3.2))

    camera.position.set(0, 0, D)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    camera.getWorldDirection(fwd)
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    const vh = visibleHeight(D)
    const vw = vh * f.aspect
    const arrive = reduced ? 0 : 1 - smooth(ph.enter)
    const on = !reduced && LIFE_U.uLive.value > 0

    /** Hang work k in a full-screen panel whose centre is `offset` screens from the middle. */
    const hang = (m: Mount, k: number, offset: number, t: number) => {
      const a = ARTWORKS[GALLERY.ids[k]]
      const bw = a.crop[2] - a.crop[0]
      const bh = a.crop[3] - a.crop[1]
      const imgAR = (a.width * bw) / (a.height * bh)
      let su = 1
      let sv = 1
      if (imgAR > f.aspect) su = f.aspect / imgAR
      else sv = imgAR / f.aspect
      const breathe = ZOOM * (reduced ? 1 : 1 + 0.03 * (0.5 - 0.5 * Math.cos((t / 19) * Math.PI)) + arrive * 0.06)
      su /= breathe
      sv /= breathe
      const tall = imgAR <= f.aspect
      const p = reduced ? 0.35 : 0.5 - 0.5 * Math.cos((t / DRIFT) * Math.PI)
      // The window slides over the work more slowly than the panel moves.
      const slide = reduced ? 0 : -offset * INNER * (1 - su)
      const cx = (tall ? 0.5 : THREE.MathUtils.lerp(0.2, 0.8, p)) + slide + (reduced ? 0 : look.x * 0.01)
      const cy = (tall ? THREE.MathUtils.lerp(0.12, 0.88, p) : 0.5) - (reduced ? 0 : look.y * 0.01)
      let u0 = THREE.MathUtils.clamp(cx - su / 2, 0, 1 - su)
      let u1 = u0 + su
      const v0 = THREE.MathUtils.clamp(cy - sv / 2, 0, 1 - sv)
      // The panel, clipped to the screen (its pixels never stretch).
      const l = Math.max(-0.5, offset - 0.5)
      const r = Math.min(0.5, offset + 0.5)
      if (r - l <= 1e-4) return false
      const cu = (x: number) => u0 + su * (x - (offset - 0.5))
      ;[u0, u1] = [cu(l), cu(r)]
      ;(m.uniforms.uCrop.value as THREE.Vector4).set(a.crop[0] + bw * u0, a.crop[1] + bh * v0, a.crop[0] + bw * u1, a.crop[1] + bh * (v0 + sv))
      c.copy(camera.position).addScaledVector(fwd, D).addScaledVector(right, ((l + r) / 2) * vw)
      m.update(camera, c, (r - l) * vw, vh)
      return true
    }

    // Where each work stands: the cover first (movement 1), then the strip.
    const shift = view.enter // 0: the cover fills the screen; 1: the strip does
    set.mounts.forEach((m, k) => {
      let offset = Infinity
      if (k === GALLERY.cover && shift < 0.999) offset = -shift
      // The strip: the cover's place is taken over; with it at work 0, glide.x.
      const s = k - glide.x + (1 - shift)
      if (Math.abs(s) < Math.abs(offset) && shift > 0.001) offset = s
      const visible = Math.abs(offset) < 1 && set.ready.has(k)
      if (!visible) {
        m.group.visible = false
        if (view.since.has(k) && Math.abs(offset) >= 1.5) view.since.delete(k)
        return
      }
      if (!view.since.has(k)) view.since.set(k, now)
      const t = reduced ? 0 : now - view.since.get(k)!
      m.group.visible = hang(m, k, offset, t)
      set.living[k].pulse(m, LIFE_U.uTime.value, t, on && Math.abs(offset) < 0.6)
    })
    if (on || Math.abs(glide.target - glide.x) > 1e-3 || Math.abs(goal - view.enter) > 1e-3) stage.awakeUntil = Math.max(stage.awakeUntil, performance.now() + 120)
  })

  return <primitive object={set.group} />
}
