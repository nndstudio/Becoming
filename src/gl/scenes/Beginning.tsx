/**
 * II — The Beginning. Six environments in one warm room (content/manifest.ts
 * ENVIRONMENTS), the author's complete text carried in HTML one passage at a
 * time. No photographs or footage were supplied, and none are invented: each
 * environment is built from light, the room and six strings.
 *
 *   The pastor's son   three tall lancet windows of light: a quiet church
 *   Six years old      a bedroom window whose light crosses the wall as the
 *                      afternoon passes; six strings appear — touch them
 *   Music and faith    the church light returns, the strings hang in it
 *   By the ocean       the camera widens; open water below, and window light
 *                      sliding past along the wall like the view from a bus
 *   The first stage    the room goes dark; one light from above
 *   The boy within     the bedroom window again, in a lower sun; the strings, still
 *
 * Every passage is a director beat; an environment is a run of beats. A
 * change of environment is a camera move inside the scene, not a cut; a new
 * passage moves the camera a little further on.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../../content/story'
import { CHAPTER_II_STEPS } from '../../content/manifest'
import { phaseOf } from '../../director/director'
import { audio } from '../../audio/engine'
import { createType, createWall, damp, FONT_DISPLAY, look, placeCamera, pointInView, typePx, visibleHeight, type Shot } from '../kit'
import { shaders } from '../shaders'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, useRestQuaternion } from './common'

const base = makeShot({ pos: [0.3, 0.1, 6], arrive: [-1.2, 0.4, 2.6], depart: [1.4, -0.2, 2.4], parallax: 0.3 })

/** Camera per environment: an offset from the base pose (never closer than it). */
const MOVES = [
  { pos: [0.0, -0.3, 0.4], target: [0.0, 0.2, 0.0] }, // The pastor's son: low, looking up into the light
  { pos: [0.25, -0.35, 0.0], target: [0.2, -0.35, 0.0] }, // Six years old: lower, towards the strings
  { pos: [0.1, -0.2, 0.6], target: [0.05, 0.05, 0.0] }, // Music and faith: between the two
  { pos: [-0.2, 0.25, 1.6], target: [0.0, 0.0, 0.0] }, // By the ocean: wider
  { pos: [0.1, -0.55, 0.4], target: [0.0, 0.35, 0.0] }, // The first stage: low, looking up
  { pos: [0.25, -0.3, 0.2], target: [0.2, -0.3, 0.0] }, // The boy within
] as const

/** Per environment: church light, window, sliding panes, horizon, ambient, stage light, strings. */
const LOOKS = [
  { arch: 1, window: 0, slide: 0, horizon: 0, light: 0.97, stage: 0, strings: 0 },
  { arch: 0, window: 1, slide: 0, horizon: 0, light: 1, stage: 0, strings: 1 },
  { arch: 0.8, window: 0, slide: 0, horizon: 0, light: 0.93, stage: 0, strings: 1 },
  { arch: 0, window: 0.8, slide: 1, horizon: 1, light: 1.06, stage: 0, strings: 0 },
  { arch: 0, window: 0, slide: 0, horizon: 0, light: 0.07, stage: 1, strings: 0.35 },
  { arch: 0, window: 0.75, slide: 0, horizon: 0, light: 0.95, stage: 0, strings: 1 },
]
/** Colour of the window light: afternoon in the bedroom, a lower sun at the end. */
const SUN = [new THREE.Color('#fff4e0'), new THREE.Color('#ffe7c2'), new THREE.Color('#fff4e0'), new THREE.Color('#f4fbff'), new THREE.Color('#ffffff'), new THREE.Color('#ffd3a0')]

// Open strings, low E to high E (Hz). The first six strings.
const TUNING = [82.41, 110.0, 146.83, 196.0, 246.94, 329.63]
const NUMERALS = ['01', '02', '03', '04', '05', '06']

