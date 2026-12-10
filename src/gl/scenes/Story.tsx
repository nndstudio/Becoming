/**
 * The story chapters (I create, I listen, I explore, I believe), redesigned
 * at the artist's direction (2026-12-10): "the artwork needs to be the
 * forefront and my story text layered over it". Each work fills the screen,
 * alive (its own motion or recipe), and the camera drifts across it the way
 * a documentary moves over a painting: slowly, from one part of the work to
 * another. The words are HTML over the canvas, each chapter composed its own
 * way (App.css, "Story chapters").
 *
 * A chapter with two works gives each its own beat: the second is revealed
 * by a curtain drawn across the first; the work's pixels never stretch.
 *
 * Fidelity: these are the one place a work may be shown larger than its
 * native pixels (the artist's request); the viewer still opens it whole.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ARTWORKS, CHAPTERS, type ArtworkId } from '../../content/story'
import { phaseOf } from '../../director/director'
import { createMount, damp, look, smooth, visibleHeight } from '../kit'
import type { SceneProps } from '../Stage'
import { frameOf, useArtTexture } from './common'

/** How each work is framed: where its heart is, and where the drift goes. */
interface Frame {
  art: ArtworkId
  /** Image-space (0..1, y down) centre of the view at the start and the end of the drift. */
  from: [number, number]
  to: [number, number]
  /** How much of the work's short side the view holds at rest (1 = cover). */
  zoom: number
  /** A cut-out stands whole on the room's colour instead of covering. */
  contain?: { x: number; height: number }
}

export const STORY: Record<string, Frame[]> = {
  create: [
    { art: 'color', from: [0.5, 0.5], to: [0.46, 0.68], zoom: 1 },
    { art: 'nirvana', from: [0.5, 0.25], to: [0.5, 0.7], zoom: 1 },
  ],
  listen: [{ art: 'ink', from: [0.4, 0.62], to: [0.6, 0.62], zoom: 1 }],
  explore: [{ art: 'ornament', from: [0.5, 0.3], to: [0.5, 0.66], zoom: 1 }],
  believe: [
    { art: 'king', from: [0.5, 0.22], to: [0.5, 0.78], zoom: 1 },
    { art: 'lion', from: [0.5, 0.5], to: [0.5, 0.5], zoom: 1, contain: { x: 0.25, height: 1.02 } },
  ],
}

const DRIFT = 48 // seconds for one pass across a work (then back)
const D = 6

function useStoryTextures(frames: Frame[]) {
  // Two hooks at most, always called in the same order.
  const a = useArtTexture(frames[0].art)
  const b = useArtTexture((frames[1] ?? frames[0]).art)
  return useMemo(() => (frames.length > 1 ? [a, b] : [a]), [a, b, frames.length])
}

