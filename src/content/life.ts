/**
 * How each work comes to life (the artist's direction, 2026-12-09: every
 * artwork is animated). A recipe is written for the work from what is in it:
 * its hair, sky, water, smoke, foliage, rays, lettering, symbols. Motion and
 * light come only from the work's own pixels (gl/shaders/life.frag.glsl);
 * `keep` holds the parts that must stay still and exact (a face, an eye, a
 * symbol). Coordinates are the work's own: x right, y down, 0..1 of the full
 * image. Angles in degrees (0 right, 90 down, -90 up). Amplitudes are
 * fractions of the image: 0.004 is about 4 px on a 1000 px work.
 *
 * Reduced motion and fidelity QA (`?life=off`) show the untouched work.
 */
import type { ArtworkId } from './story'

type XY = readonly [number, number]
export type Effect =
  /** A swell about a centre (amp ~0.006–0.015), and a lean towards the visitor. */
  | { kind: 'breathe'; at: XY; r: XY; amp: number; speed: number; lean?: number; phase?: number }
  /** A slow drift along a direction: hair, cloud, smoke, water, leaves. */
  | { kind: 'flow'; at: XY; r: XY; amp: number; scale: number; speed: number; angle: number; cross?: number; seed?: number }
  /** Heat shimmer. */
  | { kind: 'haze'; at: XY; r: XY; amp: number; scale: number; speed: number }
  /** Rays of one hue turning about a centre (radians per second). */
  | { kind: 'rays'; at: XY; rIn: number; rOut: number; speed: number; y?: XY; hue?: XY }
  /** A highlight travelling across light pixels in a box, every `period` seconds. */
  | { kind: 'glint'; box: readonly [number, number, number, number]; period: number; width?: number; light?: number; slope?: number; gain?: number }
  /** A heart that beats (audio/heart.ts): it swells a little and its own red glows on each beat. */
  | { kind: 'beat'; at: XY; r: XY; amp: number; light: number; hue: XY }
  /** Light travelling through pixels of one hue, in waves. */
  | { kind: 'pulse'; at: XY; r: XY; hue: XY; sat?: number; amp: number; scale: number; speed: number; angle: number }

export interface Life {
  /** What comes to life, in words (for the manifest and the artist's review). */
  note: string
  keep?: { at: XY; r: XY }[]
  effects: Effect[]
}

const WARM: XY = [14, 58]
const GOLD: XY = [32, 58]
const RED: XY = [345, 18]

// Shared gestures, written once and placed per work.
const sway = (at: XY, r: XY, seed = 1, amp = 0.003): Effect => ({ kind: 'flow', at, r, amp, scale: 6, speed: 0.2, angle: 0, cross: 0.9, seed })
const hair = (at: XY, r: XY, angle: number, amp = 0.005, seed = 2): Effect => ({ kind: 'flow', at, r, amp, scale: 3.2, speed: 0.24, angle, cross: 0.45, seed })
const flame = (at: XY, r: XY, hue: XY = WARM): Effect[] => [
  { kind: 'flow', at, r, amp: 0.009, scale: 4.5, speed: 0.7, angle: -90, cross: 0.7, seed: 9 },
  { kind: 'pulse', at, r, hue, sat: 0.35, amp: 0.3, scale: 26, speed: 3.2, angle: -90 },
]
const breathe = (at: XY, r: XY, amp = 0.008, speed = 0.55, lean = 0.004): Effect => ({ kind: 'breathe', at, r, amp, speed, lean })
const heartbeat = (at: XY, r: XY): Effect => ({ kind: 'breathe', at, r, amp: 0.012, speed: 5.2, lean: 0.002 })
const heart = (at: XY, r: XY, amp = 0.03, light = 0.6, hue: XY = RED): Effect => ({ kind: 'beat', at, r, amp, light, hue })
const glow = (at: XY, r: XY, hue: XY, amp = 0.18, angle = -90, sat = 0.3): Effect => ({ kind: 'pulse', at, r, hue, sat, amp, scale: 10, speed: 1, angle })
const glint = (box: readonly [number, number, number, number], period = 9, light = 0.55): Effect => ({ kind: 'glint', box, period, width: 0.05, light, slope: 0.5, gain: 0.45 })
const water = (at: XY, r: XY, angle = 0, amp = 0.006): Effect => ({ kind: 'flow', at, r, amp, scale: 5, speed: 0.4, angle, cross: 1, seed: 11 })
const shimmer = (at: XY, r: XY, amp = 0.0018): Effect => ({ kind: 'haze', at, r, amp, scale: 28, speed: 2.6 })
const ALL: XY = [0.5, 0.5]
const WIDE: XY = [0.75, 0.75]

