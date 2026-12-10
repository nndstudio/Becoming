/**
 * 04 — I listen. Stillness: a small drawing on a wide pale wall, and one taut
 * string running the width of the room below it. Crossing the string plucks
 * it — a physically modelled standing wave, and, with Sound on, a tone
 * synthesised by the audio engine. A soundtrack makes it ring in sympathy.
 * Interaction: touch the string.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../../content/story'
import { phaseOf } from '../../director/director'
import { audio } from '../../audio/engine'
import { createGhost, createMount, createWall, fitArt, look, placeCamera, pointInView, smooth, visibleHeight } from '../kit'
import { shaders } from '../shaders'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useArtTexture, useRestQuaternion } from './common'

const shot = makeShot({ pos: [-0.35, -0.05, 6], arrive: [0, 0, 3], depart: [-1.2, 0.2, 2.2], parallax: 0.18 })
// E minor pentatonic, two octaves from E3: the string is "fretted" by where it is touched.
const NOTES = [164.81, 196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33]

export function Listen({ index, camera, reduced }: SceneProps) {
  const tex = useArtTexture('ink')
  const P = CHAPTERS[index].palette
  const rest = useRestQuaternion(shot)

  const set = useMemo(() => {
    const wall = createWall(P, { span: 4 })
    const mount = createMount('ink', tex, 'listen')
    const u = {
      uSince: { value: 100 },
      uPos: { value: 0.5 },
      uAmp: { value: 0 },
      uAudio: { value: 0 },
      uTime: { value: 0 },
      uThickness: { value: 0.004 },
      uColor: { value: new THREE.Color('#2b2a26') },
      uOpacity: { value: 1 },
    }
    const string = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1, 320, 1),
      new THREE.ShaderMaterial({ vertexShader: shaders.string.vertex, fragmentShader: shaders.string.fragment, uniforms: u }),
    )
    string.quaternion.copy(rest)
    string.frustumCulled = false
    // LISTEN, set deep in the room: it trembles with the string and the music.
    const ghost = createGhost('LISTEN', P, 0.09, P.ink)
    const group = new THREE.Group()
    group.add(wall.mesh, ghost.mesh, mount.group, string)
    return { wall, mount, string, u, ghost, group }
  }, [tex, P, rest])

  const mem = useMemo(() => ({ py: 0, px: 0, t: 0, ndcY: 0 }), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const ndc = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const D = restDepth(shot)
    const vh = visibleHeight(D)
    placeCamera(camera, shot, ph.enter, ph.exit, look, reduced)

    const art = f.portrait
      ? { fx: 0, fy: 0.17, ...fitArt('ink', D, vh * f.aspect * 0.84, vh * 0.32, f.pxH) }
      : { fx: 0.17, fy: 0.08, ...fitArt('ink', D, vh * f.aspect * 0.32, vh * 0.42, f.pxH) }
    pointInView(shot, f.aspect, art.fx, art.fy, D, p)
    set.mount.update(camera, p, art.w, art.h)
    set.mount.publish(camera, f.width, f.height, f.dpr)
    set.wall.setArts([set.mount])
    set.wall.u.uPool.value.set(p.x, p.y + art.h * 0.6, Math.max(art.w, art.h) * 1.9, 0.14)

    // The string spans the room, a little in front of the wall, below the work.
    const sd = D - 0.25
    const svh = visibleHeight(sd)
    pointInView(shot, f.aspect, 0, f.portrait ? -0.12 : -0.25, sd, set.string.position)
    const length = svh * f.aspect * 1.3
    set.string.scale.set(length, 1, 1)
    set.u.uThickness.value = (1.6 * svh) / f.height
    set.u.uTime.value = state.clock.elapsedTime
    set.u.uSince.value += dt
    set.u.uAudio.value = audio.levels.mid * 0.8 + audio.levels.onset * 0.4

    // The word hangs above the string; a pluck sets it ringing (a decaying
    // vertical tremor at the string's own rate), the music keeps it alive.
    const gd = D + 1.1
    const gvh = visibleHeight(gd)
    const gem = Math.min(gvh * (f.portrait ? 0.26 : 0.5), (gvh * f.aspect * (f.portrait ? 0.94 : 0.56)) / set.ghost.width)
    const ring = Math.exp(-set.u.uSince.value * 2.2) * Math.min(1, set.u.uAmp.value / (svh * 0.03))
    const tremor = reduced ? 0 : (ring * 0.006 + (audio.levels.mid + audio.levels.onset) * 0.0025) * Math.sin(set.u.uSince.value * 71)
    set.ghost.place(camera, shot, f.aspect, -0.47, (f.portrait ? 0.07 : -0.16) + tremor, gd, gem)
    set.ghost.u.uReveal.value = reduced ? 1 : smooth(ph.enter * 1.4 - 0.4) + smooth(ph.exit * 1.5)
    set.ghost.u.uSweep.value = 0.5 + Math.sin(set.u.uSince.value * 9) * 0.6
    set.ghost.u.uSweepGain.value = reduced ? 0 : ring * 0.35

    // Where the string is on screen, to detect the pointer crossing it.
    ndc.copy(set.string.position).project(camera)
    const sy = ndc.y
    const pluck = (u: number, velocity: number) => {
      set.u.uPos.value = u
      set.u.uSince.value = 0
      set.u.uAmp.value = svh * (0.012 + 0.03 * velocity)
      const note = NOTES[Math.min(NOTES.length - 1, Math.floor((1 - u) * NOTES.length))]
      audio.pluck(note, velocity, u)
      stage.awakeUntil = performance.now() + 6000
    }
    const x = stage.pointer.x
    const y = stage.pointer.y
    if (stage.pointer.active && ph.enter >= 1 && mem.t > 0) {
      const crossed = (mem.py - sy) * (y - sy) < 0
      if (crossed) {
        const speed = Math.abs(y - mem.py) / Math.max(dt, 1 / 120)
        const u = THREE.MathUtils.clamp((x * svh * f.aspect) / (2 * length) + 0.5, 0.03, 0.97)
        pluck(u, THREE.MathUtils.clamp(speed / 6, 0.15, 1))
      }
    }
    if (stage.pluck && ph.enter >= 1) {
      pluck(stage.pluck.u, stage.pluck.velocity)
      stage.pluck = null
    }
    mem.px = x
    mem.py = y
    mem.t += dt
  })

  return <primitive object={set.group} />
}
