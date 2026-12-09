import type { ArtworkId } from '../content/story'

/**
 * The prelude: one continuous ~11 s real-time shot.
 *
 * `stage.intro` runs 0 → 1 over PRELUDE.duration seconds. The camera flies down
 * a dark corridor of pigment dust; three works surface out of the void, pass
 * the lens and dissolve behind it; then the camera eases into the opening shot
 * as the first work (color.jpg) condenses and the room dawns.
 *
 * Both the WebGL scene (camera path, panel positions) and the DOM timeline
 * (typography cues) read these numbers, so picture and words stay locked.
 */
export const PRELUDE = {
  /** Seconds the curtain takes before the flight begins. */
  lead: 0.3,
  /** Seconds for stage.intro 0 → 1. */
  duration: 10.6,
}

/** Normalised time at which the camera arrives at the opening composition. */
export const PRELUDE_ARRIVAL = 0.9

export interface PreludePanel {
  art: ArtworkId
  /** Normalised prelude time at which this work is closest to the lens. */
  at: number
  /** Lateral placement (world units, wide screens) — the camera passes beside it. */
  x: number
  y: number
  ry: number
  roll: number
  /** Edge colour of the eroding pigment. */
  accent: string
  /** Approved Phase 01 words that surface with the work. */
  words: string
  label: string
}

export const PRELUDE_PANELS: readonly PreludePanel[] = [
  { art: 'ink', at: 0.3, x: -1.3, y: 0.18, ry: 0.42, roll: 0.03, accent: '#e9e3d6', words: 'I listen.', label: 'Ink / stillness' },
  { art: 'ornament', at: 0.48, x: 1.35, y: -0.12, ry: -0.46, roll: -0.025, accent: '#b3261e', words: 'I explore.', label: 'Form / identity' },
  { art: 'king', at: 0.66, x: -1.2, y: 0.08, ry: 0.38, roll: 0.02, accent: '#f2a93b', words: 'I believe.', label: 'Faith / devotion' },
]

/** Camera depth along the corridor; decelerates into the opening shot. */
export function preludeCameraZ(u: number) {
  const k = Math.min(1, Math.max(0, u / 0.93))
  return 6 + 28 * Math.pow(1 - k, 1.25)
}

/** Each panel sits just ahead of where the camera is at its cue. */
export function preludePanelZ(at: number) {
  return preludeCameraZ(at) - 3.4
}

/** Absolute timeline second for a normalised prelude time. */
export function preludeSecond(u: number) {
  return PRELUDE.lead + u * PRELUDE.duration
}
