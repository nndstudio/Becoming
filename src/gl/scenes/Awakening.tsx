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
import { createMount, createType, createWall, fitArt, FONT_GROTESK, look, placeCamera, pointInView, typePx, visibleHeight } from '../kit'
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
      createType({ text, font: FONT_GROTESK, weight: 800, color, tracking: -0.055, height: 1, px: typePx(0.19) })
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
    const em = f.portrait ? 0.085 : 0.155
    const x0 = f.portrait ? -0.42 : -0.445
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
  })

  return <primitive object={set.group} />
}
