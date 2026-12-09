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

export const QUALITY = [
  { name: 'low', dpr: [0.75, 1], segments: 96, particles: 1800, grain: 0.6 },
  { name: 'medium', dpr: [1, 1.5], segments: 160, particles: 5000, grain: 0.8 },
  { name: 'high', dpr: [1, 2], segments: 256, particles: 11000, grain: 1 },
] as const

// Dev-only inspection handle for QA scripts (stripped from production builds).
if (import.meta.env.DEV) {
  ;(window as unknown as { __becoming: unknown }).__becoming = { stage, QUALITY }
}
