/**
 * II — The Beginning. Six environments (content/manifest.ts ENVIRONMENTS),
 * staged in four designed sets built in code (gl/sets: the artist's choice,
 * 2026-12-09 — staged, never presented as photographs of the artist's life).
 * The author's complete text is carried in HTML one passage at a time.
 *
 *   The pastor's son   the church, from the pews at a child's height
 *   Six years old      the bedroom, afternoon light on a guitar; six strings
 *                      hang in the room — touch them
 *   Music and faith    the church again, at the front: a guitar on its stand
 *   By the ocean       a sunset shore, a surfer, a bus on the coast road
 *   The first stage    inside the crowd, a microphone in one white light
 *   The boy within     the bedroom at dusk; colour rises from the guitar
 *
 * Every passage is a director beat and moves the camera a little further
 * on; a new environment is a dip through darkness into the next world.
 */
import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTER_II_STEPS, ENVIRONMENTS } from '../../content/manifest'
import { phaseOf } from '../../director/director'
import { audio } from '../../audio/engine'
import { damp, look, placeCamera, pointInView, visibleHeight, type Shot } from '../kit'
import { shaders } from '../shaders'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, useRestQuaternion } from './common'
import { chapel } from '../sets/Chapel'
import { guitars } from '../sets/Guitars'
import { footage } from '../sets/Footage'
import { veil } from '../sets/kit'
import type { WorldSet } from '../sets/types'

const base = makeShot({ pos: [0.3, 0.1, 6], arrive: [-1.2, 0.4, 2.6], depart: [1.4, -0.2, 2.4], parallax: 0.3 })

/** Which set stages each environment. */
// Redesign 2026-12-10: the bedroom and the first stage are now close-ups of
// the artist's guitars (sets/Guitars.ts): the Martin-style acoustic, and the
// deep-red curly-maple Strat. The earlier Bedroom and Concert sets are kept,
// unstaged.
const STAGED = [0, 2, 0, 1, 2, 2] as const
/** How visible the six strings drawn over the frame are (now none: the guitars' own strings are played). */
const STRINGS = [0, 0, 0, 0, 0, 0]

// Open strings, low E to high E (Hz). The first six strings.
const TUNING = [82.41, 110.0, 146.83, 196.0, 246.94, 329.63]

