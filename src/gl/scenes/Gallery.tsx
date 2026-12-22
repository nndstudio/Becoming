/**
 * Still becoming, the gallery (the artist's direction, 2026-12-10: "make my
 * artwork be the gallery and all artwork needs to fill the screen … floating
 * images aren't going to cut it"; "use the mouse to flow through the artwork,
 * glide at ease, without numbers").
 *
 * Redesigned (the artist, 2026-12-10: full screen "ruins my artwork"; "large
 * enough to fit within the view but a more editorial style layout, very
 * clean and very very modern"): an editorial spread on black. Every work is
 * whole, never cropped, as large as the page allows but never more than
 * MAX_UP times its natural size, to one side, its words to the other
 * (alternating). Movement 1 holds the closing words beside a work; movement
 * 2 is the collection, page after page, glided through with wheel, drag,
 * swipe or keys (director/glide.ts). In view, each work is alive: its own
 * pixel life and sequence of acts (gl/living.ts pulse, life.frag uSeq); the
 * work itself never floats or drifts. "View the whole work" opens it alive.
 * Reduced motion: still works, no settle.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ARTWORKS, GALLERY } from '../../content/story'
import { director, phaseOf } from '../../director/director'
import { glide, stepGlide } from '../../director/glide'
import { createMount, LIFE_U, smooth, visibleHeight, type Mount } from '../kit'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { createLiving } from '../living'
import { frameOf, useDeferredTextures } from './common'

const D = 6
/** The foot of the closing words on a phone, in CSS pixels at rest (their reveal moves nothing it reads). */
function wordsFoot() {
  const links = document.querySelector<HTMLElement>('.becoming-intro .outro-links')
  const copy = links?.closest<HTMLElement>('.becoming-intro')
  return links && copy ? copy.offsetTop + links.offsetTop + links.offsetHeight : 0
}

const MAX_UP = 1.35 // a work is never shown larger than this times its natural size (CSS pixels)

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

  const view = useMemo(() => ({ want: '', enter: 0, foot: 0, read: 0, since: new Map<number, number>() }), [])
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
    // the words can wrap anew as a font lands or the phone turns: looked at again now and then
    if (f.portrait && view.enter < 1 && Math.abs(now - view.read) > 0.4) {
      view.foot = wordsFoot()
      view.read = now
    }
    const on = !reduced && LIFE_U.uLive.value > 0

    /**
     * Hang work k whole, large, on its page `offset` screens from the middle:
     * an editorial spread, the work to one side and its words to the other
     * (DOM, App.css "gallery"). Never cropped, never enlarged past what its
     * file holds (MAX_UP times its natural size in CSS pixels).
     */
    const hang = (m: Mount, k: number, offset: number, side: number, t: number, cover = false) => {
      const a = ARTWORKS[GALLERY.ids[k]]
      const bw = a.crop[2] - a.crop[0]
      const bh = a.crop[3] - a.crop[1]
      const imgAR = (a.width * bw) / (a.height * bh)
      // The box the page gives the work.
      // The cover sits beside the closing words, clear of the headline.
      const boxW = f.portrait ? vw * 0.86 : vw * (cover ? 0.38 : 0.5)
      // On a phone it hangs under them, and above the hint to go on (2026-12-22: on a short iPhone the links lay across it).
      const under = view.foot + 18
      const room = f.height - Math.max(84, f.height * 0.115) - under
      const boxH = f.portrait ? (cover ? Math.min(vh * 0.34, (Math.max(90, room) / f.height) * vh) : vh * 0.52) : vh * (cover ? 0.6 : 0.74)
      let h = Math.min(boxH, boxW / imgAR)
      // No more than MAX_UP x its natural size (CSS pixels): small web copies stay crisp.
      h = Math.min(h, ((a.height * bh * MAX_UP) / f.height) * vh)
      const w = h * imgAR
      // A breath of life in its scale as it arrives, no drift, no crop.
      const settle = reduced ? 1 : 1 + 0.035 * Math.exp(-t * 1.6) + arrive * 0.03
      ;(m.uniforms.uCrop.value as THREE.Vector4).set(a.crop[0], a.crop[1], a.crop[2], a.crop[3])
      const cx = f.portrait ? 0 : side * vw * (cover ? 0.26 : 0.2)
      const top = cover && f.portrait ? vh * (0.5 - under / f.height) - h / 2 : 0
      const cy = f.portrait ? (cover ? Math.min(vh * -0.22, top) : vh * 0.12) : -vh * (cover ? 0.06 : 0.01)
      c.copy(camera.position).addScaledVector(fwd, D).addScaledVector(right, cx + offset * vw * 1.0)
      c.y += cy
      m.update(camera, c, w * settle, h * settle)
      return true
    }

    // Where each work stands: the cover first (movement 1), then the strip.
    const shift = view.enter // 0: the cover fills the screen; 1: the strip does
    set.mounts.forEach((m, k) => {
      let offset = Infinity
      let asCover = false
      if (k === GALLERY.cover && shift < 0.999) {
        offset = -shift
        asCover = true
      }
      // The strip: the cover's place is taken over; with it at work 0, glide.x.
      const s = k - glide.x + (1 - shift)
      if (Math.abs(s) < Math.abs(offset) && shift > 0.001) {
        offset = s
        asCover = false
      }
      const visible = Math.abs(offset) < 1.3 && set.ready.has(k)
      if (!visible) {
        m.group.visible = false
        if (view.since.has(k) && Math.abs(offset) >= 1.5) view.since.delete(k)
        return
      }
      if (!view.since.has(k)) view.since.set(k, now)
      const t = reduced ? 0 : now - view.since.get(k)!
      // The cover stands to the right of the closing words; then the works alternate.
      const side = asCover ? 1 : k % 2 ? -1 : 1
      m.group.visible = hang(m, k, offset, side, t, asCover)
      set.living[k].pulse(m, LIFE_U.uTime.value, t, on && Math.abs(offset) < 0.6)
    })
    if (on || Math.abs(glide.target - glide.x) > 1e-3 || Math.abs(goal - view.enter) > 1e-3) stage.awakeUntil = Math.max(stage.awakeUntil, performance.now() + 120)
  })

  return <primitive object={set.group} />
}
