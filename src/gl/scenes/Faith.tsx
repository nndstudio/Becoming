/**
 * IV — I believe (the artist's handoff, 2026-12-11). Each section opens in
 * the world of light (gl/sets/Faith.ts), then one of his faith works covers
 * the frame, alive, under his words (scenes/told.tsx). In the declaration,
 * Jesus is King gathers out of fragments.
 */
import { FAITH_ART, FAITH_STEPS, faithArtOf } from '../../content/faith'
import { faithWorld } from '../sets/Faith'
import { makeTold, type Focus } from './told'

/** Where each work's heart is, how close the view comes, how deep the shade under the words. */
const FOCUS: Focus = {
  n32: [0.5, 0.4, 1.05, 1.5],
  n29: [0.5, 0.36, 1.05, 1.5],
  n43: [0.5, 0.4, 1.1, 1.1],
  n47: [0.46, 0.38, 1.12, 1.1],
  n48: [0.5, 0.42, 1.1, 1],
  n28: [0.5, 0.45, 1.05, 1.3],
  n27: [0.4, 0.45, 1.05, 1.4],
  n35: [0.55, 0.42, 1, 1.3],
  n38: [0.5, 0.4, 1.05, 1.4],
  n36: [0.5, 0.42, 1.05, 1.5],
  king: [0.62, 0.46, 1, 1.7],
  // His smaller web copies of Jesus hang whole in the light (zoom 0), never magnified.
  n07: [0.5, 0.5, 0, 0],
  n04: [0.5, 0.5, 0, 0],
  n21: [0.5, 0.5, 0, 0],
  // His works on paper hang whole in the light, the lion's face and the dove clear of the words.
  n49: [0.5, 0.5, 0, 0],
  n34: [0.5, 0.5, 0, 0],
  inri: [0.43, 0.34, 1.4, 1.3], // closer, so his face stands clear of the words
}

export const Faith = makeTold({
  key: 'faith',
  steps: FAITH_STEPS,
  artOf: faithArtOf,
  art: FAITH_ART,
  focus: FOCUS,
  world: faithWorld,
  shardsScene: 11,
  veil: '#070504',
})
