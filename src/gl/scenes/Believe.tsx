/**
 * 06 — I believe. A tall, dark room; the work hangs high and the camera looks
 * up to it. A shaft of light falls on the wall behind the work and grows the
 * longer the visitor stays still — moving dims it again. With Sound on, it
 * breathes with the music. The light is on the wall; the work is untouched.
 * Interaction: stay a while.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../../content/story'
import { dwell, phaseOf } from '../../director/director'
import { audio } from '../../audio/engine'
import { createMount, createWall, damp, fitArt, look, placeCamera, pointInView, smooth, visibleHeight } from '../kit'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useArtTexture } from './common'

const shot = makeShot({ pos: [0, -0.6, 6.1], target: [0, 0.12, 0], arrive: [0, -1.2, 2.6], depart: [0, 1.4, 2.8], parallax: 0.12 })

export function Believe({ index, camera, reduced }: SceneProps) {
  const tex = useArtTexture('king')
  const P = CHAPTERS[index].palette

  const set = useMemo(() => {
    const wall = createWall(P, { span: 5, light: 1 })
    const mount = createMount('king', tex, 'believe')
    const group = new THREE.Group()
    group.add(wall.mesh, mount.group)
    return { wall, mount, group }
  }, [tex, P])

  const p = useMemo(() => new THREE.Vector3(), [])
  const glow = useMemo(() => ({ v: 0.2 }), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const D = restDepth(shot)
    const vh = visibleHeight(D)
    placeCamera(camera, shot, ph.enter, ph.exit, look, reduced)

    const art = f.portrait
      ? { fx: 0, fy: 0.13, ...fitArt('king', D, vh * f.aspect * 0.74, vh * 0.5, f.pxH) }
      : { fx: 0, fy: 0.085, ...fitArt('king', D, vh * f.aspect * 0.5, vh * 0.6, f.pxH) }
    pointInView(shot, f.aspect, art.fx, art.fy, D, p)
    set.mount.update(camera, p, art.w, art.h)
    set.mount.publish(camera, f.width, f.height, f.dpr)
    set.wall.setArts([set.mount])

    // Stillness: time since arrival or the last movement, whichever is shorter.
    const still = Math.min(dwell(), (performance.now() - stage.lastMove) / 1000)
    const target = reduced ? 0.8 : 0.22 + 0.78 * smooth(still / 12) + audio.levels.rms * 0.35
    glow.v = damp(glow.v, target * (ph.enter >= 1 ? 1 : 0.3), still > 0.3 ? 0.6 : 2.5, dt)
    set.wall.u.uShaft.value.set(p.x, art.w * 0.95, p.y + art.h * 2.2, glow.v)
    set.wall.u.uPool.value.set(p.x, p.y + art.h * 0.55, art.h * 0.9, 0.1 * glow.v)
  })

  return <primitive object={set.group} />
}
