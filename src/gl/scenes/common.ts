import { useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { ARTWORKS, ART_BASE, type ArtworkId } from '../../content/story'
import { configureTexture, type Shot } from '../kit'

export function useArtTexture(id: ArtworkId) {
  const gl = useThree((s) => s.gl)
  const t = useTexture(ART_BASE + ARTWORKS[id].file) as THREE.Texture
  return configureTexture(t, gl)
}

export function makeShot(s: {
  pos: [number, number, number]
  target?: [number, number, number]
  arrive: [number, number, number]
  depart: [number, number, number]
  parallax?: number
}): Shot {
  return {
    pos: new THREE.Vector3(...s.pos),
    target: new THREE.Vector3(...(s.target ?? [0, 0, 0])),
    arrive: new THREE.Vector3(...s.arrive),
    depart: new THREE.Vector3(...s.depart),
    parallax: s.parallax ?? 0.3,
  }
}

/**
 * The orientation of a shot's rest view, for planes set parallel to it.
 * A camera's lookAt points its -z at the target, so a plane given this
 * quaternion faces the camera (an Object3D's lookAt would face it away).
 */
export function useRestQuaternion(shot: Shot) {
  return useMemo(() => {
    const o = new THREE.PerspectiveCamera()
    o.position.copy(shot.pos)
    o.lookAt(shot.target)
    return o.quaternion.clone()
  }, [shot])
}

/** Current frame geometry: CSS size, device pixel ratio, aspect. */
export function frameOf(state: { size: { width: number; height: number }; viewport: { dpr: number } }) {
  const { width, height } = state.size
  const aspect = width / height
  return { width, height, dpr: state.viewport.dpr, pxH: height * state.viewport.dpr, aspect, portrait: aspect < 0.85 }
}

export const restDepth = (shot: Shot) => shot.pos.distanceTo(shot.target)

/**
 * Textures that load in the background, without suspending the stage: for
 * works that are not needed at first paint. `load()` starts the requests
 * (once); `onLoad` receives each texture, configured, as it arrives.
 */
export function useDeferredTextures(ids: readonly ArtworkId[], onLoad: (i: number, t: THREE.Texture) => void) {
  const gl = useThree((s) => s.gl)
  return useMemo(() => {
    let started = false
    const loader = new THREE.TextureLoader()
    return {
      load() {
        if (started) return
        started = true
        ids.forEach((id, i) => loader.load(ART_BASE + ARTWORKS[id].file, (t) => onLoad(i, configureTexture(t, gl))))
      },
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, ids])
}
