/**
 * 03 — I create. Colour as process: behind the work stand three printer's
 * separation plates (magenta, cyan, yellow) in register, each a little deeper
 * in the room. Walking around the work fans them apart; standing in front
 * closes them into a stepped edge. The work itself always faces the visitor.
 * Interaction: drag to walk around the work.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../../content/story'
import { phaseOf } from '../../director/director'
import { createGhost, createMount, createWall, damp, fitArt, look, placeCamera, pointInView, smooth, visibleHeight } from '../kit'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useArtTexture, useRestQuaternion } from './common'

const shot = makeShot({ pos: [0.5, 0.05, 6], arrive: [-1.8, -0.4, 2.6], depart: [1.6, 0.4, 2], parallax: 0.22 })
const PLATES = ['#ec1c8e', '#1fc4e6', '#f4df1e']
const MAX_YAW = 0.5

export function Create({ index, camera, reduced }: SceneProps) {
  const tex = useArtTexture('color')
  const nirTex = useArtTexture('nirvana')
  const P = CHAPTERS[index].palette
  const rest = useRestQuaternion(shot)
  const orbit = useMemo(() => ({ ...shot, pos: shot.pos.clone(), target: shot.target.clone() }), [])
  const state0 = useMemo(() => ({ yaw: 0, pitch: 0, from: { x: 0, y: 0 }, idle: 0 }), [])

  const set = useMemo(() => {
    const wall = createWall(P, { span: 4 })
    const mount = createMount('color', tex, 'create')
    const nirvana = createMount('nirvana', nirTex, 'create-nirvana')
    const plates = PLATES.map((c) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }))
      m.quaternion.copy(rest)
      return m
    })
    // CREATE, set monumentally between the works and the wall: the orbit
    // slides it against the works (it is deeper), and the drag pulls it further.
    const ghost = createGhost('CREATE', P, 0.07)
    ghost.u.uOpacity.value = 0.75
    const group = new THREE.Group()
    group.add(wall.mesh, ghost.mesh, ...plates, mount.group, nirvana.group)
    return { wall, mount, nirvana, plates, ghost, group }
  }, [tex, nirTex, P, rest])

  const p = useMemo(() => new THREE.Vector3(), [])
  const q = useMemo(() => new THREE.Vector3(), [])
  const axis = useMemo(() => new THREE.Vector3(0, 1, 0), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const D = restDepth(shot)
    const vh = visibleHeight(D)

    // Two works: Colorful Nirvana on the left, the colour portrait (with its plates) on the right.
    const art = f.portrait
      ? { fx: 0.22, fy: 0.17, ...fitArt('color', D, vh * f.aspect * 0.44, vh * 0.3, f.pxH) }
      : { fx: -0.012, fy: 0.02, ...fitArt('color', D, vh * f.aspect * 0.3, vh * 0.5, f.pxH) }
    const nir = f.portrait
      ? fitArt('nirvana', D, vh * f.aspect * 0.4, vh * 0.36, f.pxH)
      : fitArt('nirvana', D, vh * f.aspect * 0.3, vh * 0.66, f.pxH)
    pointInView(shot, f.aspect, art.fx, art.fy, D, p)

    // Walking around the work: drag sets yaw/pitch, which drift home when left alone.
    if (stage.pointer.down && ph.enter >= 1) {
      state0.yaw = THREE.MathUtils.clamp(state0.yaw - (stage.drag.x - state0.from.x) * 2.2, -MAX_YAW, MAX_YAW)
      state0.pitch = THREE.MathUtils.clamp(state0.pitch + (stage.drag.y - state0.from.y) * 1.2, -0.16, 0.16)
      state0.idle = 0
    } else {
      state0.idle += dt
      if (state0.idle > 4) {
        state0.yaw = damp(state0.yaw, 0, 0.6, dt)
        state0.pitch = damp(state0.pitch, 0, 0.6, dt)
      }
    }
    state0.from.x = stage.drag.x
    state0.from.y = stage.drag.y
    const yaw = reduced ? 0 : state0.yaw
    const pitch = reduced ? 0 : state0.pitch
    // Orbit about the work's centre at constant distance: its size on screen never grows.
    orbit.pos.copy(shot.pos).sub(p).applyAxisAngle(axis, yaw)
    orbit.pos.y += pitch * D
    orbit.pos.setLength(shot.pos.distanceTo(p)).add(p)
    orbit.target.copy(shot.target).sub(p).applyAxisAngle(axis, yaw).add(p)
    placeCamera(camera, orbit, ph.enter, ph.exit, look, reduced)

    set.mount.update(camera, p, art.w, art.h)
    set.mount.publish(camera, f.width, f.height, f.dpr)
    q.copy(p)
    q.x -= art.w / 2 + vh * (f.portrait ? 0.03 : 0.06) + nir.w / 2
    q.y += (nir.h - art.h) / 2 * (f.portrait ? 0 : 0.35)
    set.nirvana.update(camera, q, nir.w, nir.h)
    set.nirvana.publish(camera, f.width, f.height, f.dpr)

    // Separation plates in register behind the work, stepping up and left.
    set.plates.forEach((m, i) => {
      const k = i + 1
      const depth = D + 0.32 * k
      const s = depth / D
      pointInView(shot, f.aspect, art.fx - 0.012 * k, art.fy + 0.016 * k, depth, q)
      m.position.copy(q)
      m.scale.set(art.w * s, art.h * s, 1)
    })
    // The word: it rises out of the floor line on arrival, sinks on leaving,
    // and leans against the orbit.
    const gd = D + 1.15
    const gvh = visibleHeight(gd)
    const gem = Math.min(gvh * (f.portrait ? 0.3 : 0.5), (gvh * f.aspect * (f.portrait ? 0.96 : 0.74)) / set.ghost.width)
    const gx = (f.portrait ? -0.48 : -0.46) - (reduced ? 0 : yaw * 0.12)
    set.ghost.place(camera, shot, f.aspect, gx, f.portrait ? -0.47 : -0.5, gd, gem)
    set.ghost.u.uReveal.value = reduced ? 1 : smooth(ph.enter * 1.25 - 0.25) + smooth(ph.exit * 1.6)
    set.wall.setArts([set.mount, set.nirvana])
    set.wall.u.uPool.value.set(p.x, p.y + art.h * 0.5, Math.max(art.w, art.h) * 1.7, 0.18)
  })

  return <primitive object={set.group} />
}
