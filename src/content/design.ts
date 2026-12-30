/**
 * Chapter III — The Creative Soul: Beyond the Interface (the artist's
 * handoff, 2026-12-11). His narrative is carried verbatim from
 * chapter-03.json, every line once and in order, told in seven scenes:
 * each opens on his signature typography, then his passages one director
 * beat each (no "Read more"), then the scene's exhibits (the brands as
 * monumental type, his case studies, the design system, the directory, the
 * gateway to NNdesign.co).
 *
 * Nothing here is an employer's or a government's design file: the
 * interface demonstrations are original and labelled as conceptual. Links
 * are the ones he gave; organization sites are current sites, not his
 * deliverables, and the disclosure says so.
 */
import chapterIII from './chapter-03.json'
import type { ArtworkId } from './story'

/** His own screens and works in the exhibition's world (gl/code/pictures.ts), by name. `mark` is his NN Design emblem. */
export type Pic = 'lexus' | 'mazda' | 'harley' | 'kiosk' | 'aps' | 'colour' | 'ink' | 'nirvana' | 'mark'

export interface DesignScene {
  id: string
  title: string
  signature: string[]
  /** Paragraph indices (into CHAPTER_III.paragraphs), one group per passage, in order. */
  passages: number[][]
  /** What the scene shows after its passages, in order. */
  exhibits?: string[]
}
export interface CaseStudy {
  id: string
  name: string
  title: string
  industry: string
  url: string
  about: string
  /** His own screens of this work, as he published them on NNdesign.co. */
  work?: { src: string; w: number; h: number; alt: string }[]
  workNote?: string
}
export interface Org {
  name: string
  url: string | null
  status: string
}

export const CHAPTER_III = chapterIII as {
  id: string
  roman: string
  title: string
  subtitle: string
  tagline: string
  opening: { crumb: string[]; words: string[]; stats: { value: string; label: string }[]; line: string; link: { label: string; caption: string; url: string } }
  author: string
  soundtrack: { artist: string; track: string; status: string; note: string }
  note: string
  paragraphs: string[]
  scenes: DesignScene[]
  disciplines: string[]
  caseStudies: CaseStudy[]
  directory: { id: string; label: string; orgs: Org[] }[]
  disclosure: string
  gateway: { statement: string; primary: { label: string; url: string }; secondary: { label: string; url: string } }
  brandMoments: Record<string, string[]>
}

export const NNDESIGN_URL = CHAPTER_III.gateway.primary.url
export const NNDESIGN_WORK = CHAPTER_III.gateway.secondary.url

/** An organization by name, from the directory (the brand moments link to it). */
const SHORT: Record<string, string> = { APS: 'Arizona Public Service', CDC: 'Centers for Disease Control and Prevention' }
export function orgOf(name: string): Org | undefined {
  const n = SHORT[name] ?? name
  for (const g of CHAPTER_III.directory) for (const o of g.orgs) if (o.name === n) return o
  return undefined
}
export const caseOf = (id: string) => CHAPTER_III.caseStudies.find((c) => c.id === id)

export type DesignKind = 'title' | 'card' | 'passage' | 'brands' | 'case' | 'disciplines' | 'system' | 'directory' | 'gateway' | 'pirates' | 'skills'
export interface DesignStep {
  scene: number
  kind: DesignKind
  /** For a passage: its index within the scene; for an exhibit: its index in the scene's exhibits. */
  passage: number
  paragraphs: number[]
  /** For brands: the group (brandMoments key); for a case: its id. */
  ref: string
  /** Where this beat sits within its scene, 0..1. */
  at: number
  /** What the world shows (gl/code/world.ts). */
  view: string
}

/**
 * The exhibition's own stops, before the scene's exhibit named (his words, 2026-12-24: "highlight my coding skills in
 * react.js, angular …", "my work on pirates of Caribbean"; the moving mockup approved the same day). The editorial
 * edition keeps the scenes' exhibits as they are in chapter-03.json.
 */
const OWN: Record<string, [before: string, stop: string]> = { culture: ['brands:fashion', 'pirates'], architecture: ['system', 'skills'] }
export const stopsOf = (s: DesignScene): string[] => (s.exhibits ?? []).flatMap((e) => (OWN[s.id]?.[0] === e ? [OWN[s.id][1], e] : [e]))

/**
 * What the world shows at each beat: thousands of characters of code that are, by turns, strings, his screens, his
 * works, his emblem and the brands' names; a circuit to drive; the Pirates site in depth; a tunnel of his kiosk's
 * rings. `pic:` one of his pictures, `flow:` several in turn, `names:` a group's brands, `name:` one name in code.
 */
