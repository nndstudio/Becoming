/**
 * 07 — Still becoming. The camera has stepped back: the whole exhibition hangs
 * on one long wall. Pointing at (or focusing) a work lights the wall beneath
 * it; choosing it travels back to its chapter, the transition starting from
 * the work itself.
 * Interaction: choose a work to return to it (HTML buttons over each work).
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS, WORKS } from '../../content/story'
import { phaseOf } from '../../director/director'
import { createMount, createWall, cropAspect, damp, fitArt, look, placeCamera, pointInView, visibleHeight } from '../kit'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useArtTexture } from './common'

const shot = makeShot({ pos: [0, 0.3, 7.6], target: [0, 0.05, 0], arrive: [0, 0.6, 3.4], depart: [0, 0.4, 2.4], parallax: 0.3 })

export function Becoming({ index, camera, reduced }: SceneProps) {
  const P = CHAPTERS[index].palette
  const textures = [useArtTexture('color'), useArtTexture('ink'), useArtTexture('ornament'), useArtTexture('king')]

  const set = useMemo(() => {
    const wall = createWall(P, { span: 4 })
    const mounts = WORKS.map((w, i) => createMount(w.art, textures[i], `becoming-${i}`))
    const group = new THREE.Group()
    group.add(wall.mesh, ...mounts.map((m) => m.group))
    return { wall, mounts, group }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [P, ...textures])

  const p = useMemo(() => new THREE.Vector3(), [])
  const pool = useMemo(() => ({ x: 0, y: 0, gain: 0 }), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const D = restDepth(shot)
    const vh = visibleHeight(D)
    const vw = vh * f.aspect
    placeCamera(camera, shot, ph.enter, ph.exit, look, reduced)

    if (f.portrait) {
      // Two by two.
      const cellW = vw * 0.4
      const cellH = vh * 0.2
      set.mounts.forEach((m, i) => {
        const s = fitArt(m.art, D, cellW, cellH, f.pxH)
        pointInView(shot, f.aspect, i % 2 ? 0.22 : -0.22, i < 2 ? 0.02 : -0.24, D, p)
        m.update(camera, p, s.w, s.h)
      })
    } else {
      // One row, equal heights, generous gaps, hung on a common centre line.
      const gap = vw * 0.035
      const aspects = set.mounts.map((m) => cropAspect(m.art))
      const total = aspects.reduce((a, b) => a + b, 0)
      const h0 = Math.min(vh * 0.3, (vw * 0.84 - gap * 3) / total)
      const sizes = set.mounts.map((m) => fitArt(m.art, D, vw, h0, f.pxH))
      const row = sizes.reduce((a, s) => a + s.w, 0) + gap * 3
      let x = -row / 2
      set.mounts.forEach((m, i) => {
        const s = sizes[i]
        pointInView(shot, f.aspect, (x + s.w / 2) / vw, -0.1, D, p)
        m.update(camera, p, s.w, s.h)
        x += s.w + gap
      })
    }
    set.mounts.forEach((m) => m.publish(camera, f.width, f.height, f.dpr))
    set.wall.setArts(set.mounts)

    const h = stage.hover
    const target = h >= 0 ? set.mounts[h] : null
    if (target) {
      pool.x = damp(pool.x, target.center.x, 6, dt)
      pool.y = damp(pool.y, target.center.y - target.h * 0.2, 6, dt)
    }
    pool.gain = damp(pool.gain, target ? 0.22 : 0, 4, dt)
    set.wall.u.uPool.value.set(pool.x, pool.y, vh * 0.32, pool.gain)
  })

  return <primitive object={set.group} />
}
