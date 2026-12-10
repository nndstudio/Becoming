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
 *
 * The parts a recipe keeps still (faces, eyes, sacred symbols) are never
 * displaced: they are painted first, and every other act moves round them.
 * Reduced motion and ?life=off show the still, exact work.
 */
import type { ArtworkId } from './story'
import { LIFE, type Effect } from './life'

export type Act = 'paint' | 'ignite' | 'tide' | 'depth' | 'echo' | 'mosaic'
export const ACTS: Act[] = ['paint', 'ignite', 'tide', 'depth', 'echo', 'mosaic']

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
  const acts = sig?.acts ?? pick
  return {
    acts,
    focus: sig?.focus ?? focus,
    angle: sig?.angle ?? angle,
    act: sig?.act ?? 6 + r() * 2.5,
    rest: sig?.rest ?? 2.5 + r() * 2,
    note: sig?.note ?? acts.map((a) => WORDS[a]).join('; ').replace(/^./, (c) => c.toUpperCase()) + '.',
  }
}
