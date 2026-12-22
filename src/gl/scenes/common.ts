import { useEffect, useMemo } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ARTWORKS, ART_BASE, type ArtworkId } from '../../content/story'
import { configureTexture, type Shot } from '../kit'
import { SurePicture, giveInTurn } from '../picture'

export function useArtTexture(id: ArtworkId) {
  const gl = useThree((s) => s.gl)
  const t = configureTexture(useLoader(SurePicture, ART_BASE + ARTWORKS[id].file), gl)
  useEffect(() => giveInTurn(gl, t), [gl, t])
  return t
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
 * works that are not needed at first paint (the collection). `ensure(set)`
 * keeps exactly those indices on the GPU: it loads what is missing and frees
 * the rest, so a phone never holds all 37 works at once. Each image is drawn
 * no larger than the screen can show it in the gallery (the whole original is
 * still what the viewer dialog opens). `onLoad` receives each texture,
 * configured, as it arrives; `onUnload` when it is freed.
 */
export function useDeferredTextures(ids: readonly ArtworkId[], onLoad: (i: number, t: THREE.Texture) => void, onUnload?: (i: number) => void) {
  const gl = useThree((s) => s.gl)
  return useMemo(() => {
    const held = new Map<number, THREE.Texture | null>()
    const cap = () => {
      const px = Math.ceil(window.innerHeight * Math.min(2, window.devicePixelRatio || 1) * 0.8)
      return Math.min(gl.capabilities.maxTextureSize, Math.max(640, Math.min(2048, px)))
    }
    const load = (i: number) => {
      held.set(i, null)
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        if (!held.has(i) || held.get(i)) return // freed while loading
        const c = cap()
        const k = Math.min(1, c / Math.max(img.naturalWidth, img.naturalHeight))
        let t: THREE.Texture
        if (k < 1) {
          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, Math.round(img.naturalWidth * k))
          canvas.height = Math.max(1, Math.round(img.naturalHeight * k))
          const ctx = canvas.getContext('2d')!
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          t = new THREE.CanvasTexture(canvas)
        } else t = new THREE.Texture(img)
        held.set(i, t)
        onLoad(i, configureTexture(t, gl))
      }
      img.src = ART_BASE + ARTWORKS[ids[i]].file
    }
    return {
      ensure(want: Set<number>) {
        want.forEach((i) => held.has(i) || load(i))
        held.forEach((t, i) => {
          if (want.has(i)) return
          held.delete(i)
          if (t) {
            t.dispose()
            onUnload?.(i)
          }
        })
      },
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, ids])
}
