/**
 * The other eleven stories as the editorial edition tells them (the approved boards, 2026-12-19), each in one shape
 * for Tale.tsx: a title spread (E1: a colour work or a drawing beside its name; E2: a photograph or film printed into
 * the paper; B3: a night story opening in the dark; E3: the gallery on black), its sections (an opening, then his
 * passages in one calm column) and the works beside them. Every word is his, verbatim from the files the exhibition
 * reads, every line once and in order; the beats are the exhibition's, so a link into a story (#breaking-12) and the
 * narrator (content/narration.ts, keyed by a passage's text) agree in both editions. I believe keeps its own
 * component (Story.tsx), approved in Preview 1.
 */
import { CHAPTER_II, WORKS, WELCOME, type ChapterId } from '../content/story'
import { ENVIRONMENTS, CHAPTER_II_STEPS } from '../content/manifest'
import { CHAPTER_III, DESIGN_STEPS } from '../content/design'
import { CHAPTER_V, BREAKING_STEPS, SCRIPTURE_AFTER, artOf as breakingArtOf } from '../content/breaking'
import { CHAPTER_VI, LIFE_STEPS, frameOfStep, type LifeFrameKey } from '../content/chapter-06'

/** The ground a story is told on: his white paper; the night of The Breaking; black (Beyond the Interface, the
 * gallery). */
export type Ground = 'paper' | 'night' | 'black'

export type BlockKind = 'pass' | 'state' | 'verse' | 'ex'

/** What is printed into the paper beside the words: a frame of Chapter VI, or The Beginning's footage of the shore (the
 * exhibition's "Somewhere by the ocean", content/manifest.ts). */
export type PrintKey = LifeFrameKey | 'shore'

export interface TBlock {
  kind: BlockKind
  /** His paragraphs, verbatim. */
  paras: string[]
  /** The exhibition's beat this block reads: a link into the story (#id-<step + 1>) opens here. */
  step: number
  /** Read by the narrator (its text is the line's key); false for words that are not his passages. */
  spoken: boolean
  /** What the narrator reads here, where it is not the block's own paragraphs (The Breaking's scripture, read as one
   * passage in both editions: the verses, their references and the translation's note, as the exhibition's block). */
  say?: string
  /** Beside the words on computers: a treated work (public/ed/panel-<work>-d.webp), '' for none. */
  work: string
  /** Phones: a work that begins here, arriving below the block. */
  blot?: string
  /** A picture printed into the paper (Chapter VI's films and photographs, by its frame; The Beginning's footage of the
   * shore, 'shore'). */
  media?: PrintKey
  cite?: string
  /** An exhibit: Beyond the Interface's ('brands:automotive', 'case:lexus', 'disciplines', 'system', 'directory',
   * 'gateway'), I create's watercolour studio ('studio'), the gallery ('gallery'). */
  ex?: string
}

export interface TSection {
  id: string
  /** Its number as he gives it ('I', '01'); '' for none. */
  number: string
  /** The small label over its heading. */
  kick: string
  heading?: string
  lead?: string
  /** His signature typography for the section (The Breaking, Beyond the Interface), one line each. */
  sig?: string[]
  /** A line set under the signature (The Breaking's quiet presence). */
  after?: string
  step: number
  blocks: TBlock[]
}

export interface Tale {
  id: ChapterId
  ground: Ground
  /** The title spread. */
  title: {
    kick: string
    /** The name in Imbue Black, line by line; a line marked `tone` is set in the story's colour. */
    name: { t: string; tone?: boolean }[]
    /** A line in Cormorant italic under the name (his heading, or the chapter's subtitle). */
    sub?: string
    /** His words beside the work. */
    lead?: string
    /** A label under them (the byline). */
    by?: string
    /** The treated work of the spread (public/ed/spread-<id>-*.webp), or a picture printed into the paper. */
    work: string
    media?: PrintKey
  }
  /** Blocks read before the first section (Chapter VI's opening, the film's words). */
  intro: TBlock[]
  sections: TSection[]
  /** The last words, before the end (Chapter VI's signature). */
  signoff?: string
}

const pad = (n: number) => String(n).padStart(2, '0')
const block = (kind: BlockKind, paras: string[], step: number, more: Partial<TBlock> = {}): TBlock => ({ kind, paras, step, spoken: kind === 'pass' || kind === 'verse', work: '', ...more })