export function Beginning({ index, camera, reduced }: SceneProps) {
  const rest = useRestQuaternion(base)
  const scene = useThree((s) => s.scene)
  const shot: Shot = useMemo(() => ({ ...base, pos: base.pos.clone(), target: base.target.clone() }), [])
  const look0 = useMemo(() => ({ strings: 0, env: -1, shown: -1, envSince: 0, dip: 0, cam: new THREE.Vector3(), tgt: new THREE.Vector3(), placed: false }), [])

  const set = useMemo(() => {
    // The ocean is real footage since 2026-12-10 (gl/sets/Footage.ts); the designed shore (sets/Shore.ts) is kept, unstaged.
    const ocean = ENVIRONMENTS.find((e) => e.type === 'shore')!
    const worlds: WorldSet[] = [chapel(), footage(ocean.video, { fog: '#0d1822' }), guitars()]
    const group = new THREE.Group()
    worlds.forEach((w) => {
      w.group.visible = false
      group.add(w.group)
    })
    const dark = veil()
    group.add(dark.mesh)
    const strings = TUNING.map((_, k) => {
      const u = {
        uSince: { value: 100 },
        uPos: { value: 0.3 },
        uAmp: { value: 0 },
        uAudio: { value: 0 },
        uTime: { value: 0 },
        uThickness: { value: 0.004 },
        uColor: { value: new THREE.Color(k < 3 ? '#e2c79c' : '#f3e7d2') }, // wound bass strings, plain trebles
        uOpacity: { value: 0 },
      }
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1, 320, 1),
        new THREE.ShaderMaterial({ vertexShader: shaders.string.vertex, fragmentShader: shaders.string.fragment, uniforms: u, transparent: true, depthTest: false }),
      )
      mesh.quaternion.copy(rest)
      mesh.frustumCulled = false
      mesh.renderOrder = 50
      group.add(mesh)
      return { mesh, u, prev: 0 }
    })
    return { worlds, dark, strings, group }
  }, [rest])

  const fog = useMemo(() => new THREE.Fog('#000000', 10, 40), [])
  useEffect(() => {
    const before = { fog: scene.fog, bg: scene.background }
    scene.fog = fog
    scene.background = fog.color
    return () => {
      scene.fog = before.fog
      scene.background = before.bg
    }
  }, [scene, fog])

  const mem = useMemo(() => ({ px: 0, py: 0, t: 0 }), [])
  const sa = useMemo(() => new THREE.Vector3(), [])
  const sb = useMemo(() => new THREE.Vector3(), [])
  const ndc = useMemo(() => new THREE.Vector3(), [])
  const live: Shot = useMemo(() => ({ ...base, pos: new THREE.Vector3(), target: new THREE.Vector3() }), [])
  const fwd = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) {
      set.worlds.forEach((w) => w.pause?.())
      return
    }
    const f = frameOf(state)
    const st = CHAPTER_II_STEPS[ph.beat] ?? CHAPTER_II_STEPS[0]
    const env = st.env
    const time = state.clock.elapsedTime
    if (env !== look0.env) {
      look0.env = env
      look0.envSince = time
    }
    // A new world: dip to dark, change the set, come up inside it.
    const want = look0.env
    if (look0.shown !== want) {
      look0.dip = reduced || look0.shown < 0 ? 1 : Math.min(1, look0.dip + dt / 0.55)
      if (look0.dip >= 1) {
        set.worlds.forEach((w) => {
          w.group.visible = false
          w.pause?.()
        })
        const w = set.worlds[STAGED[want]]
        w.group.visible = true
        w.mood(want)
        fog.color.copy(w.fog)
        fog.near = w.fogNear
        fog.far = w.fogFar
        look0.shown = want
        look0.placed = false
      }
    } else look0.dip = reduced ? 0 : Math.max(0, look0.dip - dt / 1.1)
    set.dark.u.uOpacity.value = look0.dip * look0.dip * (3 - 2 * look0.dip)
    set.dark.u.uColor.value.copy(fog.color).multiplyScalar(0.25)

    const world = set.worlds[STAGED[Math.max(0, look0.shown)]]
    world.update({ time, dt, reduced, since: time - look0.envSince, rms: audio.levels.rms, low: audio.levels.low })

    // Camera: the set's view for this passage; a little further on each time.
    const v = world.view(Math.max(0, look0.shown), look0.shown === env ? Math.max(0, st.passage) : 0, f.aspect, f.portrait)
    if (!look0.placed) {
      // Arrive a step back, and settle in.
      look0.cam.copy(v.pos).add(new THREE.Vector3(0, 0.1, 0.9))
      look0.tgt.copy(v.target)
      look0.placed = true
    }
    const k = reduced ? 30 : 0.55
    look0.cam.set(damp(look0.cam.x, v.pos.x, k, dt), damp(look0.cam.y, v.pos.y, k, dt), damp(look0.cam.z, v.pos.z, k, dt))
    look0.tgt.set(damp(look0.tgt.x, v.target.x, k, dt), damp(look0.tgt.y, v.target.y, k, dt), damp(look0.tgt.z, v.target.z, k, dt))
    shot.pos.copy(look0.cam)
    shot.target.copy(look0.tgt)
    shot.parallax = world.parallax ?? base.parallax
    placeCamera(camera, shot, ph.enter, ph.exit, look, reduced)
    world.follow?.(camera as THREE.PerspectiveCamera, f.aspect)

    look0.strings = damp(look0.strings, STRINGS[env], 1.4, dt)
    // The strings hang in front of the set, held in the frame (they move
    // with the camera, drawn over the set).
    const D = base.pos.distanceTo(base.target)
    live.pos.copy(camera.position)
    live.target.copy(camera.position).add(camera.getWorldDirection(fwd))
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
      pointInView(live, f.aspect, cx, top - i * gap, sd, s.mesh.position)
      s.mesh.quaternion.copy(camera.quaternion)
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
    // The guitar's own strings: crossing one on screen plucks it.
    const play = look0.shown === env && look0.dip < 0.2 ? world.strings : undefined
    if (play && ph.enter >= 1) {
      for (let i = 0; i < play.count; i++) {
        play.end(i, sa, sb)
        sa.project(camera)
        sb.project(camera)
        const ex = sb.x - sa.x
        const ey = sb.y - sa.y
        const side = (px: number, py: number) => ex * (py - sa.y) - ey * (px - sa.x)
        const t = ((x - sa.x) * ex + (y - sa.y) * ey) / (ex * ex + ey * ey || 1)
        if (stage.pointer.active && mem.t > 0 && t > 0.02 && t < 0.98 && side(mem.px, mem.py) * side(x, y) < 0) {
          const speed = Math.hypot(x - mem.px, y - mem.py) / Math.max(dt, 1 / 120)
          const velocity = THREE.MathUtils.clamp(speed / 6, 0.15, 1)
          play.pluck(i, t, velocity)
          audio.pluck(TUNING[i], velocity, THREE.MathUtils.clamp(t * 0.5, 0.05, 0.5))
          stage.awakeUntil = performance.now() + 6000
        }
      }
      if (stage.pluck) {
        for (let i = 0; i < play.count; i++) {
          window.setTimeout(() => {
            play.pluck(i, 0.3, 0.6)
            audio.pluck(TUNING[i], 0.6, 0.3)
          }, i * 45)
        }
        stage.pluck = null
        stage.awakeUntil = performance.now() + 6000
      }
    }
    mem.px = x
    mem.py = y
    mem.t += dt
  })

  return <primitive object={set.group} />
}
