/**
 * 06 — I believe. A tall, dark room; the work hangs high and the camera looks
 * up to it. A shaft of light falls on the wall behind the work and grows the
 * longer the visitor stays still — moving dims it again. With Sound on, it
 * breathes with the music. At the artist's request the poster itself is
 * alive (shaders.king): its halo rays carry light outward, its sunburst
 * pulses, a glint crosses the lettering, its stars catch the light — only
 * the poster's own pixels, only their light, never moved or blurred.
 * Beside it hangs the lion with the Star of David — a cut-out, hung without a
 * mount, standing in the same light (added at the artist's request).
 * Interaction: stay a while.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../../content/story'
import { dwell, phaseOf } from '../../director/director'
import { audio } from '../../audio/engine'
import { createGhost, createMount, createWall, damp, fitArt, LIFE_U, look, placeCamera, pointInView, smooth, visibleHeight } from '../kit'
import { shaders } from '../shaders'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useArtTexture } from './common'

const shot = makeShot({ pos: [0, -0.6, 6.1], target: [0, 0.12, 0], arrive: [0, -1.2, 2.6], depart: [0, 1.4, 2.8], parallax: 0.12 })

export function Believe({ index, camera, reduced }: SceneProps) {
  const tex = useArtTexture('king')
  const lionTex = useArtTexture('lion')
  const P = CHAPTERS[index].palette

  const set = useMemo(() => {
    const wall = createWall(P, { span: 5, light: 1 })
    const mount = createMount('king', tex, 'believe', {
      fragment: shaders.king.fragment,
      uniforms: { uTime: { value: 0 }, uLive: { value: 0 }, uAudio: { value: 0 }, uLean: { value: new THREE.Vector2() } },
    })
    const lion = createMount('lion', lionTex, 'believe-lion')
    // BELIEVE, standing upright at the edge of the shaft: it gathers light
    // as the room grows still, and fades back when the visitor moves.
    const ghost = createGhost('BELIEVE', P, 0.12, P.ink)
    const group = new THREE.Group()
    group.add(wall.mesh, ghost.mesh, mount.group, lion.group)
    return { wall, mount, lion, ghost, group }
  }, [tex, lionTex, P])

  const p = useMemo(() => new THREE.Vector3(), [])
  const q = useMemo(() => new THREE.Vector3(), [])
  const glow = useMemo(() => ({ v: 0.2 }), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const D = restDepth(shot)
    const vh = visibleHeight(D)
    placeCamera(camera, shot, ph.enter, ph.exit, look, reduced)

    // The two works side by side, the lion a little smaller and lower.
    const art = f.portrait
      ? { fx: -0.2, fy: 0.13, ...fitArt('king', D, vh * f.aspect * 0.4, vh * 0.42, f.pxH) }
      : { fx: -0.07, fy: 0.085, ...fitArt('king', D, vh * f.aspect * 0.3, vh * 0.6, f.pxH) }
    const lion = f.portrait
      ? { ...fitArt('lion', D, vh * f.aspect * 0.36, art.h * 0.9, f.pxH) }
      : { ...fitArt('lion', D, vh * f.aspect * 0.3, art.h * 0.86, f.pxH) }
    pointInView(shot, f.aspect, art.fx, art.fy, D, p)
    set.mount.update(camera, p, art.w, art.h)
    set.mount.publish(camera, f.width, f.height, f.dpr)
    const gap = vh * (f.portrait ? 0.03 : 0.05)
    q.copy(p)
    q.x += art.w / 2 + gap + lion.w / 2
    q.y -= (art.h - lion.h) / 2
    set.lion.update(camera, q, lion.w, lion.h)
    set.lion.publish(camera, f.width, f.height, f.dpr)
    set.wall.setArts([set.mount])
    // The poster lives once the chapter has arrived; still in reduced motion.
    const life = set.mount.uniforms
    life.uTime.value = LIFE_U.uTime.value
    life.uLive.value = reduced ? 0 : damp(life.uLive.value, ph.enter >= 1 ? LIFE_U.uLive.value : 0, 1.5, dt)
    life.uAudio.value = damp(life.uAudio.value, audio.levels.rms, 6, dt)
    life.uLean.value.set(damp(life.uLean.value.x, look.x, 1.2, dt), damp(life.uLean.value.y, look.y, 1.2, dt))
    if (!reduced && ph.enter >= 1) stage.awakeUntil = Math.max(stage.awakeUntil, performance.now() + 100)

    // Stillness: time since arrival or the last movement, whichever is shorter.
    const still = Math.min(dwell(), (performance.now() - stage.lastMove) / 1000)
    const target = reduced ? 0.8 : 0.22 + 0.78 * smooth(still / 12) + audio.levels.rms * 0.35
    glow.v = damp(glow.v, target * (ph.enter >= 1 ? 1 : 0.3), still > 0.3 ? 0.6 : 2.5, dt)
    // One shaft over both works.
    set.wall.u.uShaft.value.set((p.x + q.x) / 2, (q.x - p.x) / 2 + art.w * 0.95, p.y + art.h * 2.2, glow.v)
    set.wall.u.uPool.value.set(p.x, p.y + art.h * 0.55, art.h * 0.9, 0.1 * glow.v)

    const gd = D + 1.2
    const gvh = visibleHeight(gd)
    const gem = Math.min(gvh * f.aspect * (f.portrait ? 0.16 : 0.13), (gvh * 0.96) / set.ghost.width)
    // Vertical: the baseline runs up the left edge; the word ascends into place.
    set.ghost.place(camera, shot, f.aspect, f.portrait ? 0.49 : 0.47, -0.48 - (reduced ? 0 : (1 - smooth(ph.enter)) * 0.25 + smooth(ph.exit) * 0.4), gd, gem, true)
    set.ghost.u.uOpacity.value = reduced ? 0.8 : 0.35 + 0.65 * glow.v
    set.ghost.u.uSweep.value = (dwell() * 0.07) % 1.6 - 0.3
    set.ghost.u.uSweepGain.value = reduced ? 0 : 0.4 * glow.v
  })

  return <primitive object={set.group} />
}
