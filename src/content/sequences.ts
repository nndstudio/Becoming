/**
 * The motion gallery (the artist's direction, 2026-12-10: "not just image
 * floating but a real animated sequence for each artwork").
 *
 * Every work in "Still becoming" plays its own sequence: a loop of acts,
 * drawn in real time from the work's own pixels by gl/shaders/life.frag.glsl
 * (uSeq), on top of the life in its recipe (content/life.ts). Each act starts
 * and ends on the exact work, so the work is always whole between acts and
 * nothing is ever cut.
 *
 *   paint    the work is painted into being: an underpainting of its own
 *            colours, then the detail arriving in strokes along the direction
 *            of its paint (it also opens every bay: the works are painted in
 *            as you arrive)
 *   ignite   light is born at its heart and streams out through its own
 *            highlights, a ring of its own colour widening across it
 *   tide     its pigment is carried off on a current, curls round its
 *            heart, and flows back into place
 *   depth    it opens in depth: the subject comes forward from its ground,
 *            the camera drifting round it (2.5D, from the work's own layout)
 *   echo     a memory of the work swells out of its heart and fades
 *   mosaic   it breaks into tiles of itself that turn and drift apart,
 *            then lock back together
 *   ripple   rings travel out from its heart, as through water
 *   wind     a gust streams through it along its own direction
 *   vortex   it turns round its heart, strongest at the centre
 *   slats    it parts into strips that slide past each other
 *   rise     heat lifts it like flame, most at the top
 *   heartbeat it swells from its heart, twice, and again
 *   glitter  its highlights catch the light, point by point
 *
 * Every work has its own SIGNATURE: a move chosen from what is in it (flame
 * rises, the sea ripples, the lion's heart beats, gold glitters), which comes
 * back between its other acts, so each work is known by its own motion.
 *
 * The parts a recipe keeps still (faces, eyes, sacred symbols) are never
 * displaced: they are painted first, and every other act moves round them.
 * Reduced motion and ?life=off show the still, exact work.
 */
import type { ArtworkId } from './story'
import { LIFE, type Effect } from './life'

export type Act = 'paint' | 'ignite' | 'tide' | 'depth' | 'echo' | 'mosaic' | 'ripple' | 'wind' | 'vortex' | 'slats' | 'rise' | 'heartbeat' | 'glitter'
/** In shader order: uSeq.x = index + 1. */
export const ACTS: Act[] = ['paint', 'ignite', 'tide', 'depth', 'echo', 'mosaic', 'ripple', 'wind', 'vortex', 'slats', 'rise', 'heartbeat', 'glitter']

export interface Sequence {
  /** The acts, in order (the loop begins again after the last). */
  acts: Act[]
  /** The work's heart, in its own space (x right, y down, 0..1). */
  focus: readonly [number, number]
  /** The direction of its paint, degrees (0 right, 90 down). */
  angle: number
  /** Seconds per act, and the rest between acts. */
  act: number
  rest: number
  /** What the sequence is, in words (for the manifest and the artist's review). */
  note: string
}

type XY = readonly [number, number]

/**
 * Each work's own motion: [signature, accent], from what is in it (its note in
 * content/life.ts). No two works share the pair.
 */