export function Story({ index, camera, reduced }: SceneProps) {
  const id = CHAPTERS[index].id
  const frames = STORY[id]
  const tex = useStoryTextures(frames)
  const P = CHAPTERS[index].palette

  const set = useMemo(() => {
    const group = new THREE.Group()
    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: { uA: { value: new THREE.Color('#5b2a7a') }, uB: { value: new THREE.Color(P.bg) } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 uA; uniform vec3 uB; varying vec2 vUv; void main(){ float r = length((vUv - vec2(0.7, 0.6)) * vec2(1.6, 1.0)); gl_FragColor = vec4(mix(uA, uB, smoothstep(0.0, 0.75, r)), 1.0);
#include <colorspace_fragment>
}`,
      }),
    )
    const mounts = frames.map((f, k) => {
      const m = createMount(f.art, tex[k], `${id}-${k}`)
      m.group.children[0].visible = false // no panel edge: the work is the room
      m.group.renderOrder = k * 2 + 2
      return m
    })
    group.add(...mounts.map((m) => m.group))
    if (frames[1]?.contain) group.add(backdrop)
    return { group, mounts, backdrop, reveal: 0, t0: performance.now() / 1000 }
  }, [frames, tex, id, P])

  const fwd = useMemo(() => new THREE.Vector3(), [])
  const right = useMemo(() => new THREE.Vector3(), [])
  const up = useMemo(() => new THREE.Vector3(), [])
  const c = useMemo(() => new THREE.Vector3(), [])
  const q = useMemo(() => new THREE.Vector3(), [])
  const home = useMemo(() => ({ pos: new THREE.Vector3(0, 0, D), target: new THREE.Vector3() }), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const time = reduced ? 0 : state.clock.elapsedTime

    // The camera does not travel: the work moves within its frame.
    camera.position.copy(home.pos)
    camera.lookAt(home.target)
    camera.updateMatrixWorld()
    camera.getWorldDirection(fwd)
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)

    const vh = visibleHeight(D)
    const vw = vh * f.aspect
    // Arrival: the work settles from a little larger; leaving, it sinks away.
    const arrive = reduced ? 0 : 1 - smooth(ph.enter)
    const leave = reduced ? 0 : smooth(ph.exit)

    set.reveal = reduced ? (ph.beat >= 1 ? 1 : 0) : damp(set.reveal, ph.beat >= 1 ? 1 : 0, 1.6, dt)

    set.mounts.forEach((m, k) => {
      const fr = frames[k]
      const a = ARTWORKS[fr.art]
      const imgAR = (a.width * (a.crop[2] - a.crop[0])) / (a.height * (a.crop[3] - a.crop[1]))
      // The drift: from one part of the work to another and back, ever so slowly.
      const phase = reduced ? 0.5 : 0.5 - 0.5 * Math.cos(((time + k * 13) / DRIFT) * Math.PI)
      const cx = THREE.MathUtils.lerp(fr.from[0], fr.to[0], phase) + (reduced ? 0 : look.x * 0.012)
      const cy = THREE.MathUtils.lerp(fr.from[1], fr.to[1], phase) - (reduced ? 0 : look.y * 0.012)
      const breathe = reduced ? 1 : 1 + 0.035 * (0.5 - 0.5 * Math.cos((time / 23) * Math.PI))
      const zoom = fr.zoom * breathe * (1 + arrive * 0.08 - leave * 0.04)

      let w = vw
      let h = vh
      let cxW = 0
      // The view's size in image space (cover).
      let su = 1
      let sv = 1
      if (fr.contain) {
        h = vh * fr.contain.height
        w = h * imgAR
        cxW = (fr.contain.x - 0.0) * vw * 0.5 + vw * 0.08
      } else if (imgAR > f.aspect) {
        su = f.aspect / imgAR
      } else {
        sv = imgAR / f.aspect
      }
      su /= zoom
      sv /= zoom
      let u0 = THREE.MathUtils.clamp(cx - su / 2, 0, 1 - su)
      let v0 = THREE.MathUtils.clamp(cy - sv / 2, 0, 1 - sv)
      let u1 = u0 + su
      const v1 = v0 + sv
      if (fr.contain) {
        u0 = 0
        v0 = 0
        u1 = 1
      }
      // The second work comes in behind a curtain drawn from the right; its
      // pixels stay where they are while the curtain opens.
      let r = 1
      if (k === 1) r = set.reveal
      const crop = m.uniforms.uCrop.value as THREE.Vector4
      const base = new THREE.Vector4(...a.crop)
      const bw = base.z - base.x
      const bh = base.w - base.y
      const cu0 = base.x + bw * (u1 - (u1 - u0) * r)
      crop.set(cu0, base.y + bh * v0, base.x + bw * u1, base.y + bh * (fr.contain ? 1 : v1))
      if (fr.contain) crop.set(base.x + bw * (1 - r), base.y, base.z, base.w)
      const width = w * r
      c.copy(camera.position).addScaledVector(fwd, D - k * 0.01)
      c.addScaledVector(right, cxW + (w - width) / 2)
      if (fr.contain) c.addScaledVector(up, (h - vh) / 2)
      m.update(camera, c, Math.max(width, 1e-4), h)
      m.group.visible = k === 0 || r > 0.001
    })
    if (frames[1]?.contain) {
      // The room's colour behind the cut-out, drawn with the same curtain.
      const r = set.reveal
      q.copy(camera.position).addScaledVector(fwd, D - 0.005).addScaledVector(right, (vw - vw * r) / 2)
      set.backdrop.position.copy(q)
      set.backdrop.quaternion.copy(camera.quaternion)
      set.backdrop.scale.set(Math.max(vw * r, 1e-4), vh, 1)
      set.backdrop.visible = r > 0.001
    }
  })

  return <primitive object={set.group} />
}
