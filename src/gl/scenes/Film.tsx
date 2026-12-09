/**
 * 00 — The opening film. Plays the artist's own footage (FILM.sources) as a
 * video texture filling the frame, with a slow push-in. The title sequence
 * is HTML over it. Without footage this scene is the dark of a cinema before
 * the picture: no landscape is invented here.
 */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { phaseOf } from '../../director/director'
import { film } from '../../film/film'
import { placeCamera, visibleHeight } from '../kit'
import { shaders } from '../shaders'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot } from './common'

const shot = makeShot({ pos: [0, 0, 6], arrive: [0, 0, 0.6], depart: [0, 0, -0.9], parallax: 0 })

export function Film({ index, camera, reduced }: SceneProps) {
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

  return <primitive object={set.mesh} />
}
