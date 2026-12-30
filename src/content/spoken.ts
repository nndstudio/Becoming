/**
 * What the exhibition says on each of its pages, in order (the artist, 2026-12-30: "every title, paragraph and section
 * should play through automatically and have perfect timing on each"): the page's title, its headings and its lines
 * (titles.json, made by docs/qa/titles.py: the editorial edition's own recordings), then its passage (narration.ts).
 * With each line, what the page answers as it is said: the language, the name or the tool being spoken lights up.
 */
import type { Hand } from '../design/hand'
import { CHAPTER_II_STEPS, readingTime } from './manifest'
import { FAITH_STEPS, faithTime } from './faith'
import { BREAKING_STEPS, breakingTime } from './breaking'
import { LIFE_STEPS, lifeTime } from './chapter-06'
import { CHAPTER_III, DESIGN_STEPS, designTime } from './design'
import { NARRATED, narrationOf, spokenText, type NarrationLine } from './narration'
import type { ChapterId } from './story'
import data from './titles.json'

export interface Said extends NarrationLine {
  /** [second of the line, what the page shows from then on] */
  marks?: [number, Partial<Hand>][]
}

const TITLES = data as unknown as Record<string, Record<string, [string, number, number[]?]>>
const line = (story: string, k: string): Said | null => {
  const l = TITLES[story]?.[k]
  return l ? { src: l[0], dur: l[1] } : null
}
/** The moment each word of a line begins. */
const at = (story: string, k: string) => (TITLES[story]?.[k]?.[2] ?? []).map((v) => v / 100)

/** The names of a list as they are said: each lights as its first word is. */
function names(k: string, list: string[]): Said | null {
  const l = line('design', k)
  if (!l) return null
  const t = at('design', k)
  let w = 0
  return {
    ...l,
    marks: list.map((n, i) => {
      const m: [number, Partial<Hand>] = [t[w] ?? 0, { name: i }]
      w += n.split(/\s+/).length
      return m
    }),
  }
}

/** The titles and headings of a page (none on a page that is only a passage). */
function titles(id: ChapterId, beat: number): (Said | null)[] {
  const of = (...ks: string[]) => ks.map((k) => line(id, k))
  switch (id) {
    case 'awakening':
    case 'listen':
    case 'explore':
      return of('title', 'lead')
    case 'prologue':
      return of('title', 'sub', 'lead')
    case 'create':
      return beat ? of('second') : of('title', 'lead')
    case 'becoming':
      return beat ? [] : of('title', 'lead')
    case 'beginning': {
      const st = CHAPTER_II_STEPS[beat]
      if (!st) return []
      // a world's title stands with its first page; the first world's, under the chapter's own, with its second
      const first = CHAPTER_II_STEPS.findIndex((x, b) => b > 0 && x.env === st.env)
      // (a world's own line is a passage: narration.ts)
      return [...(beat ? [] : of('title', 'lead')), ...(beat === first ? of(`t${st.env}`, `h${st.env}`) : [])]
    }
    case 'believe': {
      const st = FAITH_STEPS[beat]
      return st?.kind === 'title' ? of('title', 'sub', 'intro') : st?.kind === 'card' ? of(`t${st.scene - 1}`, `h${st.scene - 1}`) : []
    }
    case 'breaking': {
      const st = BREAKING_STEPS[beat]
      return st?.kind === 'title' ? of('title', 'lead') : st?.kind === 'card' ? of(`t${st.scene}`, `h${st.scene}`, `a${st.scene}`) : []
    }
    case 'life': {
      const st = LIFE_STEPS[beat]
      return st?.kind === 'title' ? of('title', 'sub') : st?.kind === 'card' ? of(`h${st.scene - 1}`) : []
    }
    case 'design': {
      const st = DESIGN_STEPS[beat]
      if (!st) return []
      // an exhibit's lines are named by its place in the editorial edition's page (docs/qa/read-lines.mjs)
      const s = CHAPTER_III.scenes[st.scene]
      const k = `p${st.scene}.${s.passages.length + (s.exhibits ?? []).indexOf(st.ref ? `${st.kind}:${st.ref}` : st.kind)}`
      switch (st.kind) {
        case 'title':
          return of('title', 'i0.w', 'lead', 'i0.s0', 'i0.s1', 'i0.l')
        case 'card': {
          const h = line(id, `h${st.scene}`)
          // "Music taught me to listen. Art taught me to see. Design taught me to understand.": each as it is said
          if (h && st.view === 'langs') h.marks = [0, 5, 10].map((w, i) => [at(id, 'h0')[w] ?? 0, { lang: i }])
          return [line(id, `t${st.scene}`), h]
        }
        case 'brands':
          return [names(`${k}.n`, CHAPTER_III.brandMoments[st.ref] ?? [])]
        case 'case':
        case 'disciplines':
        case 'system':
        case 'directory':
        case 'gateway':
          return of(`${k}.n`, `${k}.t`, `${k}.a`)
        case 'pirates':
          return of('pirates')
        case 'skills': {
          const l = of('skills.0', 'skills.1', 'skills.2')
          const show: [number, string][][] = [[[0, 'React.js'], [0.55, 'GSAP']], [[0.2, 'WordPress']], [[0.2, 'After Effects'], [0.68, 'Cinema 4D']]]
          l.forEach((x, i) => x && (x.marks = show[i].map(([f, skill]) => [f * x.dur, { skill }])))
          return l
        }
      }
      return []
    }
  }
  return []
}

/** The passage of a page, as it stands in the document. */
const passageOf = (id: ChapterId, beat: number) =>
  [...document.querySelectorAll<HTMLElement>(`section.chapter[data-chapter="${id}"] :is(${NARRATED})`)].find((e) => (e.dataset.movement ?? '').split(' ').includes(String(beat)))

/** Everything said on a page of the exhibition, in order. */
export function saidOn(id: ChapterId, beat: number): Said[] {
  const p = narrationOf(spokenText(passageOf(id, beat)))
  return [...titles(id, beat), p ?? null].filter((x) => x !== null)
}

const words = (l: Said[]) => l.reduce((s, x) => s + x.dur, 0)

/** Seconds a page holds with no voice (the sound or the narrator off): time to read it, unhurried. */
export function readTime(id: ChapterId, beat: number): number {
  switch (id) {
    case 'beginning':
      return readingTime(CHAPTER_II_STEPS[beat])
    case 'believe':
      return faithTime(FAITH_STEPS[beat])
    case 'breaking':
      return breakingTime(BREAKING_STEPS[beat])
    case 'life':
      return lifeTime(LIFE_STEPS[beat])
    case 'design':
      return designTime(DESIGN_STEPS[beat])
  }
  // a page of a title and a few lines: a little longer than it takes to say
  return Math.max(7, words(titles(id, beat).filter((x) => x !== null)) * 1.15 + 3)
}

/** The least a page is seen when it is read aloud: where what it shows takes longer than its words (Beyond the
 * Interface's designs, the Temple drawn at the start of I believe). */
export function seenTime(id: ChapterId, beat: number): number {
  if (id === 'design') {
    const st = DESIGN_STEPS[beat]
    if (st.kind === 'pirates') return 9.5
    if (st.kind === 'directory' || st.kind === 'system') return 6
    if (st.kind === 'disciplines') return 5.5
    if (st.kind === 'brands') return 5.5
    if (st.view === 'brands') return 9
    if (st.kind === 'card') return 5
  }
  if (id === 'create' && beat) return 4.5
  return 0
}
