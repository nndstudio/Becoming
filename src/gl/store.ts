/**
 * Mutable, render-loop friendly state shared between the DOM choreography
 * (GSAP / ScrollTrigger) and the WebGL stage (React Three Fiber).
 *
 * Deliberately NOT React state: these values change every frame and must never
 * trigger React re-renders. GSAP writes, useFrame reads.
 */
export const stage = {
  /** Target environment position: integer = settled in env, fraction = mid-transition. */
  world: 0,
  /** Whole-document scroll progress 0..1. */
  progress: 0,
  /** Signed scroll velocity, normalised roughly to -1..1. */
  velocity: 0,
  /** Intro build-up 0..1 (pigment condensing into the first artwork). */
  intro: 0,
  /** Pointer in normalised device coordinates (-1..1), y up. */
  pointer: { x: 0, y: 0, active: false },
  /** Set when the DOM wants an on-demand frame (reduced-motion / demand loop). */
  invalidate: () => {},
}

export type QualityTier = 0 | 1 | 2 // low, medium, high

/**
 * Rendering tiers. `dprCap` is applied to the device's native pixel ratio
 * (never above 2); the PerformanceMonitor steps down a tier when frames drop.
 * There is no procedural grain at any tier: the artwork is presented as is.
 */
export const QUALITY = [
  { name: 'low', dprCap: 1, segments: 64, particles: 1200 },
  { name: 'medium', dprCap: 1.5, segments: 96, particles: 3000 },
  { name: 'high', dprCap: 2, segments: 128, particles: 6000 },
] as const

/** Native device pixel ratio, capped by the tier (and absolutely at 2). */
export function tierDpr(tier: QualityTier) {
  return Math.min(window.devicePixelRatio || 1, QUALITY[tier].dprCap, 2)
}

// Dev-only inspection handle for QA scripts (stripped from production builds).
if (import.meta.env.DEV) {
  ;(window as unknown as { __becoming: unknown }).__becoming = { stage, QUALITY }
}
