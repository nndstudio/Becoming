import { Component, Suspense, useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react'
import { Canvas, createPortal, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { CHAPTERS } from '../content/story'
import { director } from '../director/director'
import { audio } from '../audio/engine'
import { FOV, updateLife, updateLook } from './kit'
import { shaders } from './shaders'
import { QUALITY, stage, tierDpr, type QualityTier } from './store'
import { Awakening } from './scenes/Awakening'
import { Prologue } from './scenes/Prologue'
import { Beginning } from './scenes/Beginning'
import { Story } from './scenes/Story'
import { Breaking } from './scenes/Breaking'
import { Life } from './scenes/Life'
import { Faith } from './scenes/Faith'
import { Design } from './scenes/Design'
import { Gallery } from './scenes/Gallery'
import { Depth } from './Depth'

export interface SceneProps {
  index: number
  camera: THREE.PerspectiveCamera
  reduced: boolean
}

/** One independent scene per chapter, in director order. */
const SCENES: Record<string, ComponentType<SceneProps>> = {
  // The opening is drawn in the DOM (Intro.tsx); its GL scene is the empty dark
  // the Awakening's ink spreads from. gl/scenes/Film.tsx (the designed desert) is kept, unstaged.
  film: () => null,
  awakening: Awakening,
  prologue: Prologue,
  beginning: Beginning,
  // Redesign 2026-12-10: the works fill the screen, the words over them (scenes/Story.tsx).
  // The earlier rooms (Create, Listen, Explore, Believe) are kept, unstaged.
  create: Story,
  listen: Story,
  explore: Story,
  design: Design,
  believe: Faith, // IV — I believe, the artist's handoff (2026-12-11): his faith works under his words (scenes/Faith.tsx)
  breaking: Breaking,
  life: Life, // VI — The Life I Am Still Becoming (the artist's story, 2026-12-18): his Sedona films under his words
  becoming: Gallery,
}

const NO_DEPTH = new Set(['film', 'beginning', 'design', 'believe', 'breaking', 'life', 'becoming'])

/** Scenes register here; the compositor renders whichever the director needs. */
const registry: ({ scene: THREE.Scene; camera: THREE.PerspectiveCamera } | undefined)[] = []
if (import.meta.env.DEV) (window as unknown as { __scenes: unknown }).__scenes = registry

function SceneHost({ index, reduced }: { index: number; reduced: boolean }) {
  const { scene, camera } = useMemo(() => {
    const s = new THREE.Scene()
    s.background = new THREE.Color(CHAPTERS[index].palette.bg)
    const c = new THREE.PerspectiveCamera(FOV, 1, 0.1, 120)
    c.position.set(0, 0, 6)
    return { scene: s, camera: c }
  }, [index])
  useEffect(() => {
    registry[index] = { scene, camera }
    return () => void (registry[index] = undefined)
  }, [index, scene, camera])
  const Scene = SCENES[CHAPTERS[index].id]
  // The gallery chapters get the shared depth layers; the opening and
  // Chapter II have their own designed sets.
  const depth = !NO_DEPTH.has(CHAPTERS[index].id)
  return createPortal(
    <>
      <Scene index={index} camera={camera} reduced={reduced} />
      {depth && <Depth index={index} camera={camera} reduced={reduced} />}
    </>,
    scene,
    { camera },
  )
}

/**
 * Takes over rendering (priority 1). A settled chapter is drawn straight to
 * the screen — no offscreen copy, no resampling. Only while the director
 * travels are both chapters drawn offscreen and joined by the transition.
 */
function Compositor({ tier, reduced }: { tier: QualityTier; reduced: boolean }) {
  const { gl, size, viewport } = useThree()
  const pass = useMemo(() => {
    const rts = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }))
    const uniforms = {
      uFrom: { value: rts[0].texture },
      uTo: { value: rts[1].texture },
      uT: { value: 0 },
      uOrigin: { value: new THREE.Vector2(0.5, 0.5) },
      uAspect: { value: 1 },
      uInk: { value: new THREE.Color() },
      uTime: { value: 0 },
    }
    const mat = new THREE.ShaderMaterial({
      vertexShader: shaders.transition.vertex,
      fragmentShader: shaders.transition.fragment,
      uniforms,
      depthTest: false,
      depthWrite: false,
    })
    const scene = new THREE.Scene()
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat))
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    return { rts, uniforms, scene, camera }
  }, [])

  useEffect(() => {
    const s = QUALITY[tier].transitionScale
    const w = Math.max(1, Math.round(size.width * viewport.dpr * s))
    const h = Math.max(1, Math.round(size.height * viewport.dpr * s))
    pass.rts.forEach((rt) => rt.setSize(w, h))
  }, [size, viewport.dpr, tier, pass])

  useEffect(() => () => pass.rts.forEach((rt) => rt.dispose()), [pass])

  useFrame((state, dt) => {
    audio.update(dt)
    updateLook(dt, reduced)
    updateLife(state.clock.elapsedTime, dt, reduced, audio.levels.rms)
    const aspect = size.width / size.height
    for (const r of registry) {
      if (r && r.camera.aspect !== aspect) {
        r.camera.aspect = aspect
        r.camera.updateProjectionMatrix()
      }
    }
    const { from, to, t } = director
    const B = registry[to]
    if (!B) {
      gl.setRenderTarget(null)
      gl.setClearColor(CHAPTERS[to].palette.bg)
      gl.clear()
      return
    }
    const A = registry[from]
    if (from === to || t >= 1 || !A) {
      gl.setRenderTarget(null)
      gl.render(B.scene, B.camera)
      return
    }
    gl.setRenderTarget(pass.rts[0])
    gl.render(A.scene, A.camera)
    gl.setRenderTarget(pass.rts[1])
    gl.render(B.scene, B.camera)
    gl.setRenderTarget(null)
    const u = pass.uniforms
    u.uT.value = t
    u.uOrigin.value.set(director.origin.x, director.origin.y)
    u.uAspect.value = aspect
    u.uInk.value.set(CHAPTERS[to].palette.ink).lerp(new THREE.Color(CHAPTERS[to].palette.bg), 0.35)
    u.uTime.value = state.clock.elapsedTime
    gl.render(pass.scene, pass.camera)
  }, 1)

  return null
}