export function Beginning({ index, camera, reduced }: SceneProps) {
  const P = CHAPTERS[index].palette
  const rest = useRestQuaternion(base)
  const shot: Shot = useMemo(() => ({ ...base, pos: base.pos.clone(), target: base.target.clone() }), [])
  const look0 = useMemo(() => ({ arch: 1, window: 0, slide: 0, horizon: 0, light: 1, stage: 0, strings: 0, cam: new THREE.Vector3(), tgt: new THREE.Vector3(), sun: new THREE.Color('#fff4e0'), envSince: 0, env: -1, slideX: 0 }), [])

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
    return { wall, strings, numerals, group, top: wall.u.uTop.value.clone(), bottom: wall.u.uBottom.value.clone() }
  }, [P, rest])

  const mem = useMemo(() => ({ py: 0, t: 0 }), [])
  const ndc = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const st = CHAPTER_II_STEPS[ph.beat] ?? CHAPTER_II_STEPS[0]
    const env = st.env
    if (env !== look0.env) {
      look0.env = env
      look0.envSince = state.clock.elapsedTime
    }
    const L = LOOKS[env]
    const k = reduced ? 30 : 1.1 // how quickly the room answers a new environment

    // Camera: drift to this environment's pose, a little further on with each passage.
    const m = MOVES[env]
    const on = reduced ? 0 : Math.max(0, st.passage) * 0.05
    look0.cam.x = damp(look0.cam.x, m.pos[0] + on, k, dt)
    look0.cam.y = damp(look0.cam.y, m.pos[1], k, dt)
    look0.cam.z = damp(look0.cam.z, m.pos[2], k, dt)
    look0.tgt.x = damp(look0.tgt.x, m.target[0], k, dt)
    look0.tgt.y = damp(look0.tgt.y, m.target[1], k, dt)
    shot.pos.copy(base.pos).add(look0.cam)
    shot.target.copy(base.target).add(look0.tgt)
    placeCamera(camera, shot, ph.enter, ph.exit, look, reduced)

    for (const key of ['arch', 'window', 'slide', 'horizon', 'light', 'stage', 'strings'] as const) look0[key] = damp(look0[key], L[key], k * 0.9, dt)
    look0.sun.lerp(SUN[env], Math.min(1, dt * k))
    const D = base.pos.distanceTo(base.target)
    const vh = visibleHeight(D)
    const u = set.wall.u
    u.uTime.value = state.clock.elapsedTime
    // The room's own light: full by day, near dark for the stage.
    u.uTop.value.copy(set.top).multiplyScalar(look0.light)
    u.uBottom.value.copy(set.bottom).multiplyScalar(look0.light)
    // The window's light falls on the right of the room, away from the words.
    // In the bedroom it crosses the wall as the afternoon passes.
    const since = state.clock.elapsedTime - look0.envSince
    const afternoon = reduced || env !== 1 ? 0 : Math.min(1, since / 90) * vh * f.aspect * 0.12
    const wx = vh * f.aspect * (f.portrait ? 0.05 : 0.2) + afternoon - (env === 5 ? vh * f.aspect * 0.05 : 0)
    if (look0.slide > 0.01) {
      // By the ocean: a row of panes along the upper wall, sliding past.
      if (!reduced) look0.slideX += dt * vh * 0.09 * look0.slide
      u.uWindow.value.set(vh * f.aspect * (f.portrait ? 0 : 0.12), vh * 0.2, vh * 0.16, vh * 0.12)
      u.uSlide.value.set(look0.slideX, vh * 0.42)
    } else {
      u.uWindow.value.set(wx, vh * (env === 5 ? 0.02 : 0.1), vh * f.aspect * (f.portrait ? 0.22 : 0.13), vh * 0.3)
      u.uSlide.value.set(0, 0)
    }
    u.uWindowGain.value = Math.max(look0.window, 0)
    u.uWindowColor.value.copy(look0.sun)
    // The church: three lancets of light, right of the words.
    u.uArch.value.set(vh * f.aspect * (f.portrait ? 0.02 : 0.2), -vh * 0.2, vh * (f.portrait ? 0.045 : 0.055), vh * 0.42)
    u.uArchGain.value = look0.arch
    u.uHorizon.value.set(-vh * 0.04, vh * 0.025, look0.horizon * 0.85, 0)
    u.uShaft.value.set(vh * f.aspect * (f.portrait ? 0 : 0.2), vh * 0.3, vh * 0.9, look0.stage * 1.6)
    u.uPool.value.set(vh * f.aspect * (f.portrait ? 0 : 0.2), -vh * 0.18, vh * 0.35, look0.stage * 0.55)

    // The numeral of the movement, deep in the room, right of centre.
    set.numerals.forEach((n, i) => {
      const depth = D + 1.2
      pointInView(base, f.aspect, f.portrait ? -0.02 : 0.08, f.portrait ? 0.04 : 0.1, depth, n.mesh.position)
      n.mesh.scale.setScalar((f.portrait ? 0.24 : 0.42) * visibleHeight(depth))
      const mat = n.mesh.material as THREE.MeshBasicMaterial
      mat.opacity = damp(mat.opacity, i === env ? 0.16 : 0, 2.2, dt)
    })

    // Six strings across the right of the room, clear of the words (on a
    // phone: across the room above them). Crossing one plucks it.
    const sd = D - 0.4
    const svh = visibleHeight(sd)
    const span = f.portrait ? 0.72 : 0.5 // share of the frame's width (clear of the navigation)
    const cx = f.portrait ? -0.1 : 0.25
    const length = svh * f.aspect * span
    const top = f.portrait ? 0.14 : -0.16
    const gap = f.portrait ? 0.026 : 0.032
    const x = stage.pointer.x
    const y = stage.pointer.y
    set.strings.forEach((s, i) => {
      pointInView(base, f.aspect, cx, top - i * gap, sd, s.mesh.position)
      s.mesh.scale.set(length, 1, 1)
      s.u.uThickness.value = ((1.0 + i * 0.22) * svh) / f.height
      s.u.uOpacity.value = look0.strings
      s.u.uSince.value += dt
      s.u.uTime.value = state.clock.elapsedTime
      s.u.uAudio.value = (audio.levels.mid * 0.6 + audio.levels.low * 0.3) * look0.strings
      ndc.copy(s.mesh.position).project(camera)
      const sy = ndc.y
      const along = (x - ndc.x) / (2 * span) + 0.5 // where along the string the pointer is
      if (look0.strings > 0.6 && stage.pointer.active && ph.enter >= 1 && mem.t > 0 && along > 0.02 && along < 0.98 && (mem.py - sy) * (y - sy) < 0) {
        const speed = Math.abs(y - mem.py) / Math.max(dt, 1 / 120)
        const pos = THREE.MathUtils.clamp(along, 0.03, 0.97)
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