const OWN: Partial<Record<ArtworkId, readonly [Act, Act]>> = {
  n01: ['rise', 'glitter'], // the flame above the skull
  n02: ['ignite', 'glitter'], // the sunburst, the gold frame
  n03: ['heartbeat', 'wind'], // the lion roars, its mane
  n04: ['tide', 'ripple'], // the watercolour, the water below
  n05: ['echo', 'vortex'], // the flowers of the frame open
  n06: ['wind', 'slats'], // the lilies sway through the collage
  n07: ['ignite', 'depth'], // the halo's gold in the dark
  n08: ['wind', 'ignite'], // the dove's wings, the red light
  n09: ['rise', 'vortex'], // the red flame
  n10: ['ripple', 'tide'], // the ship on the sea
  n11: ['ripple', 'depth'], // the whale, the drawn water
  n12: ['glitter', 'heartbeat'], // the golden mane
  n13: ['wind', 'echo'], // her hair, the roses
  n14: ['echo', 'ignite'], // the blue glow round her head
  n15: ['tide', 'mosaic'], // her blue hair, the red flowers
  n16: ['heartbeat', 'slats'], // the demon mask glows
  n17: ['vortex', 'echo'], // the rose opens
  n18: ['vortex', 'glitter'], // the flowers round the eye
  n19: ['mosaic', 'wind'], // the purple mane
  n20: ['slats', 'glitter'], // the wings over the 25th
  n21: ['ignite', 'rise'], // the light round the risen Christ
  n22: ['glitter', 'rise'], // sparks of gold round the cross
  n23: ['slats', 'mosaic'], // six women in their panels
  n24: ['mosaic', 'ignite'], // the panels of the narrow gate
  n25: ['heartbeat', 'echo'], // the heart among the flowers
  n26: ['ripple', 'wind'], // the great wave
  n27: ['wind', 'depth'], // the lines of her hair
  n28: ['heartbeat', 'ignite'], // the heart in the open hands
  n29: ['vortex', 'slats'], // the red pattern
  n30: ['glitter', 'depth'], // her gold jewellery
  n31: ['glitter', 'tide'], // her jewels, her dark hair
  n32: ['vortex', 'tide'], // the swirling patterns
  n33: ['heartbeat', 'rise'], // the wolf snarls
  n34: ['echo', 'wind'], // the dove's wings, the crown
  n35: ['rise', 'depth'], // the red sun burns
  n36: ['depth', 'heartbeat'], // the sepia lion
  n49: ['wind', 'depth'], // Lion of Juda: the mane on the wind
  n50: ['ignite', 'depth'], // the crown of thorns in gold
  n51: ['glitter', 'depth'], // the seal
  n52: ['wind', 'tide'], // the airship
  n53: ['heartbeat', 'wind'], // Breath in Life: the lungs breathe
  n54: ['wind', 'echo'], // the geisha and the swallows
  n55: ['mosaic', 'depth'], // the Polynesian poster
  n56: ['tide', 'paint'], // the storm and the ship
  n57: ['ripple', 'vortex'], // Volume #3, marbled
  n58: ['slats', 'wind'], // the fox masks
  n59: ['tide', 'wind'], // the whale in her hair
  n60: ['glitter', 'depth'], // the crown of thorns in graphite
  n37: ['vortex', 'ripple'], // the tentacles, the wave
  color: ['wind', 'tide'],
  ink: ['tide', 'echo'],
  ornament: ['mosaic', 'glitter'],
  nirvana: ['ignite', 'vortex'],
  lion: ['heartbeat', 'depth'],
}

/** Signature sequences, written for the story works. */
const SIGNATURE: Partial<Record<ArtworkId, Partial<Sequence>>> = {
  color: { acts: ['paint', 'tide', 'ignite', 'depth'], focus: [0.4, 0.55], angle: -35, note: 'Her hair is painted on in sweeping strokes; the wind carries its yellow away and back; light breaks out from her face; she comes forward from the colour.' },
  ink: { acts: ['tide', 'paint', 'echo', 'depth'], focus: [0.405, 0.48], angle: 5, note: 'Her hair dissolves into ink and drifts back; she is drawn again from the wash; an echo of her rises and fades; she comes forward from the paper.' },
  ornament: { acts: ['mosaic', 'ignite', 'paint', 'echo'], note: 'The ornament breaks into its own tiles and locks back; gold light streams out of it; it is painted in again; an echo of it swells and fades.' },
  nirvana: { acts: ['ignite', 'tide', 'echo', 'paint'], note: 'Light streams out of it; its colour is carried off and returns; an echo swells; it is painted in again.' },
  lion: { acts: ['depth', 'ignite', 'mosaic', 'paint'], note: 'The lion comes forward from its ground; light streams through its mane; it breaks into tiles and locks back; it is painted in again.' },
}

const has = (es: Effect[], ...k: Effect['kind'][]) => es.some((e) => k.includes(e.kind))

