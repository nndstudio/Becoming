/**
 * The enlarged work, alive (the artist's direction, 2026-12-10: "when user
 * clicks to enlarge image it should show enlarged artwork and artwork should
 * animate"). The viewer's still image is overlaid by a canvas drawing the
 * same work, at the same size and the screen's full resolution, through its
 * living shader (content/life.ts) and its own sequence (content/sequences.ts):
 * painted in as it opens, then its signature motion and its other acts in turn.
 *
 * Lazily loaded with three (never imported from App directly). With reduced
 * motion, motion off, or no WebGL, the still image stays.
 */
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { ARTWORKS, ART_BASE, type ArtworkId } from '../content/story'
import { sequenceOf, seqAt } from '../content/sequences'
import { configureTexture, clipSeen, lifeUniforms } from './kit'
import { shaders } from './shaders'

export default function LiveArt({ art }: { art: ArtworkId }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = ref.current
    if (!host) return
    // A canvas of its own per run: a context once lost cannot be used again.
    const canvas = document.createElement('canvas')
    host.appendChild(canvas)
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' })
    } catch {
      canvas.remove()
      return
    }
    renderer.toneMapping = THREE.NoToneMapping
    renderer.outputColorSpace = THREE.SRGBColorSpace
    const a = ARTWORKS[art]
    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10)
    camera.position.z = 1
    const own = lifeUniforms(art)
    // Its own clock: the exhibition's shared life uniforms are not driven here.
    const u: Record<string, THREE.IUniform> = {
      ...own,
      uMap: { value: null },
      uCrop: { value: new THREE.Vector4(0, 0, 1, 1) },
      // A cut-out (the lion) floats on the viewer's room, as on its wall.
      uCutout: { value: 'cutout' in a && a.cutout ? 1 : 0 },
      uTime: { value: 0 },
      uLive: { value: 0 },
      uAudio: { value: 0 },
      uLean: { value: new THREE.Vector2() },
      uGain: { value: 1.5 },
      uPhase: { value: 0 },
    }
    const material = new THREE.ShaderMaterial({ vertexShader: shaders.art.vertex, fragmentShader: own ? shaders.life.fragment : shaders.art.fragment, uniforms: u, toneMapped: false, transparent: 'cutout' in a && !!a.cutout })
    if (own) material.onBeforeRender = () => clipSeen(art)
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material)
    scene.add(mesh)

    const seq = sequenceOf(art)
    const seed = Math.random()
    let raf = 0
    let opened = -1
    let alive = true
    const pointer = new THREE.Vector2()
    const onMove = (e: PointerEvent) => pointer.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1))
    addEventListener('pointermove', onMove)

    const size = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      // Never past the work's own pixels.
      const dpr = Math.min(devicePixelRatio || 1, 2, a.height / Math.max(1, h))
      renderer.setPixelRatio(Math.max(1, dpr))
      renderer.setSize(w, h, false)
    }
    const ro = new ResizeObserver(size)
    ro.observe(canvas)

    new THREE.TextureLoader().load(ART_BASE + a.file, (t) => {
      if (!alive) return t.dispose()
      u.uMap.value = configureTexture(t, renderer)
      opened = performance.now()
      size()
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        const t = (now - opened) / 1000
        u.uTime.value = t
        u.uLive.value = Math.min(1, t / 0.8)
        u.uGain.value = 1.5 + 0.5 * Math.sin(t * 0.35)
        ;(u.uLean.value as THREE.Vector2).lerp(pointer, 0.05)
        if (u.uSeq && u.uSeqF) {
          const [k, y, s] = seqAt(seq, t, seed)
          ;(u.uSeq.value as THREE.Vector4).set(k, y, 1, s)
          const r = (seq.angle * Math.PI) / 180
          ;(u.uSeqF.value as THREE.Vector4).set(seq.focus[0], seq.focus[1], Math.cos(r), Math.sin(r))
        }
        renderer.render(scene, camera)
        host.dataset.live = '1'
      }
      raf = requestAnimationFrame(frame)
    })

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      removeEventListener('pointermove', onMove)
      ;(u.uMap.value as THREE.Texture | null)?.dispose()
      material.dispose()
      mesh.geometry.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
  }, [art])
  return <div ref={ref} className="viewer-live" aria-hidden="true" />
}
