/**
 * V — The Breaking. The artist's dark works are the room (the artist,
 * 2026-12-10: "make sure the dark artwork is the background … come to life
 * like the other stories"): each covers the frame, alive by its own recipe
 * (content/life.ts; the hearts beat with the chapter's heartbeat,
 * audio/heart.ts) and drifting slowly, with its subject away from the words
 * and a shade under them. Where a scene has no work (the title, the
 * treatment) its environment designed in code (gl/sets/Breaking.ts) is the
 * room. Works come and go through an ink veil across the frame; in the last
 * scene it gathers out of fragments (scenes/told.tsx).
 */
import { artOf, BREAKING_ART, BREAKING_STEPS } from '../../content/breaking'
import { breakingWorld } from '../sets/Breaking'
import { makeTold, type Focus } from './told'

const FOCUS: Focus = {
  n41: [0.5, 0.5, 1, 1.15],
  n46: [0.56, 0.3, 1.18, 1],
  n44: [0.42, 0.3, 1.18, 1],
  n45: [0.48, 0.36, 1.18, 1],
  n42: [0.46, 0.38, 1.12, 1.1],
  n47: [0.46, 0.38, 1.12, 1.1],
  n48: [0.5, 0.42, 1.1, 1],
  king: [0.62, 0.46, 1, 1.7],
  n39: [0.55, 0.3, 1, 1],
  n40: [0.4, 0.42, 1, 1],
  n43: [0.5, 0.38, 1.1, 1],
  n38: [0.5, 0.42, 1, 1.2],
}

export const Breaking = makeTold({
  key: 'breaking',
  steps: BREAKING_STEPS,
  artOf,
  art: BREAKING_ART,
  focus: FOCUS,
  // The opening scene's bright work (the road under a summer sky) stands in
  // the dark of the storm (the artist, 2026-12-11: "dark / black … Using
  // light colors for that beginning section isn't good"): a dusk over the
  // whole frame, the work itself unaltered beneath it.
  dusk: { n41: 0.86 },
  world: breakingWorld,
  shardsScene: 7,
})
