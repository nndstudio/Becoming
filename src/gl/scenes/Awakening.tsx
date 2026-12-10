/**
 * 01 — Awakening. The colour portrait is the room (the artist, 2026-12-10:
 * "take the artwork and make that the background for that section"): it fills
 * the screen, alive, held to the camera like the story chapters' works. The
 * title is set in space in front of it: BE, COMING and the full stop sit at
 * three depths, so the visitor's movement separates them, over a shade on
 * the side away from the face (the right on wide screens, the top on tall).
 * Interaction: look around (pointer parallax).
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ARTWORKS, CHAPTERS } from '../../content/story'
import { phaseOf } from '../../director/director'
import { createMount, createType, FONT_IDENTITY, LIFE_U, look, placeCamera, pointInView, smooth, stagger, typePx, visibleHeight } from '../kit'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useArtTexture, useRestQuaternion } from './common'

const shot = makeShot({ pos: [-0.55, 0.1, 6], arrive: [1.6, 0.5, 2.4], depart: [-1.4, -0.3, 1.8], parallax: 0.5 })

const LIGHT = '#f6efe2'

export function Awakening({ index, camera, reduced }: SceneProps) {
  const tex = useArtTexture('color')
  const P = CHAPTERS[index].palette
  const rest = useRestQuaternion(shot)

  const set = useMemo(() => {
    const mount = createMount('color', tex, 'awakening')
    mount.group.children[0].visible = false // no panel edge: the work is the room
    mount.group.renderOrder = 0
    // The shade that gives the words their ground, on the side away from the face.
    const shade = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTall: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform float uTall; varying vec2 vUv;
void main(){
  float wide = smoothstep(0.34, 0.74, vUv.x) * 0.74 + (1.0 - smoothstep(0.0, 0.3, vUv.y)) * 0.35;
  float tall = smoothstep(0.5, 0.86, vUv.y) * 0.72 + (1.0 - smoothstep(0.0, 0.36, vUv.y)) * 0.8;
  float a = clamp(mix(wide, tall, uTall), 0.0, 0.86);
  gl_FragColor = vec4(vec3(0.035, 0.02, 0.04), a);
#include <colorspace_fragment>
}`,
      }),
    )
    shade.renderOrder = 1
    const type = (text: string, color: string) =>
      createType({ text, font: FONT_IDENTITY, weight: 400, color, tracking: -0.035, height: 1, px: typePx(0.22) })
    const be = type('BE', LIGHT)
    const coming = type('COMING', LIGHT)
    const dot = type('.', P.accent)
    const group = new THREE.Group()
    group.add(mount.group, shade, be.mesh, coming.mesh, dot.mesh)
    ;[be, coming, dot].forEach((t) => {
      t.mesh.quaternion.copy(rest)
      t.mesh.renderOrder = 2
    })
    return { mount, shade, be, coming, dot, group }
  }, [tex, P, rest])

  const p = useMemo(() => new THREE.Vector3(), [])
  const fwd = useMemo(() => new THREE.Vector3(), [])
  const right = useMemo(() => new THREE.Vector3(), [])

  useFrame((state) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const D = restDepth(shot)
    placeCamera(camera, shot, ph.enter, ph.exit, look, reduced)
    camera.updateMatrixWorld()
    camera.getWorldDirection(fwd)
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    const time = reduced ? 0 : state.clock.elapsedTime

    // The work covers the frame, held to the camera behind everything, and
    // breathes; arriving, it settles from a little larger.
    const B = D + 2.4
    const vh = visibleHeight(B)
    const vw = vh * f.aspect
    const a = ARTWORKS.color
    const imgAR = a.width / a.height
    const arrive = reduced ? 0 : 1 - smooth(ph.enter)
    const zoom = (reduced ? 1 : 1 + 0.03 * (0.5 - 0.5 * Math.cos((time / 21) * Math.PI))) * (1 + arrive * 0.08)
    let su = imgAR > f.aspect ? f.aspect / imgAR : 1
    let sv = imgAR > f.aspect ? 1 : imgAR / f.aspect
    su /= zoom
    sv /= zoom
    // Wide: the face to the left of the words. Tall: the face between them.
    const cx = (f.portrait ? 0.42 : 0.5) + (reduced ? 0 : look.x * 0.01)
    const cy = (f.portrait ? 0.5 : 0.53) - (reduced ? 0 : look.y * 0.01)
    const u0 = THREE.MathUtils.clamp(cx - su / 2, 0, 1 - su)
    const v0 = THREE.MathUtils.clamp(cy - sv / 2, 0, 1 - sv)
    ;(set.mount.uniforms.uCrop.value as THREE.Vector4).set(u0, v0, u0 + su, v0 + sv)
    p.copy(camera.position).addScaledVector(fwd, B)
    set.mount.update(camera, p, vw * 1.002, vh * 1.002)
    set.mount.publish(camera, f.width, f.height, f.dpr)
    set.shade.position.copy(camera.position).addScaledVector(fwd, B - 0.05)
    set.shade.quaternion.copy(camera.quaternion)
    set.shade.scale.set(vw, vh, 1)
    ;(set.shade.material as THREE.ShaderMaterial).uniforms.uTall.value = f.portrait ? 1 : 0

    // The title, at three depths in front of the work. Sized by share of the
    // viewport at each depth, so depth reads as parallax, not as scale.
    // Wide: the right half of the frame; tall: above the face.
    const x0 = f.portrait ? -0.42 : 0.045
    const em = f.portrait ? Math.min(0.1, (0.84 * f.aspect) / (set.coming.width + 0.42)) : Math.min(0.2, ((0.455 - x0) * f.aspect) / (set.coming.width + 0.42))
    const lines: [THREE.Mesh, number, number, number][] = f.portrait
      ? [
          [set.be.mesh, x0, 0.34, D + 1.1],
          [set.coming.mesh, x0, 0.25, D + 0.55],
        ]
      : [
          [set.be.mesh, x0, 0.135, D + 1.1],
          [set.coming.mesh, x0, -0.035, D + 0.55],
        ]
    for (const [mesh, fx, fy, depth] of lines) {
      pointInView(shot, f.aspect, fx, fy, depth, mesh.position)
      mesh.scale.setScalar(em * visibleHeight(depth))
    }
    // The full stop floats nearer than the words, in the accent colour.
    const comingDepth = lines[1][3]
    const dotDepth = D + 0.2
    const comingWidthFx = (set.coming.width * em * visibleHeight(comingDepth)) / (visibleHeight(comingDepth) * f.aspect)
    pointInView(shot, f.aspect, lines[1][1] + comingWidthFx + 0.004, lines[1][2], dotDepth, set.dot.mesh.position)
    set.dot.mesh.scale.setScalar(em * visibleHeight(dotDepth))

    // Kinetic: BE, COMING and the stop rise out of their own baselines as the
    // chapter arrives (staggered by depth), and are drawn up out again as it
    // leaves. Every nine seconds a band of the work's light passes along them.
    const words = [set.be, set.coming, set.dot]
    const ease = (x: number) => 1 - Math.pow(1 - x, 4)
    words.forEach((w, i) => {
      const inP = reduced ? 1 : ease(stagger(ph.enter, i, 3, 0.45))
      const outP = reduced ? 0 : stagger(ph.exit, 2 - i, 3, 0.3)
      w.u.uReveal.value = inP + outP
      const t = LIFE_U.uTime.value
      const cycle = (t % 9) / 2.2
      w.u.uSweep.value = reduced ? -1 : -0.3 + cycle * 1.6 - i * 0.12
      w.u.uSweepGain.value = reduced ? 0 : 0.55
      w.u.uGlow.value.set(P.accent)
    })
  })

  return <primitive object={set.group} />
}
