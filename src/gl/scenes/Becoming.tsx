/**
 * Still becoming. The camera has stepped back: the exhibition's four works
 * hang on one long wall (movement 1). Choosing one travels back to its
 * chapter, the transition starting from the work itself.
 *
 * Movements 2–5 walk along the same wall to the collection: the artist's
 * works from the studio, hung salon-style in four bays. The camera moves
 * sideways, never closer; every work is capped at its native pixels, so the
 * small web copies hang small rather than soft. Choosing one opens it whole
 * in an HTML viewer.
 *
 * Collection textures load in the background (they never hold up the stage)
 * as the visitor approaches this chapter.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS, COLLECTION_BAYS, WORKS } from '../../content/story'
import { PALETTES } from '../../content/palettes'
import { director, phaseOf } from '../../director/director'
import { createMount, createWall, cropAspect, damp, fitArt, LIFE_U, look, placeCamera, pointInView, visibleHeight, type Mount, type Shot } from '../kit'
import { COLLECTION_HOVER, stage } from '../store'
import type { SceneProps } from '../Stage'
import { createLiving } from '../living'
import { frameOf, makeShot, restDepth, useArtTexture, useDeferredTextures } from './common'

const base = makeShot({ pos: [0, 0.3, 7.6], target: [0, 0.05, 0], arrive: [0, 0.6, 3.4], depart: [0, 0.4, 2.4], parallax: 0.3 })
const BAY_IDS = COLLECTION_BAYS.flat()

/** Hang `mounts` in justified rows inside a box, centred at (fx, fy) of the view. */
function hangRows(mounts: Mount[], rows: number, shot: Shot, aspect: number, D: number, pxH: number, box: { w: number; h: number; fy: number }, offsetX: number, p: THREE.Vector3, camera: THREE.Camera) {
  const vh = visibleHeight(D)
  const vw = vh * aspect
  const per = Math.ceil(mounts.length / rows)
  const gap = vw * (rows > 1 ? 0.05 : 0.03) // room for each work to float without touching its neighbour
  const rowH = (box.h - gap * (rows - 1)) / rows
  for (let r = 0; r < rows; r++) {
    const row = mounts.slice(r * per, (r + 1) * per)
    if (!row.length) continue
    const total = row.reduce((a, m) => a + cropAspect(m.art), 0)
    const h0 = Math.min(rowH, (box.w - gap * (row.length - 1)) / total)
    const sizes = row.map((m) => fitArt(m.art, D, cropAspect(m.art) * h0, h0, pxH))
    const width = sizes.reduce((a, s) => a + s.w, 0) + gap * (row.length - 1)
    const fy = box.fy + box.h / 2 / vh - (r + 0.5) * (rowH + gap) / vh + gap / 2 / vh
    let x = -width / 2
    row.forEach((m, i) => {
      const s = sizes[i]
      pointInView(shot, aspect, (x + s.w / 2) / vw, fy, D, p)
      p.x += offsetX
      m.update(camera, p, s.w, s.h)
      x += s.w + gap
    })
  }
}

