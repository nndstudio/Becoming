/**
 * Chapter V — The Breaking (the artist's handoff, 2026-12-10). The text is
 * his, carried verbatim from chapter-05.json, with every line in order. It
 * is told in eight scenes, each opened by his signature typography and then
 * his narrative in passages, one director beat each (no "Read more").
 *
 * The scenes are designed in code (gl/sets/Breaking.ts): symbolic, never a
 * depiction of a real treatment room, a real body or real footage. Nothing
 * here may add medical detail, dates or events he did not write.
 */
import chapterV from './chapter-05.json'
import type { ArtworkId } from './story'

export interface BreakingSection {
  id: string
  roman: string
  /** His heading for the section. */
  title: string
  /** The scene's name in the treatment. */
  scene: string
  paragraphs: string[]
  /** Paragraph indices, one group per passage, in order. */
  passages: number[][]
  /** His signature typography for the scene, one line per entry. */
  signature: string[]
  /** A line set under the signature (the quiet presence). */
  after?: string
}

export const CHAPTER_V = chapterV as {
  id: string
  roman: string
  title: string
  subtitle: string
  author: string
  soundtrack: { artist: string; track: string; next: string; status: string }
  atmosphere: string
  note: string
  scripture: { translation: string; verses: { ref: string; text: string }[] }
  sections: BreakingSection[]
}

export interface BreakingStep {
  /** Which of the eight scenes is on screen. */
  scene: number
  kind: 'title' | 'card' | 'passage' | 'scripture'
  /** For a passage: its index within the section. */
  passage: number
  paragraphs: number[]
  /** Where this beat sits within its scene, 0..1 (the scene's own progression). */
  at: number
}

/** The scene the scripture follows (the quiet presence). */
export const SCRIPTURE_AFTER = 5

export const BREAKING_STEPS: BreakingStep[] = [
  { scene: 0, kind: 'title', passage: -1, paragraphs: [], at: 0 },
  ...CHAPTER_V.sections.flatMap((s, scene) => {
    const n = s.passages.length + 1 + (scene === SCRIPTURE_AFTER ? 1 : 0)
    const steps: BreakingStep[] = [
      { scene, kind: 'card', passage: -1, paragraphs: [], at: 0 },
      ...s.passages.map((paragraphs, passage) => ({ scene, kind: 'passage' as const, passage, paragraphs, at: (passage + 1) / Math.max(1, n - 1) })),
    ]
    if (scene === SCRIPTURE_AFTER) steps.push({ scene, kind: 'scripture', passage: -1, paragraphs: [], at: 1 })
    return steps
  }),
]

/** The first beat of each scene (its card). */
export const SCENE_STARTS = CHAPTER_V.sections.map((_, scene) => BREAKING_STEPS.findIndex((s) => s.scene === scene && s.kind === 'card'))

const words = (t: string) => t.split(/\s+/).length

/** Reading time at a slow, unhurried pace (~150 words a minute), in seconds. "Do not rush the conclusion." */
export function breakingTime(step: BreakingStep) {
  if (step.kind === 'title') return 9
  if (step.kind === 'card') return 8
  if (step.kind === 'scripture') return 14
  const s = CHAPTER_V.sections[step.scene]
  const n = step.paragraphs.reduce((k, i) => k + words(s.paragraphs[i]), 0)
  // A single short line (the closing statements) holds its own long moment.
  if (n <= 6) return 7
  return Math.max(7, 4 + n / 2.5)
}

// Every line of every section appears exactly once, in order.
if (import.meta.env.DEV) {
  CHAPTER_V.sections.forEach((s) => {
    const all = s.passages.flat()
    if (all.length !== s.paragraphs.length || all.some((p, i) => p !== i)) console.error('Chapter V passages do not cover the text in order', s.id)
  })
}

/**
 * The artist's works for each scene (supplied 2026-12-10; n42–n48 made for
 * this chapter). A scene may change work part-way; null: the environment
 * alone (the title, and the treatment room, which no work depicts).
 */
const SCENE_ART: { art: ArtworkId; from: number }[][] = [
  [{ art: 'n41', from: -1 }], // the road under a summer sky
  [{ art: 'n46', from: -1 }], // the treatment: red veins of light (the artist, 2026-12-10: his dark works are the background)
  [{ art: 'n44', from: -1 }], // a body he no longer recognized
  [{ art: 'n45', from: -1 }], // bowed, alone
  [{ art: 'n42', from: -1 }, { art: 'n47', from: 4 }], // crying out; then bent to the ground
  [{ art: 'n48', from: -1 }, { art: 'king', from: 3 }], // wings of light; then Jesus is King
  [{ art: 'n39', from: -1 }, { art: 'n40', from: 3 }], // night; the moon over the butte
  [{ art: 'n43', from: -1 }, { art: 'n38', from: 7 }], // "I am still here"; after darkness, light
]

export function artOf(step: BreakingStep): ArtworkId | null {
  if (step.kind === 'title') return null
  const list = SCENE_ART[step.scene]
  const p = step.kind === 'scripture' ? 99 : step.passage
  let art: ArtworkId | null = null
  for (const a of list) if (p >= a.from) art = a.art
  return art
}

/** A scene's works, in order (the editorial edition's spreads). */
export const sceneArt = (k: number): ArtworkId[] => SCENE_ART[k].map((a) => a.art)

/** Every work the chapter hangs, in order of appearance. */
export const BREAKING_ART: ArtworkId[] = [...new Set(SCENE_ART.flat().map((a) => a.art))]
