/**
 * 00 — The opening film. Plays the artist's own footage (FILM.sources) as a
 * video texture filling the frame, with a slow push-in. The title sequence
 * is HTML over it.
 *
 * Without footage, the artist's three Arizona desert paintings hang one after
 * another in the dark, timed across the title sequence. They are shown as
 * paintings (mounted, never stretched to fill the frame, never beyond native
 * pixels), not as footage. Between two paintings the frame passes briefly
 * through dark; a settled painting is one untouched texture sample.
 */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ARIZONA_IDS } from '../../content/story'
import { phaseOf } from '../../director/director'
import { film } from '../../film/film'
import { createMount, fitArt, placeCamera, pointInView, visibleHeight } from '../kit'
import { shaders } from '../shaders'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useArtTexture } from './common'

const shot = makeShot({ pos: [0, 0, 6], arrive: [0, 0, 0.6], depart: [0, 0, -0.9], parallax: 0 })

const PUSH = 0.35 // world units the camera travels into the picture over the film
const BG = '#0a0a09'

export function Film({ index, camera, reduced }: SceneProps) {
  const footage = film.hasFootage()
  const textures = ARIZONA_IDS.map((id) => useArtTexture(id)) // constant list
  const paintings = useMemo(() => {
    const group = new THREE.Group()
    const mounts = ARIZONA_IDS.map((id, i) => createMount(id, textures[i], 'film-az'))
    // A veil in front of the painting, for the passage between two paintings only.
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: BG, transparent: true, opacity: 1, depthTest: false }))
    veil.renderOrder = 10
    group.add(...mounts.map((m) => m.group), veil)
    return { group, mounts, veil, p: new THREE.Vector3() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, textures)

  const set = useMemo(() => {
    const u = {
      uMap: { value: null as THREE.Texture | null },
      uScale: { value: new THREE.Vector2(1, 1) },
      uOpacity: { value: 0 },
    }
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({ vertexShader: shaders.video.vertex, fragmentShader: shaders.video.fragment, uniforms: u }),
    )
    mesh.visible = false
    return { u, mesh }
  }, [])

  useEffect(() => {
    const video = film.element()
    if (!video) return
    const tex = new THREE.VideoTexture(video)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = false
    set.u.uMap.value = tex
    set.mesh.visible = true
    return () => tex.dispose()
  }, [set])

  useFrame((state) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    // A slow push-in over the film; departure continues it, into the picture.
    const t = film.progress()
    const s = { ...shot, pos: shot.pos.clone().setZ(shot.pos.z - (reduced ? 0 : t * 0.35)) }
    placeCamera(camera, s, ph.enter, ph.exit, { x: 0, y: 0 }, reduced)

    paintings.group.visible = !footage
    if (!footage) {
      // One painting per title card, right of centre; the cards sit to its left.
      const n = paintings.mounts.length
      const slot = Math.min(n - 1, Math.floor(t * n))
      const local = t * n - slot
      const D = restDepth(shot)
      const near = D - PUSH // size for the closest the camera comes
      const vh = visibleHeight(D)
      paintings.mounts.forEach((m, i) => {
        m.group.visible = i === slot
        const size = fitArt(m.art, near, vh * f.aspect * (f.portrait ? 0.86 : 0.5), vh * (f.portrait ? 0.46 : 0.66), f.pxH)
        pointInView(shot, f.aspect, f.portrait ? 0 : 0.17, f.portrait ? 0.1 : 0.0, D, paintings.p)
        m.update(camera, paintings.p, size.w, size.h)
        if (i === slot) m.publish(camera, f.width, f.height, f.dpr)
      })
      const cur = paintings.mounts[slot]
      const fade = reduced ? 0 : Math.max(1 - THREE.MathUtils.smoothstep(local, 0.0, 0.1), THREE.MathUtils.smoothstep(local, 0.92, 1.0) * (slot < n - 1 ? 1 : 0))
      const veil = paintings.veil
      ;(veil.material as THREE.MeshBasicMaterial).opacity = fade
      veil.visible = fade > 0.001
      veil.position.copy(cur.center).addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion), 0.01)
      veil.quaternion.copy(camera.quaternion)
      veil.scale.set(cur.w * 1.04, cur.h * 1.04, 1)
    }

    const video = film.element()
    if (!video || !set.u.uMap.value) return
    // Cover-fit the frame at the plane's depth, with headroom for the push-in.
    const depth = 6
    const vh = visibleHeight(depth) * 1.02
    const vw = vh * f.aspect
    set.mesh.position.set(0, 0, 0)
    set.mesh.scale.set(vw, vh, 1)
    const va = (video.videoWidth || 16) / (video.videoHeight || 9)
    if (va > f.aspect) set.u.uScale.value.set(f.aspect / va, 1)
    else set.u.uScale.value.set(1, va / f.aspect)
    set.u.uOpacity.value = Math.min(1, ph.enter * 1.4) * (1 - ph.exit * 0.6)
  })

  return (
    <>
      <primitive object={set.mesh} />
      <primitive object={paintings.group} />
    </>
  )
}