export function Becoming({ index, camera, reduced }: SceneProps) {
  const P = CHAPTERS[index].palette
  const textures = [useArtTexture('color'), useArtTexture('ink'), useArtTexture('ornament'), useArtTexture('king')]

  const set = useMemo(() => {
    const wall = createWall(P, { span: 4 })
    const mounts = WORKS.map((w, i) => createMount(w.art, textures[i], `becoming-${i}`))
    const blank = new THREE.Texture()
    const collection = BAY_IDS.map((id, k) => createMount(id, blank, `col-${k}`))
    collection.forEach((m) => (m.group.visible = false))
    const group = new THREE.Group()
    group.add(wall.mesh, ...mounts.map((m) => m.group), ...collection.map((m) => m.group))
    // Every work is its own living world (gl/living.ts).
    const living = WORKS.map((w, i) => createLiving(w.art, 100 + i))
    const livingCol = BAY_IDS.map((id, k) => createLiving(id, k))
    return { wall, mounts, collection, living, livingCol, group }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [P, ...textures])

  const deferred = useDeferredTextures(
    BAY_IDS,
    (i, t) => {
      set.collection[i].setTexture(t)
      set.collection[i].group.visible = true
      stage.awakeUntil = performance.now() + 1500
    },
    (i) => (set.collection[i].group.visible = false),
  )
  // Which bays to hold on the GPU: the one in view and its neighbours.
  const want = useMemo(() => ({ key: '', set: new Set<number>() }), [])

  const shot: Shot = useMemo(() => ({ ...base, pos: base.pos.clone(), target: base.target.clone() }), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const pan = useMemo(() => ({ x: 0, init: false }), [])
  // How far each bay's works are into their entrance (reversed as they leave).
  const arrive = useMemo(() => COLLECTION_BAYS.map(() => 0).concat([0]), [])
  const pool = useMemo(() => ({ x: 0, y: 0, gain: 0, tint: new THREE.Color(), mix: new THREE.Color(), white: new THREE.Color(1, 1, 1) }), [])

  useFrame((state, dt) => {
    // Start fetching the collection a chapter or two ahead of arrival.
    {
      const near = director.to >= index - 2
      const at = director.to === index ? Math.max(0, director.beat - 1) : 0
      const key = near ? `${at}` : 'none'
      if (key !== want.key) {
        want.key = key
        want.set.clear()
        if (near)
          COLLECTION_BAYS.forEach((ids, b) => {
            if (Math.abs(b - at) > 1) return
            const start = COLLECTION_BAYS.slice(0, b).reduce((a, x) => a + x.length, 0)
            ids.forEach((_, j) => want.set.add(start + j))
          })
        deferred.ensure(want.set)
      }
    }
    const ph = phaseOf(index)
    if (!ph.live) {
      pan.init = false
      return
    }
    const f = frameOf(state)
    // The gallery hangs each work up to its natural size in CSS pixels (as a
    // browser shows an image), not its device pixels: on a Retina or phone
    // screen the device rule kept works at a half or a third of the layout
    // (the artist's request, 2026-12-10: "enlarge the artwork").
    const css = f.pxH / f.dpr
    const D = restDepth(base)
    const vh = visibleHeight(D)
    const vw = vh * f.aspect
    const bay = vw * 1.12 // one bay per screen width, a little wall between

    // The camera walks the wall: sideways only, never closer.
    const goal = ph.beat * bay
    if (!pan.init || ph.enter < 1 || reduced) pan.x = goal
    else pan.x = damp(pan.x, goal, 1.6, dt)
    pan.init = true
    shot.pos.copy(base.pos).setX(base.pos.x + pan.x)
    shot.target.copy(base.target).setX(base.target.x + pan.x)
    placeCamera(camera, shot, ph.enter, ph.exit, look, reduced)

    // Movement 1: the four works of the story.
    if (f.portrait) {
      const cellW = vw * 0.43
      const cellH = vh * 0.26
      set.mounts.forEach((m, i) => {
        const s = fitArt(m.art, D, cellW, cellH, css)
        pointInView(base, f.aspect, i % 2 ? 0.235 : -0.235, i < 2 ? 0.07 : -0.24, D, p)
        m.update(camera, p, s.w, s.h)
      })
    } else {
      const gap = vw * 0.035
      const total = set.mounts.reduce((a, m) => a + cropAspect(m.art), 0)
      const h0 = Math.min(vh * 0.44, (vw * 0.88 - gap * 3) / total)
      const sizes = set.mounts.map((m) => fitArt(m.art, D, vw, h0, css))
      let x = -(sizes.reduce((a, s) => a + s.w, 0) + gap * 3) / 2
      set.mounts.forEach((m, i) => {
        const s = sizes[i]
        pointInView(base, f.aspect, (x + s.w / 2) / vw, -0.1, D, p)
        m.update(camera, p, s.w, s.h)
        x += s.w + gap
      })
    }

    // Movements 2 on: the collection, one bay each.
    let k = 0
    COLLECTION_BAYS.forEach((ids, b) => {
      const mounts = set.collection.slice(k, k + ids.length)
      k += ids.length
      // Large: one row of three or four on a wide screen, two rows on a phone.
      const box = f.portrait ? { w: vw * 0.92, h: vh * 0.6, fy: -0.02 } : { w: vw * 0.9, h: vh * 0.64, fy: -0.04 }
      hangRows(mounts, f.portrait ? 2 : 1, base, f.aspect, D, css, box, (b + 1) * bay, p, camera)
    })

    // Life: each work's own choreography over its rest pose.
    const on = !reduced && LIFE_U.uLive.value > 0
    const t = LIFE_U.uTime.value
    arrive.forEach((a, b) => {
      arrive[b] = ph.beat === b && ph.enter >= 0.6 ? a + dt : Math.max(0, Math.min(a, 2.4) - dt * 1.6)
    })
    set.mounts.forEach((m, i) => set.living[i].animate(m, t, arrive[0], look, vh, on))
    k = 0
    COLLECTION_BAYS.forEach((ids, b) => {
      ids.forEach((_, j) => set.livingCol[k + j].animate(set.collection[k + j], t, arrive[b + 1], look, vh, on && set.collection[k + j].group.visible))
      k += ids.length
    })
    if (on) stage.awakeUntil = Math.max(stage.awakeUntil, performance.now() + 100)

    set.mounts.forEach((m) => m.publish(camera, f.width, f.height, f.dpr))
    set.collection.forEach((m) => m.publish(camera, f.width, f.height, f.dpr))

    // Shadows for the works on the bay in view.
    if (ph.beat === 0) set.wall.setArts(set.mounts)
    else {
      const start = COLLECTION_BAYS.slice(0, ph.beat - 1).reduce((a, b) => a + b.length, 0)
      set.wall.setArts(set.collection.slice(start, start + COLLECTION_BAYS[ph.beat - 1].length).filter((m) => m.group.visible))
    }

    // The chosen work's own light: a pool in its two colours (read from its
    // pixels, content/palettes.ts), from the side its light comes from,
    // turning slowly between them. The work itself is untouched.
    const h = stage.hover
    const target = h >= COLLECTION_HOVER ? set.collection[h - COLLECTION_HOVER] : h >= 0 ? set.mounts[h] : null
    if (target) {
      const pal = PALETTES[target.art]
      const lx = THREE.MathUtils.clamp(pal.light[0] * 8, -1, 1)
      const ly = THREE.MathUtils.clamp(pal.light[1] * 8, -1, 1)
      pool.x = damp(pool.x, target.center.x + lx * target.w * 0.35, 6, dt)
      pool.y = damp(pool.y, target.center.y + target.h * (-0.2 + ly * 0.3), 6, dt)
      const turn = reduced ? 0.3 : 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * ((2 * Math.PI) / 7))
      pool.tint.set(pal.colors[0]).lerp(pool.mix.set(pal.colors[1]), turn)
      pool.tint.multiplyScalar(1 / Math.max(0.05, pool.tint.r, pool.tint.g, pool.tint.b)).lerp(pool.white, 0.35)
      set.wall.u.uPoolColor.value.lerp(pool.tint, Math.min(1, dt * 4))
    }
    pool.gain = damp(pool.gain, target ? 0.34 : 0, 4, dt)
    set.wall.u.uPool.value.set(pool.x, pool.y, vh * (h >= COLLECTION_HOVER ? 0.2 : 0.32), pool.gain)
  })

  return <primitive object={set.group} />
}
