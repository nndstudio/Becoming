/**
 * II — The Beginning. Five movements in one warm room, text-first: no
 * photographs or footage were supplied, and none are invented. The room
 * answers each movement with light and a few physical things, while the
 * author's words carry the story in HTML.
 *
 *   Roots          late sunlight through a tall window, slanting across the wall
 *   Discovery      six strings in standard tuning across the room — touch them
 *   Freedom        the camera widens; the lower wall becomes open water
 *   The First Stage the room goes dark; one light from above
 *   Reflection     the strings again, still, in the last of the sun
 *
 * Each movement is a camera move inside the scene (director beats), not a
 * cut. A large numeral for the movement hangs deep in the room.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../../content/story'
import { phaseOf } from '../../director/director'
import { audio } from '../../audio/engine'
import { createType, createWall, damp, FONT_DISPLAY, look, placeCamera, pointInView, typePx, visibleHeight, type Shot } from '../kit'
import { shaders } from '../shaders'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, useRestQuaternion } from './common'

const base = makeShot({ pos: [0.3, 0.1, 6], arrive: [-1.2, 0.4, 2.6], depart: [1.4, -0.2, 2.4], parallax: 0.3 })

/** Camera per movement: an offset from the base pose (never closer than it). */
const MOVES = [
  { pos: [0.0, 0.0, 0.0], target: [0.0, 0.0, 0.0] }, // Roots
  { pos: [0.25, -0.35, 0.0], target: [0.2, -0.35, 0.0] }, // Discovery: lower, towards the strings
  { pos: [-0.2, 0.25, 1.6], target: [0.0, 0.0, 0.0] }, // Freedom: wider
  { pos: [0.1, -0.55, 0.4], target: [0.0, 0.35, 0.0] }, // The First Stage: low, looking up
  { pos: [0.25, -0.3, 0.2], target: [0.2, -0.3, 0.0] }, // Reflection
] as const

/** Per movement: window light, horizon, ambient light, stage light, strings. */
const LOOKS = [
  { window: 1, horizon: 0, light: 1, stage: 0, strings: 0 },
  { window: 0.45, horizon: 0, light: 1, stage: 0, strings: 1 },
  { window: 0.2, horizon: 1, light: 1.06, stage: 0, strings: 0 },
  { window: 0, horizon: 0, light: 0.34, stage: 1, strings: 0.35 },
  { window: 0.75, horizon: 0, light: 0.96, stage: 0, strings: 1 },
]

// Open strings, low E to high E (Hz). The first six strings.
const TUNING = [82.41, 110.0, 146.83, 196.0, 246.94, 329.63]
const NUMERALS = ['01', '02', '03', '04', '05']

