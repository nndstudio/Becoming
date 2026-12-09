import { Component, Suspense, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { LivingPigments } from './LivingPigments'
import { stage, tierDpr, type QualityTier } from './store'

/** Catches shader compile errors, texture failures and renderer crashes. */
class StageBoundary extends Component<{ onError: (reason: string) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.warn('[BECOMING] WebGL stage failed, switching to editorial edition.', error)
    this.props.onError(error instanceof Error ? error.message : 'WebGL stage error')
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

interface StageProps {
  tier: QualityTier
  reduced: boolean
  eventSource: HTMLElement
  onReady: () => void
  onFailure: (reason: string) => void
  onTierChange?: (tier: QualityTier) => void
}

/**
 * The fixed, full-viewport WebGL layer. Everything DOM sits above it; pointer
 * events are sourced from the page root so the canvas still reacts through
 * the typography.
 */
export default function Stage({ tier: initialTier, reduced, eventSource, onReady, onFailure, onTierChange }: StageProps) {
  const [tier, setTier] = useState<QualityTier>(initialTier)
  // An explicit ?quality= pins the tier (QA, comparisons): no adaptive stepping.
  const [pinned] = useState(() => new URLSearchParams(window.location.search).has('quality'))

  const changeTier = (next: QualityTier) => {
    setTier(next)
    onTierChange?.(next)
  }

  return (
    <StageBoundary onError={onFailure}>
      <Canvas
        className="stage-canvas"
        flat
        dpr={tierDpr(tier)}
        frameloop={reduced ? 'demand' : 'always'}
        eventSource={eventSource}
        eventPrefix="client"
        camera={{ fov: 32, near: 0.1, far: 60, position: [0, 0, 6] }}
        gl={{
          antialias: true, // crisp panel edges; the scene is cheap enough at every tier
          alpha: false,
          stencil: false,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl, invalidate }) => {
          stage.invalidate = () => invalidate()
          gl.setClearColor('#eee9dc')
          const canvas = gl.domElement
          canvas.setAttribute('aria-hidden', 'true')
          canvas.addEventListener(
            'webglcontextlost',
            (event) => {
              event.preventDefault()
              onFailure('WebGL context lost')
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
        <Suspense fallback={null}>
          <LivingPigments tier={tier} reduced={reduced} onReady={onReady} />
        </Suspense>
      </Canvas>
    </StageBoundary>
  )
}