/** Signals readiness once every scene's textures have resolved. */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => onReady(), [onReady])
  return null
}

/** Catches shader compile errors, texture failures and renderer crashes. */
class StageBoundary extends Component<{ onError: (reason: string) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.warn('[BECOMING] The stage failed; it is built again (App.tsx onStageFailure).', error)
    this.props.onError(error instanceof Error ? error.message : 'WebGL stage error')
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

interface StageProps {
  tier: QualityTier
  reduced: boolean
  /** Hidden behind something that needs the graphics power (the way into the meditation room): draw only when asked. */
  rest?: boolean
  eventSource: HTMLElement
  onReady: () => void
  onFailure: (reason: string) => void
  onTierChange?: (tier: QualityTier) => void
}

/** The persistent rendering environment: one canvas, eight scenes. */
export default function Stage({ tier: initialTier, reduced, rest, eventSource, onReady, onFailure, onTierChange }: StageProps) {
  const [tier, setTier] = useState<QualityTier>(initialTier)
  const [pinned] = useState(() => new URLSearchParams(window.location.search).has('quality'))
  const changeTier = (next: QualityTier) => {
    setTier(next)
    onTierChange?.(next)
  }

  // Reduced motion renders on demand: while travelling, and briefly after input.
  useEffect(() => {
    if (!reduced) return
    const tick = () => {
      if (director.busy || performance.now() < stage.awakeUntil) stage.invalidate()
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [reduced])

  return (
    <StageBoundary onError={onFailure}>
      <Canvas
        className="stage-canvas"
        flat
        dpr={tierDpr(tier)}
        frameloop={reduced || rest ? 'demand' : 'always'}
        eventSource={eventSource}
        eventPrefix="client"
        gl={{ antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance' }}
        onCreated={({ gl, invalidate }) => {
          stage.invalidate = () => invalidate()
          const canvas = gl.domElement
          canvas.setAttribute('aria-hidden', 'true')
          canvas.addEventListener(
            'webglcontextlost',
            (event) => {
              event.preventDefault()
              // a stage taken down gives its own context up (Opening film on the ring, the switch to the edition)
              if (canvas.isConnected) onFailure('WebGL context lost')
            },
            { once: true },
          )
        }}
      >
        <PerformanceMonitor
          flipflops={pinned ? 0 : 4}
          onDecline={() => !pinned && tier > 0 && changeTier((tier - 1) as QualityTier)}
          onIncline={() => !pinned && tier < initialTier && changeTier((tier + 1) as QualityTier)}
          onFallback={() => !pinned && changeTier(0)}
        />
        <Compositor tier={tier} reduced={reduced} />
        <Suspense fallback={null}>
          {CHAPTERS.map((c, i) => (
            <SceneHost key={c.id} index={i} reduced={reduced} />
          ))}
          <Ready onReady={onReady} />
        </Suspense>
      </Canvas>
    </StageBoundary>
  )
}
