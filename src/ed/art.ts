/**
 * The edition's treated works (docs/qa/ed-treat.py → public/ed/, measured in art.json): every edge is one of his
 * watercolour washes, and each has an arrival map (which of its pixels arrive first: his darker pigment, from its
 * heart outward) for the bloom (bloom.ts).
 */
import ART from './art.json'
import type { ChapterId } from '../content/story'

// Absolute: these pictures are also named in CSS variables (`--mask: url(…)`), and a relative url() there is found from
// the stylesheet that uses the variable (assets/ in a build with a relative base, such as the working preview)
const BASE = typeof document === 'undefined'
  ? import.meta.env.BASE_URL + 'ed/'
  : new URL(import.meta.env.BASE_URL + 'ed/', document.baseURI).href

type Meta = {
  heartUnits: number
  hearts: Partial<Record<ChapterId, { kind: string; face: [number, number] | null }>>
  title: Record<'d' | 'p', { box: [number, number, number, number]; img: [number, number] }>
  panels: Record<string, Record<'d' | 'p', [number, number]>>
  panelBox: Record<'d' | 'p', [number, number, number, number]>
  seal: { img: [number, number] }
  night: Record<'d' | 'p', [number, number]>
  spreads: Partial<Record<ChapterId, { img: [number, number]; foot?: number }>>
  rises: Record<RiseKey, { tone: string; foot: string }>
  prints: Record<'d' | 'p', [number, number]>
  grounds: { night: [number, number]; foot: string }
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

/** A story's title spread: its work treated by kind (docs/qa/ed-treat.py `spreads`), at its own size in pixels. */
export const spread = (id: ChapterId): Treated & { img: [number, number] } => ({
  src: `${BASE}spread-${id}.webp`,
  arr: `${BASE}spread-${id}-arr.webp`,
  img: META.spreads[id]?.img ?? [1, 1],
})
/** The work a story opens on (I believe's title, the other stories' spreads), to ask for as the story is chosen. */
export const opening = (id: ChapterId, phone: boolean): Treated | null =>
  id === 'believe' ? title(phone ? 'p' : 'd') : META.spreads[id] ? spread(id) : null
/** Below the first screen the paper takes Bell Rock's foot along his wash 1 (alpha only, for a CSS mask): the mask is
 * LIFE_FOOT_H times the picture's height, whole down to its foot; ed.css slides it up once the reader leaves the first
 * screen. */
export const LIFE_FOOT = `${BASE}spread-life-foot.webp`
export const LIFE_FOOT_H = META.spreads.life?.foot ?? 1
/** Film grain for the Sedona films' old print (docs/qa/ed-treat.py `grain`). */
export const GRAIN = `${BASE}film-grain.webp`
/** The Life's film printed into the paper by its spread's own edge (alpha only, for a CSS mask). */
export const LIFE_MASK = `${BASE}spread-life-mask.webp`
/** A spread's live mask (ed-treat.py): the work's own sharp part, where its generated motion plays over the still. */
export const liveMask = (id: string) => `${BASE}spread-${id}-live.webp`

/** What rises at the end of a story into the next (the boards' D1 and D2): the night, the next story's colour, or the
 * paper (dawn) out of a night or black story. `foot` is the solid colour the page carries on in, under its edge. */
export type RiseKey = 'night' | 'magenta' | 'pink' | 'sienna' | 'grey' | 'red' | 'amber' | 'sand' | 'dawn'
export const rise = (key: RiseKey, L: 'd' | 'p'): Treated & { foot: string } =>
  key === 'night'
    ? { ...night(L), foot: META.rises.night.foot }
    : { src: `${BASE}rise-${key === 'dawn' ? 'paper-4' : key}-${L}.webp`, arr: `${BASE}night-${L}-arr.webp`, foot: META.rises[key].foot }

/** How far down a rise's picture (drawn from its top) its wash has closed into solid ground: below it nine pixels in ten
 * of every row are the foot's colour (measured on ed-treat.py's rises; the same for every colour and the night). */
export const RISE_SOLID = { d: 0.62, p: 0.34 }

/** Masks for what is printed into the paper as it is read: Chapter VI's films and photographs beside his words
 * (computers, phones) and the gallery's works on black. */
export const PRINT = { d: `${BASE}print-d.webp`, p: `${BASE}print-p.webp`, g: `${BASE}print-g.webp` }

/** The ground of a night story (the boards' B3): his darkest ink with the tooth of his paper. */
export const GROUND_NIGHT = `${BASE}ground-night.webp`
/** The edition's ground: his antique paper (docs/qa/ed-paper.py), a tall sheet and the same one turned for wide screens.
 * ed.css lays it (`--sheet`); here it is asked for ahead, and spreads over the screen out of a night or black story. */
export const groundPaper = () => `${BASE}paper-4-${innerWidth >= innerHeight ? 'w' : 'p'}.webp`
/** The spread between stories: his clip blooming from its drop at the centre of twice the screen (spread.ts). */
export const COVER_ARR = { d: `${BASE}cover-d-arr.webp`, p: `${BASE}cover-p-arr.webp` }
