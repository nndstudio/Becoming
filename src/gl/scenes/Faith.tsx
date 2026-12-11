/**
 * IV — I believe (the artist's handoff, 2026-12-11). Each section opens in
 * the world of light (gl/sets/Faith.ts), then one of his faith works covers
 * the frame, alive, under his words (scenes/told.tsx). In the declaration,
 * Jesus is King gathers out of fragments.
 */
import { FAITH_ART, FAITH_STEPS, faithArtOf } from '../../content/faith'
import { faithWorld } from '../sets/Faith'
import { makeTold, type Focus } from './told'
import type { Treats } from './treat'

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
  n50: [0.5, 0.5, 1, 1.1], // treated (TREAT)
  n22: [0.5, 0.36, 1.05, 1.2], // the gold crucifix
  n51: [0.5, 0.5, 1, 1],
  n60: [0.5, 0.5, 1, 1.5],
  // Treated works (TREAT): only the shade under the words is read here.
  n07: [0.5, 0.5, 1, 1],
  n04: [0.5, 0.5, 1, 1.6],
  n21: [0.5, 0.5, 1, 1],
  n49: [0.5, 0.5, 1, 1.6],
  n34: [0.5, 0.5, 1, 1.6],
  inri: [0.43, 0.34, 1.4, 1.3], // closer, so his face stands clear of the words
}

/**
 * The artist (2026-12-11): "use those images as backgrounds and give them
 * treatments … I don't just want square images next to the stories". His
 * smaller works of Jesus and his works on paper fill the frame, each with a
 * treatment of light (scenes/treat.ts); x, y is the heart that stands away
 * from the words.
 */
const TREAT: Treats = {
  n07: { mode: 'night', x: 0.45, y: 0.34, size: 1.35, sizeTall: 1.25 }, // The Descent: the crown of thorns
  n21: { mode: 'night', x: 0.44, y: 0.3, size: 1.3, sizeTall: 1 }, // The Resurrection: the halo and the raised hand
  n04: { mode: 'wash', x: 0.38, y: 0.45, size: 1.25, sizeTall: 0.78 }, // the watercolour Jesus: his face
  n49: { mode: 'gold', x: 0.43, y: 0.42, size: 1.15, sizeTall: 0.62 }, // Lion of Juda: the head
  n50: { mode: 'night', x: 0.48, y: 0.42, size: 1.05, sizeTall: 0.56 }, // the crown of thorns in gold: his face clear of the words
  n51: { mode: 'night', x: 0.5, y: 0.4, size: 1.2, sizeTall: 0.95 }, // the seal: the star and its glowing letters
  n60: { mode: 'print', x: 0.5, y: 0.45, size: 1.12, sizeTall: 0.62 }, // the graphite crown of thorns: his face
  n34: { mode: 'gold', x: 0.55, y: 0.42, size: 1.15, sizeTall: 0.62 }, // the dove over his face
}

export const Faith = makeTold({
  key: 'faith',
  steps: FAITH_STEPS,
  artOf: faithArtOf,
  art: FAITH_ART,
  focus: FOCUS,
  treat: TREAT,
  world: faithWorld,
  shardsScene: 11,
  veil: '#070504',
})