export const LIFE: Partial<Record<ArtworkId, Life>> = {
  color: {
    note: 'Her hair streams on in the wind it was drawn in; light runs along the yellow strands; the leaves at her shoulder stir. Her face stays still.',
    keep: [{ at: [0.4, 0.55], r: [0.13, 0.2] }],
    effects: [
      { kind: 'flow', at: [0.62, 0.4], r: [0.6, 0.62], amp: 0.007, scale: 2.6, speed: 0.22, angle: -35, cross: 0.5 },
      { kind: 'flow', at: [0.12, 0.35], r: [0.2, 0.4], amp: 0.005, scale: 3, speed: 0.18, angle: -110, cross: 0.4, seed: 3 },
      { kind: 'pulse', at: [0.6, 0.4], r: [0.6, 0.6], hue: [48, 68], sat: 0.5, amp: 0.22, scale: 18, speed: 1.4, angle: -35 },
      { kind: 'flow', at: [0.15, 0.88], r: [0.2, 0.14], amp: 0.004, scale: 5, speed: 0.15, angle: 0, cross: 0.8, seed: 7 },
    ],
  },
  ink: {
    note: 'The hair keeps dissolving into ink, drifting away to the right; the drops of ink tremble. Her face stays still.',
    keep: [{ at: [0.2, 0.45], r: [0.08, 0.2] }, { at: [0.84, 0.86], r: [0.14, 0.1] }],
    effects: [
      { kind: 'flow', at: [0.56, 0.42], r: [0.3, 0.3], amp: 0.005, scale: 7, speed: 0.3, angle: 5, cross: 0.6 },
      { kind: 'breathe', at: [0.24, 0.42], r: [0.14, 0.26], amp: 0.006, speed: 0.5, lean: 0.004 },
    ],
  },
  ornament: {
    note: 'The ornament breathes like a flower opening; its leaves and petals stir; light passes through the reds. Her face stays still.',
    keep: [{ at: [0.5, 0.47], r: [0.08, 0.11] }],
    effects: [
      { kind: 'breathe', at: [0.5, 0.46], r: [0.5, 0.5], amp: 0.008, speed: 0.45, lean: 0.004 },
      { kind: 'flow', at: [0.5, 0.45], r: [0.5, 0.5], amp: 0.003, scale: 5, speed: 0.16, angle: -90, cross: 0.8 },
      { kind: 'pulse', at: [0.5, 0.45], r: [0.5, 0.5], hue: [345, 12], sat: 0.45, amp: 0.16, scale: 14, speed: 0.9, angle: -90 },
    ],
  },
  king: {
    note: 'The figure breathes and leans towards the visitor; the halo’s rays turn; the sunburst at the foot turns the other way; a glint crosses JESUS IS KING; the stars catch the light.',
    effects: [
      { kind: 'breathe', at: [0.505, 0.445], r: [0.255, 0.245], amp: 0.012, speed: 0.55, lean: 0.007 },
      { kind: 'rays', at: [0.5, 0.37], rIn: 0.12, rOut: 0.38, speed: 0.05, y: [0, 0.55], hue: WARM },
      { kind: 'rays', at: [0.5, 1.08], rIn: 0, rOut: 0.8, speed: -0.035, y: [0.875, 1], hue: WARM },
      { kind: 'glint', box: [0.12, 0.71, 0.88, 0.81], period: 8, width: 0.04, light: 0.62, slope: 0.6, gain: 0.45 },
      { kind: 'pulse', at: [0.5, 0.77], r: [0.45, 0.12], hue: [350, 12], sat: 0.55, amp: 0.25, scale: 30, speed: 2.4, angle: 0 },
    ],
  },
  nirvana: {
    note: 'The paper birds fly on, the upper flock rising to the left and the lower one to the right; her hair of paint billows and breathes; the drips run down; light moves through the yellows and oranges. Her face stays still.',
    keep: [{ at: [0.7, 0.42], r: [0.11, 0.13] }],
    effects: [
      { kind: 'flow', at: [0.14, 0.12], r: [0.18, 0.15], amp: 0.008, scale: 3.5, speed: 0.5, angle: -150, cross: 0.4, seed: 21 },
      { kind: 'flow', at: [0.86, 0.85], r: [0.2, 0.17], amp: 0.008, scale: 3.5, speed: 0.5, angle: -35, cross: 0.4, seed: 22 },
      breathe([0.4, 0.32], [0.34, 0.24], 0.009, 0.45, 0.004),
      hair([0.38, 0.4], [0.36, 0.3], -160, 0.005, 23),
      { kind: 'flow', at: [0.25, 0.8], r: [0.15, 0.12], amp: 0.005, scale: 4, speed: 0.3, angle: 90, cross: 0.2, seed: 24 },
      glow([0.4, 0.45], [0.45, 0.45], [20, 60], 0.22, -140, 0.45),
    ],
  },
  lion: {
    note: 'The mane streams back from the roar; the jaw works; a glint crosses the Star of David. The eye and the star stay still.',
    keep: [
      { at: [0.66, 0.2], r: [0.06, 0.05] },
      { at: [0.5, 0.81], r: [0.12, 0.08] },
    ],
    effects: [
      { kind: 'flow', at: [0.42, 0.45], r: [0.55, 0.55], amp: 0.006, scale: 3.4, speed: 0.3, angle: -140, cross: 0.5 },
      { kind: 'breathe', at: [0.7, 0.45], r: [0.2, 0.2], amp: 0.012, speed: 0.9, lean: 0.004 },
      { kind: 'glint', box: [0.36, 0.7, 0.64, 0.93], period: 6, width: 0.05, light: 0.45, slope: 0.4, gain: 0.5 },
      { kind: 'pulse', at: [0.45, 0.45], r: [0.55, 0.55], hue: [262, 300], sat: 0.4, amp: 0.2, scale: 12, speed: 1.1, angle: -140 },
    ],
  },
  az01: {
    note: 'Clouds drift across the canyon; the sun’s rays shimmer; heat rises off the road; the brush along it stirs.',
    effects: [
      { kind: 'flow', at: [0.5, 0.12], r: [0.65, 0.2], amp: 0.008, scale: 2.4, speed: 0.12, angle: 0, cross: 0.3 },
      { kind: 'pulse', at: [0.85, 0.12], r: [0.35, 0.3], hue: [35, 60], sat: 0.15, amp: 0.16, scale: 22, speed: 1, angle: 140 },
      { kind: 'haze', at: [0.45, 0.82], r: [0.35, 0.25], amp: 0.0025, scale: 24, speed: 3 },
      { kind: 'flow', at: [0.5, 0.72], r: [0.6, 0.3], amp: 0.003, scale: 7, speed: 0.2, angle: 0, cross: 0.8, seed: 5 },
    ],
  },
  az02: {
    note: 'The evening sky glows and moves behind the rocks; dust hangs in the valley; the desert scrub stirs.',
    effects: [
      { kind: 'flow', at: [0.5, 0.15], r: [0.65, 0.22], amp: 0.007, scale: 2.2, speed: 0.1, angle: 0, cross: 0.3 },
      { kind: 'pulse', at: [0.5, 0.4], r: [0.65, 0.25], hue: [25, 55], sat: 0.3, amp: 0.12, scale: 8, speed: 0.6, angle: -90 },
      { kind: 'haze', at: [0.5, 0.55], r: [0.6, 0.12], amp: 0.0018, scale: 30, speed: 2.4 },
      { kind: 'flow', at: [0.5, 0.82], r: [0.65, 0.25], amp: 0.003, scale: 8, speed: 0.22, angle: 0, cross: 0.8, seed: 4 },
    ],
  },
  az03: {
    note: 'Clouds pass over the mesas; heat shimmers on the plain; the grasses and the scrub move in the wind.',
    effects: [
      { kind: 'flow', at: [0.5, 0.13], r: [0.65, 0.2], amp: 0.007, scale: 2.4, speed: 0.12, angle: 0, cross: 0.3 },
      { kind: 'haze', at: [0.5, 0.5], r: [0.6, 0.1], amp: 0.0018, scale: 30, speed: 2.6 },
      { kind: 'flow', at: [0.5, 0.8], r: [0.65, 0.28], amp: 0.0035, scale: 8, speed: 0.25, angle: 0, cross: 0.8, seed: 6 },
    ],
  },
  // The collection (nnart.co), work by work.
  n01: { note: 'The flame above the skull burns and flickers; the cross in it holds still.', keep: [{ at: [0.5, 0.17], r: [0.045, 0.07] }], effects: [...flame([0.5, 0.18], [0.14, 0.17])] },
  n02: { note: 'The praying hands breathe; light rises through the orange sunburst; a glint runs round the gold frame.', effects: [breathe([0.5, 0.42], [0.18, 0.22], 0.006), glow([0.5, 0.4], [0.4, 0.3], WARM, 0.22), glint([0.05, 0.02, 0.95, 0.15], 10), glint([0.05, 0.8, 0.95, 0.98], 10)] },
  n03: { note: 'The lion roars, its mane stirring; a glint crosses the Star of David.', keep: [{ at: [0.62, 0.25], r: [0.05, 0.04] }], effects: [hair([0.45, 0.35], [0.4, 0.35], -150), breathe([0.73, 0.33], [0.14, 0.14], 0.012, 0.9), glint([0.4, 0.68, 0.6, 0.8], 7, 0.5)] },
  n04: { note: 'The watercolour keeps washing across the paper around him; the blue water below moves. His face stays still.', keep: [{ at: [0.32, 0.42], r: [0.14, 0.24] }], effects: [{ kind: 'flow', at: [0.6, 0.45], r: WIDE, amp: 0.007, scale: 2.2, speed: 0.12, angle: 0, cross: 0.6, seed: 4 }, water([0.5, 0.85], [0.6, 0.2]), glow([0.6, 0.3], WIDE, [12, 45], 0.15, 0)] },
  n05: { note: 'The flowers of the frame open and stir; the ornament breathes round her. Her face stays still.', keep: [{ at: [0.5, 0.47], r: [0.07, 0.11] }], effects: [breathe([0.5, 0.48], [0.3, 0.4], 0.008, 0.45), sway(ALL, WIDE, 3, 0.0025)] },
  n06: { note: 'The lilies sway; green light moves through the collage. Her face stays still.', keep: [{ at: [0.76, 0.42], r: [0.14, 0.2] }], effects: [sway([0.35, 0.45], [0.35, 0.45], 5, 0.004), glow([0.4, 0.6], WIDE, [70, 160], 0.2, 0)] },
  n07: { note: 'The halo’s gold glows and fades in the dark; the body is lowered, breathing.', effects: [glow([0.45, 0.27], [0.3, 0.2], GOLD, 0.35, -90, 0.2), breathe([0.5, 0.45], [0.35, 0.3], 0.006, 0.35), glint([0.25, 0.86, 0.75, 0.94], 12, 0.3)] },
  n08: { note: 'The dove’s wings beat; red light rises behind the hands; a glint crosses PRAY.', effects: [breathe([0.5, 0.12], [0.25, 0.09], 0.02, 0.8), glow([0.5, 0.45], [0.45, 0.35], RED, 0.25, -90, 0.4), glint([0.12, 0.76, 0.88, 0.9], 8, 0.7)] },
  n09: { note: 'The red flame burns over the cracked skull; the cross in it holds still.', keep: [{ at: [0.5, 0.15], r: [0.05, 0.09] }], effects: [...flame([0.5, 0.25], [0.22, 0.27], [0, 30])] },
  n10: { note: 'The ship rocks on a moving sea; the octopus’s tentacles curl.', effects: [breathe([0.42, 0.3], [0.22, 0.17], 0.007, 0.6, 0.006), water([0.45, 0.45], [0.45, 0.12]), { kind: 'flow', at: [0.5, 0.75], r: [0.45, 0.28], amp: 0.006, scale: 3.5, speed: 0.25, angle: -90, cross: 1, seed: 8 }] },
  n11: { note: 'The whole sea moves slowly: the whale breathes, the drawn water swells.', effects: [water(ALL, WIDE, 0, 0.004), breathe([0.55, 0.15], [0.35, 0.14], 0.01, 0.4), shimmer(ALL, WIDE, 0.0012)] },
  n12: { note: 'The lion roars, its golden mane streaming; light passes through the gold; a glint crosses the star.', keep: [{ at: [0.68, 0.3], r: [0.05, 0.04] }], effects: [hair([0.6, 0.4], [0.35, 0.3], -140, 0.006), breathe([0.72, 0.44], [0.14, 0.13], 0.012, 0.9), glow([0.6, 0.4], [0.4, 0.35], [38, 58], 0.2, -140, 0.5), glint([0.38, 0.73, 0.62, 0.9], 7, 0.45)] },
  n13: { note: 'Her hair falls and stirs; the roses sway; a glint crosses ALEXANDRIA. Her face stays still.', keep: [{ at: [0.42, 0.33], r: [0.1, 0.12] }], effects: [hair([0.35, 0.5], [0.35, 0.35], 90, 0.004), sway([0.5, 0.75], [0.35, 0.15], 4), glint([0.05, 0.05, 0.95, 0.16], 9, 0.25)] },
  n14: { note: 'Her hair stirs; the blue glow round her head breathes; the flowers move. Her face stays still.', keep: [{ at: [0.35, 0.22], r: [0.17, 0.2] }], effects: [hair([0.72, 0.3], [0.25, 0.25], 60), glow([0.6, 0.3], [0.45, 0.35], [180, 260], 0.18, -90), sway([0.6, 0.35], [0.1, 0.08], 6)] },
  n15: { note: 'Her blue hair moves; the red flowers sway and glow. Her face stays still.', keep: [{ at: [0.5, 0.48], r: [0.14, 0.2] }], effects: [hair([0.5, 0.6], [0.5, 0.45], 90, 0.005), sway([0.68, 0.12], [0.18, 0.12], 7, 0.004), glow([0.68, 0.12], [0.2, 0.14], RED, 0.25)] },
  n16: { note: 'The demon mask glows red; the roses and leaves sway; the arched lettering catches the light.', keep: [{ at: [0.42, 0.42], r: [0.06, 0.08] }], effects: [breathe([0.5, 0.45], [0.25, 0.25], 0.006, 0.5), glow([0.65, 0.4], [0.15, 0.18], RED, 0.25, 0, 0.5), sway([0.5, 0.72], [0.2, 0.14], 2, 0.004), glint([0.1, 0.05, 0.9, 0.3], 10, 0.5)] },
  n17: { note: 'The rose opens and closes; her hair stirs below. Her face stays still.', keep: [{ at: [0.65, 0.38], r: [0.2, 0.3] }], effects: [breathe([0.2, 0.4], [0.2, 0.2], 0.012, 0.5), hair([0.5, 0.88], [0.5, 0.16], 90)] },
  n18: { note: 'The flowers round the eye breathe and stir; blue light moves through them. The eye, and the small eye in the flower, stay still.', keep: [{ at: [0.52, 0.33], r: [0.12, 0.07] }, { at: [0.46, 0.585], r: [0.04, 0.03] }], effects: [breathe([0.5, 0.5], [0.45, 0.45], 0.008, 0.45), sway(ALL, WIDE, 5), glow(ALL, WIDE, [200, 250], 0.2)] },
  n19: { note: 'The lion roars, its purple mane streaming; a glint crosses the Star of David.', keep: [{ at: [0.6, 0.22], r: [0.04, 0.04] }], effects: [hair([0.45, 0.35], [0.45, 0.35], -130, 0.006), breathe([0.62, 0.42], [0.16, 0.16], 0.012, 0.9), glow([0.5, 0.4], [0.5, 0.4], [262, 300], 0.15, -130), glint([0.35, 0.68, 0.65, 0.85], 7, 0.45)] },
  n20: { note: 'The wings beat over the 25th; her hair stirs; the roses sway; a glint crosses Anniversary. Her face stays still.', keep: [{ at: [0.5, 0.55], r: [0.12, 0.15] }], effects: [breathe([0.5, 0.06], [0.3, 0.08], 0.02, 0.8), hair([0.5, 0.6], [0.3, 0.3], 90, 0.004), sway([0.5, 0.75], [0.45, 0.2], 3), glint([0.3, 0.84, 0.95, 0.98], 9, 0.5)] },
  n21: { note: 'The light round the risen Christ glows and breathes; he rises a little towards the visitor; his robes stir.', keep: [{ at: [0.5, 0.13], r: [0.05, 0.05] }], effects: [glow([0.5, 0.25], [0.4, 0.35], [25, 60], 0.5, -90, 0.12), breathe([0.5, 0.35], [0.3, 0.35], 0.01, 0.5, 0.006), hair([0.5, 0.6], [0.3, 0.3], 90, 0.004), shimmer([0.5, 0.4], [0.45, 0.45], 0.0015)] },
  n22: { note: 'Sparks of gold rise and glitter round the cross; a glint runs along its arms.', keep: [{ at: [0.5, 0.5], r: [0.17, 0.42] }], effects: [{ kind: 'flow', at: ALL, r: WIDE, amp: 0.006, scale: 7, speed: 0.5, angle: -90, cross: 0.6, seed: 12 }, glow(ALL, WIDE, GOLD, 0.3, -90, 0.3), glint([0.15, 0.18, 0.85, 0.3], 9, 0.45)] },
  n23: { note: 'Each of the six women breathes in her panel; light moves across the gilding; a glint runs along the gold.', effects: [breathe([0.18, 0.3], [0.14, 0.17], 0.012, 0.5), breathe([0.5, 0.3], [0.14, 0.17], 0.012, 0.55), breathe([0.82, 0.3], [0.14, 0.17], 0.012, 0.6), breathe([0.18, 0.72], [0.14, 0.17], 0.012, 0.52), breathe([0.5, 0.72], [0.14, 0.17], 0.012, 0.58), breathe([0.82, 0.72], [0.14, 0.17], 0.012, 0.62), glow(ALL, WIDE, [25, 60], 0.4, 0, 0.12), glint([0, 0, 1, 1], 11, 0.3)] },
  n24: { note: 'The lamb, the angel, the dove and the light at the narrow gate each breathe; light moves through the gilding and lettering.', effects: [breathe([0.25, 0.3], [0.16, 0.14], 0.012, 0.5), breathe([0.75, 0.25], [0.18, 0.16], 0.014, 0.7), breathe([0.25, 0.72], [0.18, 0.16], 0.014, 0.6), breathe([0.75, 0.72], [0.12, 0.16], 0.012, 0.45), glow(ALL, WIDE, [25, 60], 0.4, 0, 0.12), glint([0, 0, 1, 1], 12, 0.3)] },
  n25: { note: 'The heart beats among the flowers; the flowers stir around it.', effects: [heartbeat([0.38, 0.55], [0.22, 0.32]), sway(ALL, WIDE, 4, 0.003)] },
  n26: { note: 'The great wave rolls; the red sun glows behind it. The eyes stay still.', keep: [{ at: [0.27, 0.27], r: [0.14, 0.07] }, { at: [0.73, 0.27], r: [0.14, 0.07] }], effects: [water([0.5, 0.8], [0.65, 0.25], 180, 0.006), glow([0.5, 0.55], [0.25, 0.2], RED, 0.2, -90, 0.5), breathe([0.5, 0.55], [0.22, 0.2], 0.006, 0.4)] },
  n27: { note: 'The lines of her hair flow; a glint crosses Peace, love, hope. Her face stays still.', keep: [{ at: [0.4, 0.55], r: [0.2, 0.3] }], effects: [hair(ALL, WIDE, 90, 0.005), glint([0.62, 0.02, 1, 0.3], 9, 0.7)] },
  n28: { note: 'The heart beats in the open hands; red light breathes behind it.', effects: [heartbeat([0.5, 0.38], [0.13, 0.15]), glow([0.5, 0.45], [0.35, 0.35], RED, 0.25, -90, 0.35), glint([0.1, 0.05, 0.9, 0.95], 12, 0.5)] },
  n29: { note: 'Light moves through the red pattern; a glint crosses the Hebrew lettering. His face stays still.', keep: [{ at: [0.6, 0.32], r: [0.15, 0.13] }], effects: [glow(ALL, WIDE, RED, 0.2, 45, 0.5), glint([0.25, 0.06, 0.75, 0.16], 9, 0.5)] },
  n30: { note: 'Her hair stirs; her gold jewellery catches the light. Her face stays still.', keep: [{ at: [0.5, 0.24], r: [0.12, 0.13] }], effects: [hair([0.2, 0.4], [0.22, 0.4], 90, 0.004), glow([0.55, 0.45], WIDE, [38, 58], 0.25, -90, 0.45), glint([0, 0.45, 0.25, 1], 10, 0.6)] },
  n31: { note: 'Her dark hair stirs; her jewels catch the light. Her face stays still.', keep: [{ at: [0.5, 0.3], r: [0.15, 0.15] }], effects: [hair([0.3, 0.25], [0.3, 0.3], 90, 0.004), glow([0.5, 0.6], WIDE, [38, 58], 0.25, -90, 0.45), glint([0, 0.45, 0.25, 1], 10, 0.6)] },
  n32: { note: 'The swirling patterns round the crucifixion turn slowly. The figure stays still.', keep: [{ at: [0.45, 0.35], r: [0.13, 0.22] }], effects: [{ kind: 'flow', at: ALL, r: WIDE, amp: 0.005, scale: 3, speed: 0.15, angle: -45, cross: 1, seed: 13 }] },
  n33: { note: 'The wolf snarls; light runs round the orange frame; a glint crosses the warning.', effects: [breathe([0.5, 0.48], [0.14, 0.15], 0.012, 1.2), glow(ALL, WIDE, [10, 35], 0.22, -90, 0.45), glint([0, 0, 1, 0.1], 9, 0.5)] },
  n34: { note: 'The dove’s wings beat; a glint crosses the crown; the scrolls of ornament stir. The face stays still.', keep: [{ at: [0.5, 0.57], r: [0.07, 0.1] }], effects: [breathe([0.45, 0.28], [0.3, 0.25], 0.015, 0.7), glint([0.42, 0.03, 0.58, 0.17], 7, 0.3), sway([0.5, 0.7], [0.45, 0.25], 6)] },
  n35: { note: 'The red sun burns and breathes; the weathered paint shifts; a glint crosses Jesus is King. His face stays still.', keep: [{ at: [0.4, 0.3], r: [0.14, 0.2] }], effects: [breathe([0.75, 0.2], [0.18, 0.25], 0.006, 0.4), glow([0.75, 0.2], [0.22, 0.28], [0, 30], 0.25, -90, 0.5), shimmer(ALL, WIDE, 0.0012), glint([0.2, 0.62, 0.85, 0.85], 9, 0.5)] },
  inri: { note: 'The halo burns and breathes; a glint crosses the sign INRI; the gold of the sprayed wall shimmers. His face stays still.', keep: [{ at: [0.43, 0.38], r: [0.09, 0.14] }], effects: [glow([0.45, 0.21], [0.16, 0.08], GOLD, 0.4, -90, 0.25), glint([0.3, 0.02, 0.5, 0.1], 8, 0.5), shimmer([0.15, 0.6], [0.15, 0.35]), shimmer([0.85, 0.6], [0.15, 0.35])] },
  n49: { note: 'The mane streams back on the wind and the ink splashes stir; the lion breathes. His face, his eye and the lettering stay still.', keep: [{ at: [0.29, 0.44], r: [0.09, 0.15] }, { at: [0.2, 0.84], r: [0.17, 0.05] }], effects: [hair([0.6, 0.45], [0.28, 0.42], 0, 0.005), breathe([0.5, 0.45], [0.42, 0.42], 0.006, 0.4), sway([0.86, 0.5], [0.13, 0.28], 9)] },
  n50: { note: 'The crown of thorns glints gold; his hair stirs and the gold splatter glitters. His face stays still.', keep: [{ at: [0.47, 0.5], r: [0.13, 0.22] }], effects: [glint([0.28, 0.05, 0.7, 0.4], 8, 0.55), glow([0.5, 0.2], [0.22, 0.14], GOLD, 0.3, -90, 0.45), hair([0.62, 0.5], [0.12, 0.3], 90, 0.004), shimmer([0.5, 0.5], [0.3, 0.45])] },
  n51: { note: 'The letters at the centre glow like a coal; a glint crosses the star. The lettering keeps its drawing.', effects: [glow([0.5, 0.45], [0.09, 0.05], WARM, 0.45, -90, 0.5), glint([0.22, 0.22, 0.78, 0.62], 10, 0.4)] },
  n52: { note: 'The airship floats, rising and settling; the clouds drift. The signature stays still.', keep: [{ at: [0.84, 0.86], r: [0.14, 0.06] }], effects: [breathe([0.5, 0.5], [0.46, 0.36], 0.007, 0.25, 0.003), sway([0.5, 0.25], [0.5, 0.2], 3, 0.004)] },
  n53: { note: 'The lungs breathe in and out; the flowers sway; the butterflies beat their wings. The lettering stays still.', keep: [{ at: [0.5, 0.15], r: [0.3, 0.1] }, { at: [0.5, 0.87], r: [0.22, 0.07] }], effects: [breathe([0.5, 0.62], [0.33, 0.26], 0.014, 0.22, 0.001), sway([0.3, 0.64], [0.14, 0.2], 4), sway([0.7, 0.64], [0.14, 0.2], 5), breathe([0.39, 0.29], [0.07, 0.05], 0.03, 1.6, 0), breathe([0.68, 0.32], [0.07, 0.05], 0.03, 1.4, 0), breathe([0.24, 0.39], [0.05, 0.05], 0.03, 1.8, 0)] },
  n54: { note: 'The swallows beat their wings; the lotus and the flowers in her hair stir. Her face stays still.', keep: [{ at: [0.63, 0.27], r: [0.1, 0.1] }], effects: [breathe([0.2, 0.38], [0.16, 0.12], 0.02, 1.2, 0.002), breathe([0.8, 0.62], [0.16, 0.12], 0.02, 1.1, 0.002), sway([0.27, 0.62], [0.12, 0.16], 6), glow([0.5, 0.5], WIDE, [340, 355], 0.18, -90, 0.4)] },
  n55: { note: 'Light runs through the ornament; the sun glows. The carved face keeps its drawing.', effects: [glow([0.5, 0.3], [0.08, 0.08], [320, 345], 0.3, -90, 0.4), glint([0.33, 0.17, 0.68, 0.81], 11, 0.4)] },
  n56: { note: 'The waves roll under the ship; the storm of ink drifts. Her face stays still.', keep: [{ at: [0.45, 0.66], r: [0.14, 0.12] }], effects: [water([0.45, 0.35], [0.3, 0.1], 0, 0.006), sway([0.55, 0.25], [0.3, 0.2], 7, 0.004), sway([0.6, 0.6], [0.3, 0.3], 8, 0.003)] },
  n57: { note: 'The marbled paint flows slowly on. The lettering and the signature stay still.', keep: [{ at: [0.86, 0.05], r: [0.12, 0.04] }, { at: [0.88, 0.95], r: [0.12, 0.04] }], effects: [water(ALL, WIDE, 30, 0.007), water([0.4, 0.4], [0.3, 0.3], -60, 0.004)] },
  n58: { note: 'The waves curl; the lilies stir; a glint passes over the fans. The masks keep their faces.', keep: [{ at: [0.47, 0.35], r: [0.09, 0.17] }, { at: [0.75, 0.62], r: [0.09, 0.17] }, { at: [0.22, 0.2], r: [0.09, 0.17] }], effects: [water([0.3, 0.45], [0.2, 0.15], 0, 0.005), sway(ALL, WIDE, 6, 0.003), glint([0, 0, 1, 1], 11, 0.35)] },
  n59: { note: 'Her hair flows like the sea; the whale swims; the sun glows. Her face stays still.', keep: [{ at: [0.5, 0.83], r: [0.1, 0.1] }], effects: [hair([0.5, 0.58], [0.48, 0.28], 0, 0.006), breathe([0.55, 0.33], [0.3, 0.12], 0.008, 0.3, 0.003), glow([0.5, 0.24], [0.13, 0.1], [5, 20], 0.25, -90, 0.45), water([0.5, 0.1], [0.5, 0.1], 0, 0.003)] },
  n60: { note: 'Light passes over the graphite; the thorns glint. His face, his tears and the signature stay still.', keep: [{ at: [0.5, 0.5], r: [0.18, 0.24] }, { at: [0.14, 0.92], r: [0.1, 0.05] }], effects: [glint([0.05, 0.05, 0.95, 0.4], 10, 0.4), hair([0.22, 0.62], [0.16, 0.3], 90, 0.003), hair([0.78, 0.6], [0.14, 0.3], 90, 0.003)] },
  n36: { note: 'The lion’s mane stirs and breathes; a glint crosses the Star of David. Its face stays still.', keep: [{ at: [0.5, 0.33], r: [0.12, 0.15] }], effects: [breathe([0.5, 0.38], [0.4, 0.35], 0.007, 0.45), hair([0.5, 0.4], [0.4, 0.35], -90, 0.004), glint([0.4, 0.62, 0.6, 0.78], 7, 0.45)] },
  n37: { note: 'The tentacles curl round the ship; the blue wave rolls; the ship rocks.', effects: [{ kind: 'flow', at: ALL, r: WIDE, amp: 0.006, scale: 2.5, speed: 0.25, angle: 45, cross: 1, seed: 14 }, water([0.62, 0.88], [0.3, 0.14], 180, 0.006), breathe([0.62, 0.5], [0.15, 0.35], 0.006, 0.6, 0.006)] },
  // The artist's works for Chapter V (2026-12-10): the hearts beat slowly, the light around them moves; faces stay still.
  n38: { note: 'The flame above the cross burns upward; smoke drifts from the skull; a light runs down the sword; a glint crosses the lettering. The hooded figure stays still.', keep: [{ at: [0.5, 0.3], r: [0.07, 0.06] }], effects: [...flame([0.5, 0.12], [0.12, 0.09]), { kind: 'flow', at: [0.7, 0.44], r: [0.16, 0.14], amp: 0.006, scale: 4, speed: 0.35, angle: -60, cross: 0.6, seed: 5 }, { kind: 'flow', at: [0.28, 0.5], r: [0.12, 0.1], amp: 0.005, scale: 4, speed: 0.3, angle: -120, cross: 0.6, seed: 6 }, glow([0.5, 0.48], [0.05, 0.12], GOLD, 0.22, 90), glint([0.15, 0.85, 0.85, 0.93], 10, 0.5)] },
  n39: { note: 'The night sky swirls slowly around the moon; the moon glows; a glint crosses the lettering. The cacti stand still.', effects: [{ kind: 'flow', at: [0.55, 0.25], r: [0.5, 0.26], amp: 0.005, scale: 2.4, speed: 0.12, angle: 0, cross: 0.8, seed: 4 }, glow([0.62, 0.13], [0.09, 0.07], [40, 70], 0.2, 0, 0.15), glint([0.03, 0.84, 0.42, 0.94], 11, 0.45)] },
  n40: { note: 'Clouds pass slowly in the green night; the moon glows; the brush stirs in the night air. The butte stands still.', effects: [{ kind: 'flow', at: [0.5, 0.2], r: [0.5, 0.22], amp: 0.005, scale: 2.4, speed: 0.12, angle: 0, cross: 0.8, seed: 3 }, glow([0.29, 0.24], [0.08, 0.08], [40, 70], 0.2, 0, 0.15), sway([0.5, 0.84], [0.5, 0.14], 2, 0.0025)] },
  n41: { note: 'Clouds drift over the spires; heat shimmers over the road; the brush stirs. The rock stands still.', effects: [{ kind: 'flow', at: [0.6, 0.1], r: [0.45, 0.12], amp: 0.005, scale: 2.6, speed: 0.15, angle: 0, cross: 0.8, seed: 2 }, shimmer([0.5, 0.86], [0.32, 0.14], 0.0022), sway([0.18, 0.72], [0.2, 0.12], 3, 0.0025), sway([0.86, 0.68], [0.14, 0.16], 4, 0.0025)] },
  n42: { note: 'The light at his chest beats slowly and burns; the red lines carry it outward; the light above him rises. His face stays still.', keep: [{ at: [0.44, 0.22], r: [0.12, 0.1] }], effects: [heart([0.46, 0.47], [0.16, 0.11]), glow([0.46, 0.47], [0.2, 0.14], WARM, 0.3, 0, 0.4), { kind: 'pulse', at: [0.5, 0.55], r: [0.5, 0.45], hue: RED, sat: 0.3, amp: 0.25, scale: 14, speed: 1.2, angle: 90 }, { kind: 'flow', at: [0.5, 0.12], r: [0.2, 0.14], amp: 0.005, scale: 3, speed: 0.3, angle: -90, cross: 0.6, seed: 8 }] },
  n43: { note: 'The red light at the heart beats and spreads through its cracks; the white rays stream outward. The figure stands still.', effects: [heart([0.5, 0.34], [0.12, 0.12]), glow([0.5, 0.34], [0.14, 0.14], RED, 0.3, 90, 0.4), { kind: 'flow', at: [0.5, 0.4], r: [0.5, 0.45], amp: 0.004, scale: 5, speed: 0.4, angle: -90, cross: 0.8, seed: 12 }] },
  n44: { note: 'The red light at his chest beats slowly; the dark air around him drifts. His face stays still.', keep: [{ at: [0.35, 0.17], r: [0.09, 0.09] }], effects: [heart([0.43, 0.3], [0.08, 0.07]), glow([0.43, 0.3], [0.1, 0.08], RED, 0.28, 0, 0.4), { kind: 'flow', at: [0.5, 0.15], r: [0.5, 0.15], amp: 0.003, scale: 3, speed: 0.15, angle: 0, cross: 0.8, seed: 9 }] },
  n45: { note: 'The red heart in his chest beats slowly and glows through the cracks. His face stays still.', keep: [{ at: [0.4, 0.21], r: [0.1, 0.09] }], effects: [heart([0.52, 0.39], [0.07, 0.07]), glow([0.52, 0.42], [0.16, 0.18], RED, 0.28, 90, 0.4)] },
  n46: { note: 'Light runs from his heart down the red veins; the smoke beside him drifts. His face stays still.', keep: [{ at: [0.52, 0.1], r: [0.1, 0.09] }], effects: [heart([0.58, 0.26], [0.1, 0.1]), { kind: 'pulse', at: [0.56, 0.55], r: [0.4, 0.5], hue: RED, sat: 0.35, amp: 0.35, scale: 12, speed: 1.4, angle: 90 }, { kind: 'flow', at: [0.18, 0.45], r: [0.18, 0.5], amp: 0.006, scale: 3, speed: 0.3, angle: -90, cross: 0.7, seed: 10 }] },
  n47: { note: 'The pale wings of light rise and stir behind him; the light at his heart beats slowly. His face stays still.', keep: [{ at: [0.3, 0.28], r: [0.08, 0.08] }], effects: [{ kind: 'flow', at: [0.55, 0.2], r: [0.35, 0.2], amp: 0.006, scale: 3, speed: 0.3, angle: -90, cross: 0.6, seed: 13 }, heart([0.5, 0.43], [0.07, 0.06]), glow([0.5, 0.43], [0.08, 0.07], RED, 0.28, 0, 0.4)] },
  n48: { note: 'The wings of light behind him stir upward; the red star at his heart beats and its lines carry the light down.', effects: [{ kind: 'flow', at: [0.5, 0.25], r: [0.45, 0.25], amp: 0.006, scale: 3, speed: 0.25, angle: -90, cross: 0.6, seed: 14 }, heart([0.5, 0.45], [0.09, 0.09]), { kind: 'pulse', at: [0.5, 0.55], r: [0.2, 0.3], hue: RED, sat: 0.35, amp: 0.3, scale: 12, speed: 1.2, angle: 90 }] },
}