const VIEWS: Record<string, { card: string; passages: string[]; stops: string[] }> = {
  'three-languages': { card: 'langs', passages: ['loose', 'langs', 'pic:mark', 'pic:aps', 'pic:kiosk', 'flow:kiosk,colour'], stops: [] },
  automotive: { card: 'drive', passages: ['drive', 'flow:lexus,mazda,harley', 'brands'], stops: ['names:automotive', 'pic:lexus', 'pic:kiosk'] },
  culture: { card: 'world', passages: ['world'], stops: ['rooms', 'names:fashion', 'names:culture', 'name:Cool Events'] },
  humanity: { card: 'human', passages: ['pic:aps', 'pic:ink', 'names:humanity', 'pic:ink'], stops: ['names:humanity', 'name:CDC', 'name:SAMHSA', 'pic:aps'] },
  architecture: { card: 'wall', passages: ['wall', 'flow:aps,kiosk,lexus,mazda', 'pic:mark', 'loose', 'wall', 'strings', 'strings', 'pic:colour'], stops: ['wall', 'craft', 'wall'] },
  convergence: { card: 'one', passages: ['flow:lexus,colour,aps,nirvana', 'flow:kiosk,nirvana', 'loose', 'wall', 'strings', 'flight', 'pic:nirvana', 'pic:nirvana'], stops: [] },
  beyond: { card: 'beyond', passages: ['pic:ink', 'pic:ink', 'pic:colour', 'name:BECOMING', 'flow:colour,nirvana,lexus,ink', 'pic:nirvana', 'loose', 'pic:colour', 'strings', 'flow:lexus,colour', 'pic:mark', 'flight'], stops: ['wall', 'mark'] },
}

export const DESIGN_STEPS: DesignStep[] = [
  { scene: 0, kind: 'title', passage: -1, paragraphs: [], ref: '', at: 0, view: 'title' },
  ...CHAPTER_III.scenes.flatMap((s, scene) => {
    const ex = stopsOf(s)
    const v = VIEWS[s.id]
    const n = 1 + s.passages.length + ex.length
    const at = (k: number) => k / Math.max(1, n - 1)
    const steps: DesignStep[] = [
      { scene, kind: 'card', passage: -1, paragraphs: [], ref: '', at: 0, view: v.card },
      ...s.passages.map((paragraphs, passage) => ({ scene, kind: 'passage' as const, passage, paragraphs, ref: '', at: at(passage + 1), view: v.passages[passage] })),
      ...ex.map((e, k) => {
        const [kind, ref = ''] = e.split(':') as [string, string?]
        return { scene, kind: kind as DesignKind, passage: k, paragraphs: [], ref, at: at(1 + s.passages.length + k), view: v.stops[k] }
      }),
    ]
    return steps
  }),
]

/** The first beat of each scene (its card). */
export const DESIGN_SCENE_STARTS = CHAPTER_III.scenes.map((_, scene) => DESIGN_STEPS.findIndex((s) => s.scene === scene && s.kind === 'card'))
/** The beat of a scene's exhibit ('case:lexus'). */
export const exhibitBeat = (scene: number, e: string) => DESIGN_SCENE_STARTS[scene] + 1 + CHAPTER_III.scenes[scene].passages.length + stopsOf(CHAPTER_III.scenes[scene]).indexOf(e)

/** A card holds as long as its scene needs to be seen (s). */
const CARD_TIME: Record<string, number> = { langs: 12, drive: 9, world: 8, human: 9, one: 10, beyond: 9 }

const words = (t: string) => t.split(/\s+/).length

/**
 * How long a beat holds with no voice, in seconds (read aloud, the voice leads: content/spoken.ts). Nothing waits for
 * the visitor (the artist, 2026-12-30: "every title, paragraph and section should play through automatically"); what is
 * here to touch stays while it is touched (director/journey.ts).
 */
export function designTime(step: DesignStep): number {
  switch (step.kind) {
    case 'title':
      return 12
    case 'card':
      return CARD_TIME[step.view] ?? 8
    case 'pirates':
      return 11.5
    case 'skills':
      return 16
    case 'brands':
      return 2 + (CHAPTER_III.brandMoments[step.ref]?.length ?? 4) * 1.7
    case 'case':
      return 9
    case 'disciplines':
      return 10
    case 'system':
    case 'directory':
      return 12
    case 'gateway':
      return 9
  }
  // "Each brand had its own personality." is read over three of his designs, full screen
  if (step.view === 'brands') return 13
  const n = step.paragraphs.reduce((k, i) => k + words(CHAPTER_III.paragraphs[i]), 0)
  if (n <= 8) return 6
  return Math.max(6, 3.5 + n / 2.7)
}

// Every line appears exactly once, in order.
if (import.meta.env.DEV) {
  const all = CHAPTER_III.scenes.flatMap((s) => s.passages.flat())
  if (all.length !== CHAPTER_III.paragraphs.length || all.some((p, i) => p !== i)) console.error('Chapter III passages do not cover the text in order')
}

/** His work that the convergence arrives at. */
export const DESIGN_ART: ArtworkId[] = ['nirvana']
