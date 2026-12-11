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

export type DesignKind = 'title' | 'card' | 'passage' | 'brands' | 'case' | 'disciplines' | 'system' | 'directory' | 'gateway'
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
}

export const DESIGN_STEPS: DesignStep[] = [
  { scene: 0, kind: 'title', passage: -1, paragraphs: [], ref: '', at: 0 },
  ...CHAPTER_III.scenes.flatMap((s, scene) => {
    const ex = s.exhibits ?? []
    const n = 1 + s.passages.length + ex.length
    const at = (k: number) => k / Math.max(1, n - 1)
    const steps: DesignStep[] = [
      { scene, kind: 'card', passage: -1, paragraphs: [], ref: '', at: 0 },
      ...s.passages.map((paragraphs, passage) => ({ scene, kind: 'passage' as const, passage, paragraphs, ref: '', at: at(passage + 1) })),
      ...ex.map((e, k) => {
        const [kind, ref = ''] = e.split(':') as [string, string?]
        return { scene, kind: kind as DesignKind, passage: k, paragraphs: [], ref, at: at(1 + s.passages.length + k) }
      }),
    ]
    return steps
  }),
]

/** The first beat of each scene (its card). */
export const DESIGN_SCENE_STARTS = CHAPTER_III.scenes.map((_, scene) => DESIGN_STEPS.findIndex((s) => s.scene === scene && s.kind === 'card'))
/** The beat of a scene's exhibit k. */
export const exhibitBeat = (scene: number, k: number) => DESIGN_SCENE_STARTS[scene] + 1 + CHAPTER_III.scenes[scene].passages.length + k

const words = (t: string) => t.split(/\s+/).length

/**
 * How long a beat holds while the chapter reads itself, in seconds; null:
 * it waits for the visitor (the design system, the directory, the gateway:
 * things to touch, not to watch).
 */
export function designTime(step: DesignStep): number | null {
  switch (step.kind) {
    case 'title':
      return 12
    case 'card':
      return 7
    case 'brands':
      return 4 + (CHAPTER_III.brandMoments[step.ref]?.length ?? 4) * 1.6
    case 'case':
      return 11
    case 'disciplines':
      return 16
    case 'system':
    case 'directory':
    case 'gateway':
      return null
  }
  const n = step.paragraphs.reduce((k, i) => k + words(CHAPTER_III.paragraphs[i]), 0)
  if (n <= 8) return 6
  return Math.max(6, 3.5 + n / 2.7)
}

// Every line appears exactly once, in order.
if (import.meta.env.DEV) {
  const all = CHAPTER_III.scenes.flatMap((s) => s.passages.flat())
  if (all.length !== CHAPTER_III.paragraphs.length || all.some((p, i) => p !== i)) console.error('Chapter III passages do not cover the text in order')
}

/** The convergence: pigment reconstructs one of his works from this passage of the scene on. */
export const CONVERGENCE_SCENE = 5
export const CONVERGENCE_FROM = 4
export const CONVERGENCE_ART: ArtworkId = 'nirvana'
export const DESIGN_ART: ArtworkId[] = [CONVERGENCE_ART]
export const designArtOf = (step: DesignStep): ArtworkId | null => (step.scene === CONVERGENCE_SCENE && step.kind === 'passage' && step.passage >= CONVERGENCE_FROM ? CONVERGENCE_ART : null)
