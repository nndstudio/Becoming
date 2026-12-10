/**
 * 01 — Awakening. The title is set in space: BE, COMING and the full stop sit
 * at three depths between the wall and the hung work, so the visitor's
 * movement separates them. The work hangs in front of everything, untouched.
 * Interaction: look around (pointer parallax).
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../../content/story'
import { phaseOf } from '../../director/director'
import { createMount, createType, createWall, fitArt, FONT_IDENTITY, LIFE_U, look, placeCamera, pointInView, stagger, typePx, visibleHeight } from '../kit'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useArtTexture, useRestQuaternion } from './common'

const shot = makeShot({ pos: [-0.55, 0.1, 6], arrive: [1.6, 0.5, 2.4], depart: [-1.4, -0.3, 1.8], parallax: 0.5 })

export function Awakening({ index, camera, reduced }: SceneProps) {
  const tex = useArtTexture('color')
  const P = CHAPTERS[index].palette
  const rest = useRestQuaternion(shot)

  const set = useMemo(() => {
    const wall = createWall(P, { span: 3.4 })
    const mount = createMount('color', tex, 'awakening')
    const type = (text: string, color: string) =>
      createType({ text, font: FONT_IDENTITY, weight: 400, color, tracking: -0.035, height: 1, px: typePx(0.22) })
    const be = type('BE', P.ink)
    const coming = type('COMING', P.ink)
    const dot = type('.', P.accent)
    const group = new THREE.Group()
    group.add(wall.mesh, be.mesh, coming.mesh, dot.mesh, mount.group)
    ;[be, coming, dot].forEach((t) => t.mesh.quaternion.copy(rest))
    return { wall, mount, be, coming, dot, group }
  }, [tex, P, rest])

  const p = useMemo(() => new THREE.Vector3(), [])

  useFrame((state) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const D = restDepth(shot)
    placeCamera(camera, shot, ph.enter, ph.exit, look, reduced)

    // The work: right of centre on wide screens, above the title on tall ones.
    const vh = visibleHeight(D)
    const art = f.portrait
      ? { fx: 0, fy: 0.2, ...fitArt('color', D, vh * f.aspect * 0.84, vh * 0.4, f.pxH) }
      : { fx: 0.205, fy: 0.01, ...fitArt('color', D, vh * f.aspect * 0.36, vh * 0.66, f.pxH) }
    pointInView(shot, f.aspect, art.fx, art.fy, D, p)
    set.mount.update(camera, p, art.w, art.h)
    set.mount.publish(camera, f.width, f.height, f.dpr)
    set.wall.setArts([set.mount])
    set.wall.u.uPool.value.set(p.x, p.y + art.h * 0.4, Math.max(art.w, art.h) * 1.6, 0.12)

    // The title, at three depths behind the work. Sized by share of the
    // viewport at each depth, so depth reads as parallax, not as scale.
    // As large as the room allows: COMING and its stop end before the work does.
    const x0 = f.portrait ? -0.42 : -0.445
    const artLeft = art.fx - art.w / 2 / (vh * f.aspect)
    const em = f.portrait ? Math.min(0.1, (0.84 * f.aspect) / (set.coming.width + 0.42)) : Math.min(0.2, ((artLeft - 0.035 - x0) * f.aspect) / (set.coming.width + 0.42))
    const lines: [THREE.Mesh, number, number, number][] = f.portrait
      ? [
          [set.be.mesh, x0, -0.06, D + 1.1],
          [set.coming.mesh, x0, -0.15, D + 0.55],
        ]
      : [
          [set.be.mesh, x0, 0.135, D + 1.1],
          [set.coming.mesh, x0, -0.035, D + 0.55],
        ]
    for (const [mesh, fx, fy, depth] of lines) {
      pointInView(shot, f.aspect, fx, fy, depth, mesh.position)
      const s = em * visibleHeight(depth)
      mesh.scale.setScalar(s)
    }
    // The full stop floats nearer than the words, in the accent colour.
    const comingDepth = lines[1][3]
    const dotDepth = D + 0.2
    const comingWidthFx = (set.coming.width * em * visibleHeight(comingDepth)) / (visibleHeight(comingDepth) * f.aspect)
    pointInView(shot, f.aspect, lines[1][1] + comingWidthFx + 0.004, lines[1][2], dotDepth, set.dot.mesh.position)
    set.dot.mesh.scale.setScalar(em * visibleHeight(dotDepth))

    // Kinetic: BE, COMING and the stop rise out of their own baselines as the
    // chapter arrives (staggered by depth), and are drawn up out again as it
    // leaves. Every nine seconds a band of the work's light passes along them.
    const words = [set.be, set.coming, set.dot]
    const ease = (x: number) => 1 - Math.pow(1 - x, 4)
    words.forEach((w, i) => {
      const inP = reduced ? 1 : ease(stagger(ph.enter, i, 3, 0.45))
      const outP = reduced ? 0 : stagger(ph.exit, 2 - i, 3, 0.3)
      w.u.uReveal.value = inP + outP
      const t = LIFE_U.uTime.value
      const cycle = (t % 9) / 2.2
      w.u.uSweep.value = reduced ? -1 : -0.3 + cycle * 1.6 - i * 0.12
      w.u.uSweepGain.value = reduced ? 0 : 0.55
      w.u.uGlow.value.set(P.accent)
    })
  })

  return <primitive object={set.group} />
}