/** A small deterministic random from a string. */
function seeded(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

const WORDS: Record<Act, string> = {
  paint: 'it is painted into being from its own colours',
  ripple: 'rings travel out from its heart, as through water',
  wind: 'a gust streams through it',
  vortex: 'it turns round its heart',
  slats: 'it parts into strips that slide past each other',
  rise: 'heat lifts it like flame',
  heartbeat: 'it swells from its heart like a heartbeat',
  glitter: 'its highlights glitter',
  ignite: 'light streams out from its heart through its highlights',
  tide: 'its pigment is carried off on a current and flows back',
  depth: 'it opens in depth, the subject coming forward',
  echo: 'an echo of it swells from its heart and fades',
  mosaic: 'it breaks into tiles of itself and locks back together',
}

/**
 * A work's sequence: its signature if it has one, otherwise composed from its
 * own recipe (what moves in it decides which acts suit it), in its own order.
 */
export function sequenceOf(art: ArtworkId): Sequence {
  const life = LIFE[art]
  const es = life?.effects ?? []
  const r = seeded(art)
  const centre = (e: Effect | undefined): XY | undefined => (e && 'at' in e ? e.at : undefined)
  const focus: XY = life?.keep?.[0]?.at ?? centre(es.find((e) => e.kind === 'breathe' || e.kind === 'pulse')) ?? [0.5, 0.45]
  const flow = es.find((e) => e.kind === 'flow') as { angle: number } | undefined
  const angle = flow?.angle ?? (r() < 0.5 ? -60 : -120)

  // What suits it: light where it glows or gleams, a current where it flows,
  // depth where it has a subject held still, tiles where it is ornament.
  const suit: Act[] = []
  if (has(es, 'pulse', 'rays', 'glint')) suit.push('ignite')
  if (has(es, 'flow', 'haze')) suit.push('tide')
  if (life?.keep?.length) suit.push('depth')
  if (es.filter((e) => e.kind === 'breathe').length >= 2 || has(es, 'glint')) suit.push('mosaic')
  if (has(es, 'breathe')) suit.push('echo')
  for (const a of ACTS) if (suit.length < 3 && !suit.includes(a) && a !== 'paint') suit.push(a)
  // Its own order: three of what suits it, shuffled, and the painting.
  const pick = suit.sort(() => r() - 0.5).slice(0, 3)
  pick.splice(Math.floor(r() * 4), 0, 'paint')

  const sig = SIGNATURE[art]
  // Its own motion leads and keeps returning: signature, accent, signature, another.
  const own = OWN[art]
  const other = pick.find((x) => !own?.includes(x) && x !== 'paint') ?? 'paint'
  const acts = own ? [own[0], own[1], own[0], other, own[0], 'paint' as Act] : (sig?.acts ?? pick)
  return {
    acts,
    focus: sig?.focus ?? focus,
    angle: sig?.angle ?? angle,
    act: sig?.act ?? 5.5 + r() * 2,
    rest: sig?.rest ?? 1.2 + r() * 1.3,
    note: own ? `Its own motion: ${WORDS[own[0]]}, returning between the others (${acts.join(', ')}).` : (sig?.note ?? acts.map((a) => WORDS[a]).join('; ').replace(/^./, (c) => c.toUpperCase()) + '.'),
  }
}

/** Seconds the painting-in takes as a work arrives. */
export const PAINT_IN = 4.5

/**
 * Where a work's sequence is, `local` seconds after it arrived: the act
 * (uSeq.x, 0 = between acts) and its progress (uSeq.y), and the seed.
 */
export function seqAt(seq: Sequence, local: number, seed: number): [number, number, number] {
  if (local < PAINT_IN) return [1 + ACTS.indexOf('paint'), 0.46 + 0.54 * Math.max(0, local / PAINT_IN), seed]
  const span = seq.act + seq.rest
  const tt = local - PAINT_IN
  const n = Math.floor(tt / span)
  const within = tt - n * span
  const act = seq.acts[n % seq.acts.length]
  const y = within < seq.rest ? 0 : (within - seq.rest) / seq.act
  return [y > 0 ? 1 + ACTS.indexOf(act) : 0, y, (seed + n * 0.37) % 1]
}

/** One line on what a work does, for the viewer's caption. */
export function motionLine(art: ArtworkId): string {
  const own = OWN[art]
  const w = own ? WORDS[own[0]] : WORDS[sequenceOf(art).acts[0]]
  return w.replace(/^it /, 'It ').replace(/^its /, 'Its ').replace(/^an /, 'An ').replace(/^a /, 'A ').replace(/^light /, 'Light ').replace(/^rings /, 'Rings ').replace(/^heat /, 'Heat ') + '.'
}
