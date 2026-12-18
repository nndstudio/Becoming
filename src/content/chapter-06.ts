/**
 * Chapter VI — The Life I Am Still Becoming (his story, 2026-12-18). He asked that it "matches the flow of all the
 * other stories" and be seen in both editions of the site; the chapter's design was approved the same day ("it
 * looks good"): the eleventh of twelve, after The Breaking and before Still becoming.
 *
 * The text is his, carried verbatim from stories/the-life-i-am-still-becoming.json, with every line in order: the
 * title with his subtitle and byline, his untitled opening, then seven sections, each opened by its card (its
 * number and his heading) and then his words in passages, one director beat each (no "Read more"). His last line
 * carries his signature.
 *
 * Its pictures are his films of Sedona and his panorama, full screen behind the words, shaded where they stand
 * (gl/scenes/Life.tsx; the editorial edition shows a still of each), never set in a box beside the words (the artist,
 * 2026-12-18: "using square images is not acceptable on our sites unless I say so"). The sections whose photographs
 * he has still to send stand over the films until they come (the approved design).
 */
import story from './stories/the-life-i-am-still-becoming.json'

export interface LifeSection {
  /** The element id of its article. */
  id: string
  /** His heading; the opening has none. */
  heading: string | null
  /** The card's number ('01' … '07'); the opening has none. */
  number: string
  roman: string
  paragraphs: string[]
  /** Paragraph indices, one group per passage, in order. */
  passages: number[][]
}

/**
 * His paragraphs in passages: one or two at a time, as The Breaking and I believe are read; his shortest lines
 * stand on their own screen ("Those are the moments I value."), and his last line carries his signature.
 */
const PASSAGES: number[][][] = [
  [[0, 1], [2], [3]],
  [[0, 1], [2, 3], [4], [5], [6, 7]],
  [[0, 1], [2, 3], [4], [5, 6], [7, 8]],
  [[0, 1], [2, 3], [4], [5], [6], [7, 8]],
  [[0, 1], [2, 3], [4, 5], [6], [7], [8], [9], [10, 11]],
  [[0, 1], [2, 3], [4], [5, 6], [7], [8, 9]],
  [[0, 1], [2, 3], [4], [5, 6]],
  [[0, 1], [2], [3, 4], [5, 6], [7, 8], [9]],
]
const IDS = ['life-opening', 'life-career', 'life-beauty', 'life-battles', 'life-arizona', 'life-prayer', 'life-future', 'life-becoming-nn']
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII']

export const CHAPTER_VI = {
  roman: 'VI',
  title: story.title,
  subtitle: story.subtitle,
  byline: story.byline,
  signoff: story.signoff,
  sections: story.sections.map(
    (s, k): LifeSection => ({
      id: IDS[k],
      heading: s.heading ?? null,
      number: k ? String(k).padStart(2, '0') : '',
      roman: ROMAN[k],
      paragraphs: s.paragraphs,
      passages: PASSAGES[k],
    }),
  ),
}

export interface LifeStep {
  /** 0: the opening (its first beat is the title); 1–7: his sections. */
  scene: number
  kind: 'title' | 'card' | 'passage'
  /** For a passage: its index within the section. */
  passage: number
  paragraphs: number[]
  /** Where this beat sits within its section, 0..1. */
  at: number
}

export const LIFE_STEPS: LifeStep[] = CHAPTER_VI.sections.flatMap((s, scene) => {
  const n = s.passages.length + 1
  const steps: LifeStep[] = [scene ? { scene, kind: 'card', passage: -1, paragraphs: [], at: 0 } : { scene, kind: 'title', passage: -1, paragraphs: [], at: 0 }]
  s.passages.forEach((paragraphs, passage) => steps.push({ scene, kind: 'passage', passage, paragraphs, at: (passage + 1) / Math.max(1, n - 1) }))
  return steps
})

/** The first beat of each section (the title, then each card). */
export const LIFE_STARTS = CHAPTER_VI.sections.map((_, scene) => LIFE_STEPS.findIndex((s) => s.scene === scene))

const words = (t: string) => t.split(/\s+/).length

/** Reading time at The Breaking's unhurried pace, in seconds; the narrator, when on, is waited for as well. */
export function lifeTime(step: LifeStep) {
  if (step.kind === 'title') return 10
  if (step.kind === 'card') return 8
  const s = CHAPTER_VI.sections[step.scene]
  const n = step.paragraphs.reduce((k, i) => k + words(s.paragraphs[i]), 0)
  if (n <= 6) return 7
  return Math.max(7, 4 + n / 2.5)
}

/** A paragraph set in Bodoni as a statement (The Breaking's measure: nine words or fewer). */
export const isStatement = (text: string) => words(text) <= 9
/** A passage given the screen alone: one short line. */
export const isAlone = (s: LifeSection, ps: number[]) => ps.length === 1 && words(s.paragraphs[ps[0]]) <= 8

