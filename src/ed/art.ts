/**
 * The edition's treated works (docs/qa/ed-treat.py → public/ed/, measured in art.json): every edge is one of his
 * watercolour washes, and each has an arrival map (which of its pixels arrive first: his darker pigment, from its
 * heart outward) for the bloom (bloom.ts).
 */
import ART from './art.json'
import type { ChapterId } from '../content/story'

const BASE = import.meta.env.BASE_URL + 'ed/'

type Meta = {
  heartUnits: number
  hearts: Partial<Record<ChapterId, { kind: string; face: [number, number] | null }>>
  title: Record<'d' | 'p', { box: [number, number, number, number]; img: [number, number] }>
  panels: Record<string, Record<'d' | 'p', [number, number]>>
  panelBox: Record<'d' | 'p', [number, number, number, number]>
  seal: { img: [number, number] }
  night: Record<'d' | 'p', [number, number]>
}
export const META = ART as unknown as Meta

export interface Treated {
  src: string
  /** The arrival map: grey, dark first. */
  arr: string
}

/** A story's work at the wheel's heart, at 768 or 1280 pixels square. */
export const heart = (id: ChapterId, big: boolean): Treated => ({ src: `${BASE}heart-${id}-${big ? 1280 : 768}.webp`, arr: `${BASE}heart-${id}-arr.webp` })
/** The face in a colour work at the heart (wheel units), where the geometry over it gives way; null for his drawings. */
export const faceOf = (id: ChapterId) => META.hearts[id]?.face ?? null
export const heartKind = (id: ChapterId) => META.hearts[id]?.kind ?? 'colour'

export const title = (L: 'd' | 'p'): Treated & { box: [number, number, number, number] } => ({
  src: `${BASE}title-believe-${L}.webp`,
  arr: `${BASE}title-believe-${L}-arr.webp`,
  box: META.title[L].box,
})

export const panel = (work: string, L: 'd' | 'p'): Treated => ({ src: `${BASE}panel-${work}-${L}.webp`, arr: `${BASE}panel-${work}-${L}-arr.webp` })
export const PANEL_BOX = META.panelBox

/** His wax seal (n51) pressed into the paper in gold, for the engraved seal's heart at 1 John 4:19. */
export const SEAL_GOLD: Treated = { src: `${BASE}seal-n51.webp`, arr: `${BASE}seal-n51-arr.webp` }

/** The night rising at the end of a story into the next: his dark ink, its edge the approved boards' own rise (board
 * pixels in META.night: a band across the foot of the page; docs/qa/ed-treat.py `night`). */
export const night = (L: 'd' | 'p'): Treated => ({ src: `${BASE}night-${L}.webp`, arr: `${BASE}night-${L}-arr.webp` })
