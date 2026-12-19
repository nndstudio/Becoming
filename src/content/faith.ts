/**
 * IV — I believe (the artist's handoff, 2026-12-11: "BECOMING / I BELIEVE /
 * Faith. Grace. Redemption. Eternity."). The text is his, carried verbatim
 * from chapter-04.json, every line in order, scripture in the King James
 * Version as he quotes it. It is told in eleven scenes: each opens on its
 * number, name and heading in a world of light (gl/sets/Faith.ts), then his
 * words one passage at a time over one of his faith works, alive. A passage
 * that ends in a citation is scripture and has its own beat.
 *
 * Nothing here may add events, dates or medical detail he did not write.
 */
import chapterIV from './chapter-04.json'
import type { ArtworkId } from './story'

export interface FaithSection {
  id: string
  number: string
  title: string
  /** His heading for the section (the declaration has none). */
  heading: string | null
  paragraphs: string[]
  /** Paragraph indices, one group per passage, in order. */
  passages: number[][]
}

export const CHAPTER_IV = chapterIV as {
  id: string
  title: string
  subtitle: string
  intro: string
  author: string
  soundtrack: { artist: string; track: string; status: string }
  scripture: string
  corrections: string[]
  sections: FaithSection[]
}

export interface FaithStep {
  /** The scene on screen: 0 is the title, 1–11 the sections. */
  scene: number
  kind: 'title' | 'card' | 'passage' | 'scripture'
  /** For a passage: its index within the section. */
  passage: number
  paragraphs: number[]
  /** Where this beat sits within its scene, 0..1. */
  at: number
}

/** A citation ("— Romans 5:8") closes a scripture passage. */
export const isCitation = (t: string) => t.startsWith('— ')

export const FAITH_STEPS: FaithStep[] = [
  { scene: 0, kind: 'title', passage: -1, paragraphs: [], at: 0 },
  ...CHAPTER_IV.sections.flatMap((s, k) => {
    const n = s.passages.length
    return [
      { scene: k + 1, kind: 'card' as const, passage: -1, paragraphs: [], at: 0 },
      ...s.passages.map((paragraphs, passage) => ({
        scene: k + 1,
        kind: isCitation(s.paragraphs[paragraphs[paragraphs.length - 1]]) ? ('scripture' as const) : ('passage' as const),
        passage,
        paragraphs,
        at: (passage + 1) / n,
      })),
    ]
  }),
]

/** The first beat of each section (its card). */
export const FAITH_STARTS = CHAPTER_IV.sections.map((_, k) => FAITH_STEPS.findIndex((s) => s.scene === k + 1 && s.kind === 'card'))

const words = (t: string) => t.split(/\s+/).length

/** Reading time, slow and unhurried (~150 words a minute), in seconds. */
export function faithTime(step: FaithStep) {
  if (step.kind === 'title') return 16 // the Temple draws, then 1 Kings 6:20 is read
  if (step.kind === 'card') return 7
  const s = CHAPTER_IV.sections[step.scene - 1]
  const n = step.paragraphs.reduce((k, i) => k + words(s.paragraphs[i]), 0)
  if (step.kind === 'scripture') return Math.max(10, 6 + n / 2.2)
  if (n <= 8) return 7
  return Math.max(7, 4 + n / 2.5)
}

// Every line of every section appears exactly once, in order.
if (import.meta.env.DEV) {
  CHAPTER_IV.sections.forEach((s) => {
    const all = s.passages.flat()
    if (all.length !== s.paragraphs.length || all.some((p, i) => p !== i)) console.error('Chapter IV passages do not cover the text in order', s.id)
  })
}

/**
 * His faith works, chosen for what each section says (alt text in
 * content/collection.ts and story.ts describes them); a section may turn to
 * another work at a given line (`from`: the start of the paragraph where it
 * arrives). His works of Jesus throughout (the artist, 2026-12-11: "you can
 * also use the jesus artwork as well"). The cards and the title stand in the
 * world of light, without a work.
 */
const SECTION_ART: { art: ArtworkId; from?: string }[][] = [
  [{ art: 'n32' }, { art: 'n51', from: 'We love him, because he first loved us' }], // 01 The Foundation: his sepia crucifixion among roses; his seal with the Star of David at 1 John 4:19
  [{ art: 'n29' }, { art: 'n07', from: 'The cross represents' }, { art: 'inri', from: 'But God commendeth' }], // 02: Christ on a cream cross; The Descent; INRI at Romans 5:8
  [{ art: 'n43' }, { art: 'n60', from: 'For by grace are ye saved' }], // 03 Grace: open hands before white rays; the graphite crown of thorns, in gold, at Ephesians 2:8
  [{ art: 'n47' }, { art: 'n50', from: 'The LORD is nigh unto them' }], // 04 When heaven seems silent: bent to the ground, wings of light rising behind; his crown of thorns in gold at Psalm 34:18
  [{ art: 'n48' }, { art: 'n22', from: 'My grace is sufficient' }], // 05 Strength within weakness: raised hands before wings of light; his gold crucifix at 2 Corinthians 12:9
  [{ art: 'n28' }], // 06 God sees the heart: a heart with an eye, held in open hands
  [{ art: 'n27' }], // 07 Forgiveness: Peace, love, hope
  [{ art: 'n35' }, { art: 'n04', from: 'I am contemplating what that image' }], // 08: Christ before a red sun; then his watercolour of Jesus
  [{ art: 'n38' }, { art: 'n21', from: 'Jesus said unto her' }], // 09: POST TENEBRAS LUX; then The Resurrection
  [{ art: 'n49' }, { art: 'n36', from: 'Days when my body reminds' }], // 10: Lion of Juda; then the lion with the Star of David
  [{ art: 'n34' }, { art: 'king', from: 'And when everything around me changes' }], // 11: the dove (the Holy Spirit) and the crown; then Jesus is King
]

export function faithArtOf(step: FaithStep): ArtworkId | null {
  if (step.kind === 'title' || step.kind === 'card') return null
  const s = CHAPTER_IV.sections[step.scene - 1]
  const first = step.paragraphs[0] ?? 0
  let art: ArtworkId | null = null
  for (const e of SECTION_ART[step.scene - 1]) {
    const at = e.from ? s.paragraphs.findIndex((p) => p.startsWith(e.from!)) : 0
    if (at < 0) throw new Error(`Chapter IV: no line starts “${e.from}”`)
    if (first >= at) art = e.art
  }
  return art
}

/** Each work of a section with the paragraph it begins at (the editorial edition changes its work there). */
export const sectionArtAt = (k: number) =>
  SECTION_ART[k].map((e) => ({ art: e.art, at: e.from ? CHAPTER_IV.sections[k].paragraphs.findIndex((p) => p.startsWith(e.from!)) : 0 }))

/** The works of a section, in order (the editorial edition shows each). */
export const sectionArt = (k: number) => SECTION_ART[k].map((e) => e.art)

/** Every work the chapter hangs, in order of appearance. */
export const FAITH_ART: ArtworkId[] = [...new Set(SECTION_ART.flat().map((e) => e.art))]
