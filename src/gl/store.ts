/**
 * Mutable, render-loop friendly state shared between the DOM and the WebGL
 * stage. Deliberately NOT React state: these values change every frame.
 * The DOM writes, useFrame reads. Where the film *is* lives in the director.
 */
/** stage.hover ids of collection works start here (the story works are 0–3). */
export const COLLECTION_HOVER = 100

export const stage = {
  /** Pointer in normalised device coordinates (-1..1), y up. */
  pointer: { x: 0, y: 0, active: false, down: false },
  /** Accumulated drag while the pointer is down (viewport widths / heights). */
  drag: { x: 0, y: 0 },
  /** performance.now() of the last pointer movement. */
  lastMove: 0,
  /** A pluck requested from the DOM (keyboard / button) for "I listen". */
  pluck: null as null | { u: number; velocity: number },
  /** Work under the visitor's pointer or focus in "Still becoming" (-1 none). */
  hover: -1,
  /** Demand-rendering: keep frames coming until this time (reduced motion). */
  awakeUntil: 0,
  invalidate: () => {},
}

export type QualityTier = 0 | 1 | 2 // low, medium, high

/**
 * Rendering tiers. `dprCap` is applied to the device's native pixel ratio
 * (never above 2); `transitionScale` sizes the two offscreen frames used only
 * while travelling between chapters. The PerformanceMonitor steps down a tier
 * when frames drop. Settled chapters are always drawn straight to the screen.
 */
export const QUALITY = [
  { name: 'low', dprCap: 1, transitionScale: 0.75 },
  { name: 'medium', dprCap: 1.5, transitionScale: 1 },
  { name: 'high', dprCap: 2, transitionScale: 1 },
] as const

/** Native device pixel ratio, capped by the tier (and absolutely at 2). */
export function tierDpr(tier: QualityTier) {
  return Math.min(window.devicePixelRatio || 1, QUALITY[tier].dprCap, 2)
}

if (import.meta.env.DEV) {
  ;(window as unknown as { __becoming: unknown }).__becoming = { stage, QUALITY }
}
