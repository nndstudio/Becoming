/**
 * 05 — I explore. The room is dim; the visitor holds the light. It rakes
 * across the wall and reveals an ornament engraved into the plaster, an echo
 * of the work's own symmetry. The light falls on the wall only — the work
 * keeps its own colour. Without a pointer, the light wanders on its own.
 * Interaction: move the light across the wall.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../../content/story'
import { phaseOf } from '../../director/director'
import { createGhost, createMount, createWall, damp, fitArt, look, placeCamera, pointInView, smooth, visibleHeight, WALL_Z } from '../kit'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useArtTexture } from './common'

const shot = makeShot({ pos: [0.4, 0.15, 6], arrive: [2, 0.2, 2.4], depart: [-0.8, 1.0, 2.4], parallax: 0.2 })

export function Explore({ index, camera, reduced }: SceneProps) {
  const tex = useArtTexture('ornament')
  const P = CHAPTERS[index].palette

  const set = useMemo(() => {
    const wall = createWall(P, { span: 4, light: 1 })
    wall.u.uPattern.value = 1
    const mount = createMount('ornament', tex, 'explore')
    // EXPLORE, across the top of the room: barely there until the raking
    // light passes over it, which lifts the letters out of the dark.
    const ghost = createGhost('EXPLORE', P, 0.16, P.ink)
    const group = new THREE.Group()
    group.add(wall.mesh, ghost.mesh, mount.group)
    return { wall, mount, ghost, group }
  }, [tex, P])

  const p = useMemo(() => new THREE.Vector3(), [])
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), -WALL_Z), [])
  const hit = useMemo(() => new THREE.Vector3(), [])
  const light = useMemo(() => ({ x: 1.6, y: 0.6, gain: 0 }), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const D = restDepth(shot)
    const vh = visibleHeight(D)
    placeCamera(camera, shot, ph.enter, ph.exit, look, reduced)

    const art = f.portrait
      ? { fx: 0, fy: 0.16, ...fitArt('ornament', D, vh * f.aspect * 0.84, vh * 0.42, f.pxH) }
      : { fx: -0.14, fy: 0.01, ...fitArt('ornament', D, vh * f.aspect * 0.42, vh * 0.68, f.pxH) }
    pointInView(shot, f.aspect, art.fx, art.fy, D, p)
    set.mount.update(camera, p, art.w, art.h)
    set.mount.publish(camera, f.width, f.height, f.dpr)
    set.wall.setArts([set.mount])

    // Where the light points: the pointer's ray on the wall, or a slow wander.
    const recent = performance.now() - stage.lastMove < 2500
    let tx: number, ty: number
    if (stage.pointer.active && recent && !reduced) {
      ray.setFromCamera(new THREE.Vector2(stage.pointer.x, stage.pointer.y), camera)
      ray.ray.intersectPlane(plane, hit)
      tx = hit.x
      ty = hit.y
    } else if (reduced) {
      tx = p.x + art.w * 0.95
      ty = p.y + art.h * 0.35
    } else {
      const t = state.clock.elapsedTime * 0.16
      tx = p.x + Math.cos(t) * art.w * 1.05
      ty = p.y + Math.sin(t * 1.7) * art.h * 0.55
    }
    light.x = damp(light.x, tx, 4, dt)
    light.y = damp(light.y, ty, 4, dt)
    light.gain = damp(light.gain, ph.enter >= 1 ? 1 : 0.4, 2, dt)
    set.wall.u.uSpot.value.set(light.x, light.y, Math.max(art.w, art.h) * 0.62, light.gain)
    set.wall.u.uLight.value = 1

    const gd = D + 1.2
    const gvh = visibleHeight(gd)
    const gem = Math.min(gvh * (f.portrait ? 0.2 : 0.42), (gvh * f.aspect * (f.portrait ? 0.97 : 0.62)) / set.ghost.width)
    set.ghost.place(camera, shot, f.aspect, -0.485, f.portrait ? 0.4 : 0.12, gd, gem)
    const across = (light.x - set.ghost.mesh.position.x) / (set.ghost.width * gem)
    set.ghost.u.uSweep.value = across
    set.ghost.u.uSweepGain.value = 0.55 * light.gain
    set.ghost.u.uOpacity.value = 0.8
    set.ghost.u.uReveal.value = reduced ? 1 : smooth(ph.enter * 1.3 - 0.3) + smooth(ph.exit * 1.5)
    set.wall.u.uPool.value.set(p.x, p.y, Math.max(art.w, art.h) * 1.4, -0.08)
  })

  return <primitive object={set.group} />
}