/** 01 · The opening film: its cards and the welcome, his Arizona paintings beside the film's own words. */
const film = (): Tale => ({
  id: 'film',
  ground: 'paper',
  title: { kick: 'An interactive autobiography', name: [{ t: 'OPENING FILM' }], lead: `${WELCOME[0]} ${WELCOME[1]}`, by: 'Niels Nielsen', work: 'film' },
  // the film's own cards, in its order (content/manifest.ts OPENING): its Arizona paintings beside them
  intro: [
    block('state', ['You are entering', 'BECOMING NN'], 0, { spoken: false, work: 'az01', blot: 'az01' }),
    block('state', ['Artist. Musician. Designer.'], 0, { spoken: false, work: 'az03', blot: 'az03' }),
  ],
  sections: [],
})

/** 02 · Awakening: his colour portrait, BE / COMING. */
const awakening = (): Tale => ({
  id: 'awakening',
  ground: 'paper',
  title: { kick: 'An interactive autobiography / Niels Nielsen', name: [{ t: 'BE' }, { t: 'COMING.', tone: true }], lead: 'A life told through art, sound and faith.', work: 'awakening' },
  intro: [],
  sections: [],
})

/** 03 · Prologue. */
const prologue = (): Tale => ({
  id: 'prologue',
  ground: 'paper',
  title: {
    kick: 'Prologue / before the beginning',
    name: [{ t: 'PROLOGUE' }],
    sub: 'Not everything can be said in words.',
    lead: 'There are parts of my life that are hard to put into words. Music and art have always helped me find a way to express them.',
    work: 'prologue',
  },
  intro: [],
  sections: [],
})

/** 04 · The Beginning (Chapter II): his six worlds, each opening on its number, its name and its line. */
const beginning = (): Tale => ({
  id: 'beginning',
  ground: 'paper',
  title: { kick: `Chapter ${CHAPTER_II.roman}`, name: [{ t: 'THE BEGINNING' }], lead: CHAPTER_II.subtitle, work: 'beginning' },
  intro: [],
  sections: ENVIRONMENTS.map((e, k) => {
    const card = CHAPTER_II_STEPS.findIndex((s) => s.env === k)
    return {
      id: e.id,
      number: pad(k + 1),
      kick: e.name,
      heading: e.title,
      lead: e.line ?? undefined,
      step: card,
      // the world told in real footage (the shore) prints its film beside the words, as the exhibition plays it
      blocks: e.passages.map((ps, p) =>
        block('pass', ps.map((i) => CHAPTER_II.paragraphs[i]), CHAPTER_II_STEPS.findIndex((s) => s.env === k && s.passage === p), e.video.status === 'ready' && e.type === 'shore' ? { media: 'shore' } : {}),
      ),
    }
  }),
})

const work = (id: 'create' | 'listen' | 'explore') => WORKS.find((w) => w.chapter === id)!

/** 05–07 · I create, I listen, I explore (E1): the work beside its name, his words beside it. I create goes on to the
 * watercolour studio. */
const story = (id: 'create' | 'listen' | 'explore', name: string): Tale => {
  const w = work(id)
  return {
    id,
    ground: 'paper',
    title: { kick: w.label, name: [{ t: name }], lead: w.copy, work: id },
    intro: id === 'create' ? [block('ex', [], 0, { ex: 'studio', spoken: false })] : [],
    sections: [],
  }
}

/** 08 · Beyond the Interface (Chapter III), on black in his gold: seven scenes, each opening on his signature
 * typography, his passages, then the scene's exhibits. */
const design = (): Tale => {
  return {
    id: 'design',
    ground: 'black',
    title: { kick: `Chapter ${CHAPTER_III.roman}`, name: [{ t: 'BEYOND THE' }, { t: 'INTERFACE', tone: true }], lead: CHAPTER_III.tagline, work: 'design' },
    intro: [block('ex', [], 0, { ex: 'opening', spoken: false })],
    sections: CHAPTER_III.scenes.map((s, k) => {
      const card = DESIGN_STEPS.findIndex((x) => x.scene === k && x.kind === 'card')
      const blocks: TBlock[] = s.passages.map((ps, p) =>
        block(
          'pass',
          ps.map((i) => CHAPTER_III.paragraphs[i]),
          DESIGN_STEPS.findIndex((x) => x.scene === k && x.kind === 'passage' && x.passage === p),
        ),
      )
      ;(s.exhibits ?? []).forEach((e, j) => blocks.push(block('ex', [], card + 1 + s.passages.length + j, { ex: e, spoken: false })))
      return { id: `design-${s.id}`, number: pad(k + 1), kick: s.title, sig: s.signature, step: card, blocks }
    }),
  }
}