export function Beginning({ index, camera, reduced }: SceneProps) {
  const P = CHAPTERS[index].palette
  const rest = useRestQuaternion(base)
  const shot: Shot = useMemo(() => ({ ...base, pos: base.pos.clone(), target: base.target.clone() }), [])
  const look0 = useMemo(() => ({ window: 1, horizon: 0, light: 1, stage: 0, strings: 0, cam: new THREE.Vector3(), tgt: new THREE.Vector3() }), [])

  const set = useMemo(() => {
    const wall = createWall(P, { span: 4 })
    wall.u.uShadow.value = 0
    wall.u.uSea.value.set('#8fb0bb')
    const group = new THREE.Group()
    group.add(wall.mesh)
    const strings = TUNING.map((_, k) => {
      const u = {
        uSince: { value: 100 },
        uPos: { value: 0.3 },
        uAmp: { value: 0 },
        uAudio: { value: 0 },
        uTime: { value: 0 },
        uThickness: { value: 0.004 },
        uColor: { value: new THREE.Color(k < 3 ? '#6b4b2a' : '#4a4238') }, // wound bass strings, plain trebles
        uOpacity: { value: 0 },
      }
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1, 320, 1),
        new THREE.ShaderMaterial({ vertexShader: shaders.string.vertex, fragmentShader: shaders.string.fragment, uniforms: u, transparent: true }),
      )
      mesh.quaternion.copy(rest)
      mesh.frustumCulled = false
      group.add(mesh)
      return { mesh, u, prev: 0 }
    })
    const numerals = NUMERALS.map((n) => {
      const t = createType({ text: n, font: FONT_DISPLAY, color: P.ink, stroke: 0.012, height: 1, px: typePx(0.5), opacity: 0 })
      t.mesh.quaternion.copy(rest)
      group.add(t.mesh)
      return t
    })
    return { wall, strings, numerals, group }
  }, [P, rest])

  const mem = useMemo(() => ({ py: 0, t: 0 }), [])
  const ndc = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const beat = ph.beat
    const L = LOOKS[beat]
    const k = reduced ? 30 : 1.1 // how quickly the room answers a new movement

    // Camera: drift to this movement's pose.
    const m = MOVES[beat]
    look0.cam.x = damp(look0.cam.x, m.pos[0], k, dt)
    look0.cam.y = damp(look0.cam.y, m.pos[1], k, dt)
    look0.cam.z = damp(look0.cam.z, m.pos[2], k, dt)
    look0.tgt.x = damp(look0.tgt.x, m.target[0], k, dt)
    look0.tgt.y = damp(look0.tgt.y, m.target[1], k, dt)
    shot.pos.copy(base.pos).add(look0.cam)
    shot.target.copy(base.target).add(look0.tgt)
    placeCamera(camera, shot, ph.enter, ph.exit, look, reduced)

    for (const key of ['window', 'horizon', 'light', 'stage', 'strings'] as const) look0[key] = damp(look0[key], L[key], k * 0.9, dt)
    const D = base.pos.distanceTo(base.target)
    const vh = visibleHeight(D)
    const u = set.wall.u
    u.uTime.value = state.clock.elapsedTime
    u.uLight.value = look0.light
    // The window's light falls on the right of the room, away from the words.
    u.uWindow.value.set(vh * f.aspect * (f.portrait ? 0.05 : 0.2), vh * 0.1, vh * f.aspect * (f.portrait ? 0.22 : 0.13), vh * 0.3)
    u.uWindowGain.value = look0.window
    u.uHorizon.value.set(-vh * 0.04, vh * 0.025, look0.horizon * 0.85, 0)
    u.uShaft.value.set(vh * f.aspect * (f.portrait ? 0 : 0.2), vh * 0.3, vh * 0.9, look0.stage * 1.6)
    u.uPool.value.set(vh * f.aspect * (f.portrait ? 0 : 0.2), -vh * 0.18, vh * 0.35, look0.stage * 0.55)

    // The numeral of the movement, deep in the room, right of centre.
    set.numerals.forEach((n, i) => {
      const depth = D + 1.2
      pointInView(base, f.aspect, f.portrait ? -0.02 : 0.08, f.portrait ? 0.04 : 0.1, depth, n.mesh.position)
      n.mesh.scale.setScalar((f.portrait ? 0.24 : 0.42) * visibleHeight(depth))
      const mat = n.mesh.material as THREE.MeshBasicMaterial
      mat.opacity = damp(mat.opacity, i === beat ? 0.16 : 0, 2.2, dt)
    })

    // Six strings across the lower room. Crossing one plucks it.
    const sd = D - 0.4
    const svh = visibleHeight(sd)
    const length = svh * f.aspect * 1.3
    const top = f.portrait ? -0.05 : -0.16
    const gap = f.portrait ? 0.028 : 0.032
    const x = stage.pointer.x
    const y = stage.pointer.y
    set.strings.forEach((s, i) => {
      pointInView(base, f.aspect, 0, top - i * gap, sd, s.mesh.position)
      s.mesh.scale.set(length, 1, 1)
      s.u.uThickness.value = ((1.0 + i * 0.22) * svh) / f.height
      s.u.uOpacity.value = look0.strings
      s.u.uSince.value += dt
      s.u.uTime.value = state.clock.elapsedTime
      s.u.uAudio.value = (audio.levels.mid * 0.6 + audio.levels.low * 0.3) * look0.strings
      ndc.copy(s.mesh.position).project(camera)
      const sy = ndc.y
      if (look0.strings > 0.6 && stage.pointer.active && ph.enter >= 1 && mem.t > 0 && (mem.py - sy) * (y - sy) < 0) {
        const speed = Math.abs(y - mem.py) / Math.max(dt, 1 / 120)
        const pos = THREE.MathUtils.clamp((x * svh * f.aspect) / (2 * length) + 0.5, 0.03, 0.97)
        const velocity = THREE.MathUtils.clamp(speed / 6, 0.15, 1)
        s.u.uPos.value = pos
        s.u.uSince.value = 0
        s.u.uAmp.value = svh * (0.006 + 0.012 * velocity)
        audio.pluck(TUNING[i], velocity, pos)
        stage.awakeUntil = performance.now() + 6000
      }
    })
    if (stage.pluck && look0.strings > 0.6 && ph.enter >= 1) {
      // Keyboard / button: a slow strum across all six.
      set.strings.forEach((s, i) => {
        window.setTimeout(() => {
          s.u.uPos.value = 0.3
          s.u.uSince.value = 0
          s.u.uAmp.value = svh * 0.012
          audio.pluck(TUNING[i], 0.6, 0.3)
        }, i * 45)
      })
      stage.pluck = null
      stage.awakeUntil = performance.now() + 6000
    }
    mem.py = y
    mem.t += dt
  })

  return <primitive object={set.group} />
}