// Every line of every section appears exactly once, in order.
if (import.meta.env.DEV) {
  CHAPTER_VI.sections.forEach((s) => {
    const all = s.passages.flat()
    if (all.length !== s.paragraphs.length || all.some((p, i) => p !== i)) console.error('Chapter VI passages do not cover the text in order', s.id)
  })
}

/**
 * The pictures behind the words: his two films of Sedona (silent loops, licensed footage) and his panorama of
 * Sedona at golden hour. Files in public/stories/the-life-i-am-still-becoming/ (docs/qa/story-media.py; the
 * licence record is docs/licences/story-the-life-i-am-still-becoming.md).
 */
export const LIFE_DIR = 'stories/the-life-i-am-still-becoming/'
export type LifeMedia = 'bell' | 'red' | 'pano'
export const MEDIA: Record<LifeMedia, { kind: 'film' | 'still'; stem: string; alt: string }> = {
  bell: {
    kind: 'film',
    stem: 'bell-rock',
    alt: 'Aerial view of Bell Rock in Sedona, Arizona: tiers of red sandstone under a sky of white clouds, a road curving through green desert scrub, and distant mesas beyond.',
  },
  red: {
    kind: 'film',
    stem: 'red-rocks',
    alt: 'Aerial view along a red sandstone cliff in Sedona, Arizona, towards red rock buttes and spires, with green scrub on the slopes and blue mountains on the horizon.',
  },
  pano: {
    kind: 'still',
    stem: 'sedona-golden-hour',
    alt: 'Sedona, Arizona, at golden hour: red rock mesas lit gold under a dark storm, rain falling from the clouds across an orange sky, the town among green trees below and junipers in the foreground.',
  },
}

/** The licence line shown while a film is on screen, and in the credits. */
export const FOOTAGE_CREDIT = 'Footage of Sedona, Arizona, licensed through Envato Elements.'
export const PANORAMA_CREDIT = 'Photograph supplied by Niels Nielsen.'

/**
 * How a picture is framed: which picture, the point of it held in view (as CSS object-position: 0..1 across and
 * down), and a dusk over the whole frame under a card (0..1). The approved mockups' framings.
 */
export interface LifeFrame {
  media: LifeMedia
  x: number
  y: number
  /** Under the section's card: the whole frame dimmed, deepest at the edges. */
  dusk: number
  /** The still the editorial edition shows (a frame of the film, or the panorama). */
  still: string
  /**
   * Where its film starts when the section opens, in seconds of the loop (the mockups' moments: the film
   * as he sent it, less the loop's first 1.2 s, and before the loop's last 1.2 s, where it dissolves into
   * its start). Found under the veil; then the film plays on.
   */
  at?: number
}

export const FRAMES = {
  // The title and his opening: Bell Rock's crown on the right, the words on the dark left.
  open: { media: 'bell', x: 0.84, y: 0.5, dusk: 0.45, still: 'bell-rock-still-a', at: 0 },
  // The sections whose photographs are still to come stand over the films (the approved design).
  career: { media: 'bell', x: 0.3, y: 0.6, dusk: 0.45, still: 'bell-rock-still-c', at: 11 },
  beauty: { media: 'red', x: 0.36, y: 0.55, dusk: 0.45, still: 'red-rocks-still-b', at: 2.8 },
  battles: { media: 'bell', x: 0.56, y: 0.42, dusk: 0.45, still: 'bell-rock-still-b', at: 6.8 },
  arizona: { media: 'red', x: 0.62, y: 0.5, dusk: 0.3, still: 'red-rocks-still-a', at: 2.8 },
  prayer: { media: 'bell', x: 0.7, y: 0.45, dusk: 0.45, still: 'bell-rock-still-d', at: 2.8 },
  future: { media: 'red', x: 0.78, y: 0.42, dusk: 0.45, still: 'red-rocks-still-c', at: 8.7 },
  // Becoming NN returns to Bell Rock; his last line and signature stand over the golden hour.
  becoming: { media: 'bell', x: 0.84, y: 0.5, dusk: 0.45, still: 'bell-rock-still-a', at: 0 },
  close: { media: 'pano', x: 0.58, y: 0.58, dusk: 0, still: 'sedona-golden-hour' },
} satisfies Record<string, LifeFrame>
export type LifeFrameKey = keyof typeof FRAMES

const SECTION_FRAME: LifeFrameKey[] = ['open', 'career', 'beauty', 'battles', 'arizona', 'prayer', 'future', 'becoming']

/** The frame behind a beat. */
export function frameOfStep(step: LifeStep): LifeFrameKey {
  const last = CHAPTER_VI.sections.length - 1
  if (step.scene === last && step.kind === 'passage' && step.passage === CHAPTER_VI.sections[last].passages.length - 1) return 'close'
  return SECTION_FRAME[step.scene]
}

/** A section's frames in order (the editorial edition's spreads). */
export const sectionFrames = (k: number): LifeFrameKey[] => (k === CHAPTER_VI.sections.length - 1 ? [SECTION_FRAME[k], 'close'] : [SECTION_FRAME[k]])