/** 10 · The Breaking (Chapter V), a night story (B3): eight scenes, each opening on his signature typography over the
 * seal of the chapter (cracked, broken, mended with gold as the story goes), his works beside his words, the three
 * verses after the quiet presence. */
const breaking = (): Tale => ({
  id: 'breaking',
  ground: 'night',
  title: { kick: `Chapter ${CHAPTER_V.roman}`, name: [{ t: 'THE BREAKING' }], lead: CHAPTER_V.subtitle, work: 'breaking' },
  intro: [],
  sections: CHAPTER_V.sections.map((s, k) => {
    const card = BREAKING_STEPS.findIndex((x) => x.scene === k && x.kind === 'card')
    const blocks: TBlock[] = s.passages.map((ps, p) => {
      const step = BREAKING_STEPS.findIndex((x) => x.scene === k && x.kind === 'passage' && x.passage === p)
      const art = breakingArtOf(BREAKING_STEPS[step]) ?? ''
      const before = p > 0 ? (breakingArtOf(BREAKING_STEPS[step - 1]) ?? '') : ''
      return block(
        'pass',
        ps.map((i) => s.paragraphs[i]),
        step,
        { work: art, blot: p === 1 || (p > 1 && art !== before) ? art : undefined },
      )
    })
    if (k === SCRIPTURE_AFTER) {
      const step = BREAKING_STEPS.findIndex((x) => x.kind === 'scripture')
      const say = [...CHAPTER_V.scripture.verses.map((v) => `${v.text} ${v.ref}`), CHAPTER_V.scripture.translation].join('\n')
      CHAPTER_V.scripture.verses.forEach((v, j) => blocks.push(block('verse', [v.text], step, { cite: v.ref, spoken: j === 0, say: j === 0 ? say : undefined })))
    }
    return { id: `breaking-${s.id}`, number: s.roman, kick: s.title, sig: s.signature, after: s.after, step: card, blocks }
  }),
})

/** 11 · The Life I Am Still Becoming (Chapter VI, E2): his films and photographs printed into the paper. */
const life = (): Tale => {
  const S = CHAPTER_VI.sections
  const blocks = (k: number) =>
    S[k].passages.map((ps, p) => {
      const step = LIFE_STEPS.findIndex((x) => x.scene === k && x.kind === 'passage' && x.passage === p)
      return block('pass', ps.map((i) => S[k].paragraphs[i]), step, { media: frameOfStep(LIFE_STEPS[step]) })
    })
  return {
    id: 'life',
    ground: 'paper',
    title: { kick: `Chapter ${CHAPTER_VI.roman}`, name: [{ t: 'THE LIFE I AM' }, { t: 'STILL BECOMING', tone: true }], sub: CHAPTER_VI.subtitle, by: CHAPTER_VI.byline, work: '', media: 'open' },
    intro: blocks(0),
    sections: S.slice(1).map((s, j) => {
      const k = j + 1
      return { id: s.id, number: s.number, kick: s.roman, heading: s.heading ?? undefined, step: LIFE_STEPS.findIndex((x) => x.scene === k), blocks: blocks(k) }
    }),
    signoff: CHAPTER_VI.signoff,
  }
}

/** 12 · Still becoming: the closing words, then the gallery on black (E3). */
const becoming = (): Tale => ({
  id: 'becoming',
  ground: 'black',
  title: { kick: 'The story continues', name: [{ t: 'STILL BECOMING.' }], lead: 'The first movement of an unfinished life.', work: 'becoming' },
  intro: [block('ex', [], 1, { ex: 'gallery', spoken: false })],
  sections: [],
})

const MAKE: Partial<Record<ChapterId, () => Tale>> = {
  film,
  awakening,
  prologue,
  beginning,
  create: () => story('create', 'I CREATE'),
  listen: () => story('listen', 'I LISTEN'),
  explore: () => story('explore', 'I EXPLORE'),
  design,
  breaking,
  life,
  becoming,
}

const made = new Map<ChapterId, Tale>()
/** A story's tale (made once). */
export function taleOf(id: ChapterId): Tale | null {
  const make = MAKE[id]
  if (!make) return null
  let t = made.get(id)
  if (!t) made.set(id, (t = make()))
  return t
}
