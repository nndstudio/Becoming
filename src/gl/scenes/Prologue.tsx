/**
 * 02 — Prologue. No artwork: the room is dark and the sentence hangs in
 * depth, word group by word group, the last words furthest away and quietest.
 * The camera travels slowly into the sentence while the visitor stays.
 * Interaction: steer through the words (pointer, wider parallax).
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../../content/story'
import { dwell, phaseOf } from '../../director/director'
import { createType, createWall, FONT_DISPLAY, look, placeCamera, pointInView, smooth, typePx, visibleHeight } from '../kit'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useRestQuaternion } from './common'

const shot = makeShot({ pos: [0, 0, 6], target: [0, 0, -1], arrive: [0, 0.6, 3], depart: [0.8, -0.4, 2.2], parallax: 0.9 })

const WORDS = [
  { text: 'Not', italic: false, opacity: 1, wide: [-0.36, 0.2, -1.4], tall: [-0.4, 0.24, -1.4] },
  { text: 'everything', italic: false, opacity: 0.94, wide: [-0.21, 0.06, -0.3], tall: [-0.36, 0.12, -0.3] },
  { text: 'can be said', italic: false, opacity: 0.82, wide: [-0.04, -0.09, 1.0], tall: [-0.3, 0.0, 1.0] },
  { text: 'in words.', italic: true, opacity: 0.58, wide: [0.13, -0.24, 2.8], tall: [-0.22, -0.12, 2.8] },
] as const

export function Prologue({ index, camera, reduced }: SceneProps) {
  const P = CHAPTERS[index].palette
  const rest = useRestQuaternion(shot)
  const travel = useMemo(() => ({ ...shot, pos: shot.pos.clone(), target: shot.target.clone() }), [])

  const set = useMemo(() => {
    const wall = createWall(P, { span: 4, light: 0.6 })
    wall.u.uShadow.value = 0
    // The room is deeper than the sentence: the furthest words hang well in front of it.
    wall.mesh.position.z = -7
    const group = new THREE.Group()
    group.add(wall.mesh)
    const words = WORDS.map((w) => {
      const t = createType({
        text: w.text,
        font: FONT_DISPLAY,
        style: w.italic ? 'italic' : 'normal',
        color: P.ink,
        tracking: -0.035,
        height: 1,
        px: typePx(0.2),
        opacity: w.opacity,
      })
      t.mesh.quaternion.copy(rest)
      group.add(t.mesh)
      return t
    })
    return { wall, words, group }
  }, [P, rest])

  useFrame((state) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const D = restDepth(shot)
    // The slow approach: about a metre over the first half minute.
    const k = reduced ? 0 : smooth(dwell() / 30) * 1.05
    travel.pos.copy(shot.pos).setZ(shot.pos.z - k)
    travel.target.copy(shot.target).setZ(shot.target.z - k)
    placeCamera(camera, travel, ph.enter, ph.exit, look, reduced)

    const em = f.portrait ? 0.072 : 0.13
    set.words.forEach((w, i) => {
      const [fx, fy, dz] = f.portrait ? WORDS[i].tall : WORDS[i].wide
      const depth = D + dz
      pointInView(shot, f.aspect, fx, fy, depth, w.mesh.position)
      w.mesh.scale.setScalar(em * visibleHeight(depth))
    })
  })

  return <primitive object={set.group} />
}
