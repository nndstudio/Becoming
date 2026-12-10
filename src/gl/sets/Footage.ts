/**
 * A world of real footage (the artist's decision, 2026-12-10: "replace beach
 * scene with a real video of a beach"). The clip fills the frame behind the
 * words, drawn on a plane held in front of the camera (cover, never
 * letterboxed), drifting slowly in scale. It is atmospheric stock footage
 * with a licence record (content/manifest.ts, the environment's `video`),
 * labelled on screen as such: never presented as the artist's own place or
 * as childhood footage.
 *
 * Until the clip can play (and always with reduced motion) the poster frame
 * stands in its place.
 */
import * as THREE from 'three'
import type { MediaSlot } from '../../content/manifest'
import type { SetContext, WorldSet } from './types'

const BASE = import.meta.env.BASE_URL
const ASPECT = 16 / 9
const DIST = 30

export function footage(slot: MediaSlot, mood: { fog: string }): WorldSet {
  const group = new THREE.Group()
  const poster = slot.poster ? new THREE.TextureLoader().load(BASE + slot.poster) : null
  if (poster) poster.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.MeshBasicMaterial({ map: poster, fog: false, toneMapped: false, depthWrite: false, color: '#ffffff' })
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat)
  plane.renderOrder = -10
  plane.frustumCulled = false
  group.add(plane)

  let video: HTMLVideoElement | null = null
  let tex: THREE.VideoTexture | null = null
  const start = () => {
    if (video || !slot.src || typeof document === 'undefined') return
    video = document.createElement('video')
    video.src = BASE + slot.src
    video.muted = true
    video.loop = true
    video.playsInline = true
    video.preload = 'auto'
    video.crossOrigin = 'anonymous'
    tex = new THREE.VideoTexture(video)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.generateMipmaps = false
    video.addEventListener('playing', () => {
      mat.map = tex
      mat.needsUpdate = true
    })
  }
  let since = 0
  let reducedNow = false

  const fwd = new THREE.Vector3()
  return {
    group,
    fog: new THREE.Color(mood.fog),
    fogNear: 1000,
    fogFar: 2000,
    view() {
      // The camera barely moves: the footage carries the motion.
      return { pos: new THREE.Vector3(0, 0, 0), target: new THREE.Vector3(0, 0, -10) }
    },
    mood() {
      since = 0
    },
    update(c: SetContext) {
      since = c.since
      reducedNow = c.reduced
      if (c.reduced) {
        video?.pause()
        if (mat.map !== poster) {
          mat.map = poster
          mat.needsUpdate = true
        }
        return
      }
      start()
      if (video && video.paused && group.visible) void video.play().catch(() => undefined)
    },
    follow(camera: THREE.PerspectiveCamera, aspect: number) {
      // Cover the frame from just in front of the camera, a slow push in.
      camera.getWorldDirection(fwd)
      plane.position.copy(camera.position).addScaledVector(fwd, DIST)
      plane.quaternion.copy(camera.quaternion)
      const h = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      const push = reducedNow ? 1.04 : 1.06 + 0.04 * (0.5 - 0.5 * Math.cos(Math.min(since, 60) * 0.06))
      const w = Math.max(h * aspect, h * ASPECT)
      plane.scale.set(w * push, (w / ASPECT) * push, 1)
      if (plane.scale.y < h * push) plane.scale.set(h * ASPECT * push, h * push, 1)
    },
    pause() {
      video?.pause()
    },
  }
}
