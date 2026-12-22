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
import { createType, createWall, FONT_CHAPTER, FONT_DISPLAY, look, placeCamera, pointInView, smooth, stagger, typePx, visibleHeight } from '../kit'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useRestQuaternion } from './common'

const shot = makeShot({ pos: [0, 0, 6], target: [0, 0, -1], arrive: [0, 0.6, 3], depart: [0.8, -0.4, 2.2], parallax: 0.9 })

// The sentence in two voices: what cannot be said, in condensed capitals
// that fill the dark; and the last words, in the story's italic, nearest
// the visitor and quietest.
const WORDS = [
  { text: 'NOT', italic: false, opacity: 1, em: 1.25, wide: [-0.44, 0.24, -1.4], tall: [-0.42, 0.3, -1.4] },
  { text: 'EVERYTHING', italic: false, opacity: 0.96, em: 1.25, wide: [-0.3, 0.08, -0.3], tall: [-0.42, 0.16, -0.3] },
  { text: 'CAN BE SAID', italic: false, opacity: 0.86, em: 1.25, wide: [-0.12, -0.09, 1.0], tall: [-0.42, 0.02, 1.0] },
  { text: 'in words.', italic: true, opacity: 0.72, em: 1, wide: [0.16, -0.26, 2.8], tall: [-0.2, -0.12, 2.8] },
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
        font: w.italic ? FONT_DISPLAY : FONT_CHAPTER,
        style: w.italic ? 'italic' : 'normal',
        weight: w.italic ? 700 : 400,
        color: P.ink,
        tracking: w.italic ? -0.02 : -0.01,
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
    // The slow approach: about half a metre over the first half minute (a whole one carried NOT off the page, under the top bar).
    const k = reduced ? 0 : smooth(dwell() / 30) * 0.47
    travel.pos.copy(shot.pos).setZ(shot.pos.z - k)
    travel.target.copy(shot.target).setZ(shot.target.z - k)
    placeCamera(camera, travel, ph.enter, ph.exit, look, reduced)

    // clear of the top bar on a wide screen, also once the camera has come nearer
    const em = f.portrait ? 0.072 : 0.122
    set.words.forEach((w, i) => {
      const [fx, fy, dz] = f.portrait ? WORDS[i].tall : WORDS[i].wide
      const depth = D + dz
      pointInView(shot, f.aspect, fx, fy, depth, w.mesh.position)
      w.mesh.scale.setScalar(em * WORDS[i].em * visibleHeight(depth))
      // Word by word out of the dark: each rises from its baseline as the
      // camera arrives; the last, italic, words wait longest, then a slow
      // light passes through them.
      const inP = reduced ? 1 : 1 - Math.pow(1 - stagger(ph.enter, i, WORDS.length, 0.62), 3)
      w.u.uReveal.value = inP + (reduced ? 0 : stagger(ph.exit, i, WORDS.length, 0.3))
      const last = i === WORDS.length - 1
      w.u.uSweep.value = last && !reduced ? -0.4 + ((dwell() * 0.18) % 1.8) : -1
      w.u.uSweepGain.value = last ? 0.5 : 0
    })
  })

  return <primitive object={set.group} />
}
