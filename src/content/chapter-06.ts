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
 * The pictures behind the words: his two films of Sedona (silent loops, licensed footage), his panorama of Sedona at
 * golden hour, and the four pictures he sent for his sections (2026-12-18; the mockup approved: "Yes I approve"): the
 * blue studio (the TV switched off by a plain edit, docs/qa/story-screen-off.py), the white boxer, the woven lamps (a
 * film: "the things I don't always talk about - background is a video not an image") and the open Bible. Files in
 * public/stories/the-life-i-am-still-becoming/ (docs/qa/story-media.py; the licence record is
 * docs/licences/story-the-life-i-am-still-becoming.md).
 */
export const LIFE_DIR = 'stories/the-life-i-am-still-becoming/'
export type LifeMedia = 'bell' | 'red' | 'pano' | 'studio' | 'dog' | 'lamps' | 'bible'

/** The line shown with a picture while it is on screen (the frame's lower right). */
export const FOOTAGE_CREDIT = 'Footage of Sedona, Arizona, licensed through Envato Elements.'
export const PHOTO_CREDIT = 'Photograph supplied by Niels Nielsen.'
export const LAMPS_CREDIT = 'Footage licensed through Envato Elements.'
/** The editorial edition's lines under the chapter, for all its pictures. */
export const LIFE_CREDIT_LINES = ['Footage of Sedona, Arizona, and of woven lamps at night, licensed through Envato Elements.', 'Photographs supplied by Niels Nielsen.']

export interface LifeMediaInfo {
  kind: 'film' | 'still'
  stem: string
  alt: string
  credit: string
  /** Its size: a still's own; a film's poster and stills are 1920 x 1080. */
  w: number
  h: number
  /** A still's widths ({stem}-{width}.webp); the stage draws the largest. */
  widths?: number[]
  /** It passes slowly across its frame (the panorama); the photographs hold their approved framing. */
  drift?: boolean
}

const PHOTO_WIDTHS = (w: number) => [40, 60, 80, 100].map((k) => Math.round((w * k) / 100))

export const MEDIA: Record<LifeMedia, LifeMediaInfo> = {
  bell: {
    kind: 'film',
    stem: 'bell-rock',
    alt: 'Aerial view of Bell Rock in Sedona, Arizona: tiers of red sandstone under a sky of white clouds, a road curving through green desert scrub, and distant mesas beyond.',
    credit: FOOTAGE_CREDIT,
    w: 1920,
    h: 1080,
  },
  red: {
    kind: 'film',
    stem: 'red-rocks',
    alt: 'Aerial view along a red sandstone cliff in Sedona, Arizona, towards red rock buttes and spires, with green scrub on the slopes and blue mountains on the horizon.',
    credit: FOOTAGE_CREDIT,
    w: 1920,
    h: 1080,
  },
  pano: {
    kind: 'still',
    stem: 'sedona-golden-hour',
    alt: 'Sedona, Arizona, at golden hour: red rock mesas lit gold under a dark storm, rain falling from the clouds across an orange sky, the town among green trees below and junipers in the foreground.',
    credit: PHOTO_CREDIT,
    w: 2000,
    h: 674,
    widths: [800, 1200, 1600, 2000],
    drift: true,
  },
  studio: {
    kind: 'still',
    stem: 'blue-studio',
    alt: 'A creative studio at night, lit in blue: a desk under a glowing lamp with speakers, an electric guitar against the wall, a monitor shining violet in the room beyond, and a microphone over a white desk in the foreground.',
    credit: PHOTO_CREDIT,
    w: 2000,
    h: 1125,
    widths: PHOTO_WIDTHS(2000),
  },
  dog: {
    kind: 'still',
    stem: 'white-boxer',
    alt: 'A white boxer dog in profile, looking down and to the left in soft light.',
    credit: PHOTO_CREDIT,
    w: 1500,
    h: 2000,
    widths: PHOTO_WIDTHS(1500),
  },
  lamps: {
    kind: 'film',
    stem: 'woven-lamps',
    alt: 'Woven lamps glowing orange in the dark, in a row receding into the night.',
    credit: LAMPS_CREDIT,
    w: 1920,
    h: 1080,
  },
  bible: {
    kind: 'still',
    stem: 'open-bible',
    alt: 'A Bible open at the Psalms on a stone table, seen from above, under the warm light of a lamp.',
    credit: PHOTO_CREDIT,
    w: 2000,
    h: 1500,
    widths: PHOTO_WIDTHS(2000),
  },
}

/** A point of a picture held in view, as CSS object-position reads it: 0..1 across and down. */
export interface LifeFocus {
  x: number
  y: number
}

/**
 * How a picture is framed: which picture, the point of it held in view on a wide screen (and on a tall one, if it
 * differs), and a dusk over the whole frame under a card (0..1). The approved mockups' framings.
 */
export interface LifeFrame extends LifeFocus {
  media: LifeMedia
  /** On a tall screen (the stage's portrait: narrower than 0.85). */
  tall?: LifeFocus
  /**
   * A picture at the side of a wide screen: it stands at the right, as tall as the frame, its left edge dissolving into
   * the dark where the words are over `fade` of its width (never a box: it runs off the top, the foot and the right),
   * moved out past the right edge by `right` of its width.
   */
  side?: { fade: number; right?: number }
  /** Under the section's card: the whole frame dimmed, deepest at the edges. */
  dusk: number
  /** The frame's top and foot shaded, so the top bar, the credit and the progress line read over a bright picture. */
  edges?: boolean
  /** The still the editorial edition shows (a frame of the film, the poster of the lamps' film, or the photograph). */
  still: string
  /**
   * Where its film starts when the section opens, in seconds of the loop (the mockups' moments: the film
   * as he sent it, less the loop's first 1.2 s, and before the loop's last 1.2 s, where it dissolves into
   * its start). Found under the veil; then the film plays on. The lamps' loop begins at its moment (10 s).
   */
  at?: number
  /** The editorial edition's framing where it differs from the stage's (the approved mockups). */
  ed?: {
    wide?: LifeFocus
    tall?: LifeFocus
    /** Side by side on a wide screen, as on the stage (else cover). */
    side?: boolean
    /** A dusk over the picture under the card (as the words come, it lifts), on wide and tall screens. */
    dusk?: number
    duskTall?: number
  }
}

export const FRAMES = {
  // The title and his opening: Bell Rock's crown on the right, the words on the dark left.
  open: { media: 'bell', x: 0.84, y: 0.5, dusk: 0.45, still: 'bell-rock-still-a', at: 0 },
  // His four pictures, as approved: the studio, its TV switched off (wide: the whole room; in the editorial edition its
  // right side, the guitar and the dark screen).
  career: { media: 'studio', x: 0.5, y: 0.5, dusk: 0.45, edges: true, still: 'blue-studio', ed: { wide: { x: 1, y: 0.5 }, tall: { x: 0.74, y: 0.5 } } },
  // The white boxer: at the right of a wide frame, as tall as it, dissolving into the dark under the words; on a tall
  // one, its face.
  beauty: { media: 'dog', x: 1, y: 0.5, tall: { x: 0.06, y: 0.5 }, side: { fade: 0.34 }, dusk: 0.45, edges: true, still: 'white-boxer', ed: { side: true, dusk: 0.5 } },
  // The woven lamps, playing ("background is a video not an image"): its loop begins at the approved moment.
  battles: { media: 'lamps', x: 0.5, y: 0.5, tall: { x: 0, y: 0.5 }, dusk: 0.25, edges: true, still: 'woven-lamps-poster', at: 0, ed: { wide: { x: 0, y: 0.5 }, tall: { x: 0.02, y: 0.5 }, duskTall: 0.45 } },
  arizona: { media: 'red', x: 0.62, y: 0.5, dusk: 0.3, still: 'red-rocks-still-a', at: 2.8 },
  // The open Bible: at the right of a wide frame, moved out a little so its print stands clear of the words.
  prayer: { media: 'bible', x: 1, y: 0.5, tall: { x: 0.69, y: 0.5 }, side: { fade: 0.3, right: -0.1 }, dusk: 0.45, edges: true, still: 'open-bible', ed: { wide: { x: 0.5, y: 0.5 }, dusk: 0.5 } },
  future: { media: 'red', x: 0.78, y: 0.42, dusk: 0.45, still: 'red-rocks-still-c', at: 8.7 },
  // Becoming NN returns to Bell Rock; his last line and signature stand over the golden hour.
  becoming: { media: 'bell', x: 0.84, y: 0.5, dusk: 0.45, still: 'bell-rock-still-a', at: 0 },
  close: { media: 'pano', x: 0.58, y: 0.58, dusk: 0, still: 'sedona-golden-hour' },
} satisfies Record<string, LifeFrame>
export type LifeFrameKey = keyof typeof FRAMES

/** A frame, as its type reads it (the optional parts included). */
export const lifeFrame = (k: LifeFrameKey): LifeFrame => FRAMES[k]

const SECTION_FRAME: LifeFrameKey[] = ['open', 'career', 'beauty', 'battles', 'arizona', 'prayer', 'future', 'becoming']

/** The frame behind a beat. */
export function frameOfStep(step: LifeStep): LifeFrameKey {
  const last = CHAPTER_VI.sections.length - 1
  if (step.scene === last && step.kind === 'passage' && step.passage === CHAPTER_VI.sections[last].passages.length - 1) return 'close'
  return SECTION_FRAME[step.scene]
}

/** A section's frames in order (the editorial edition's spreads). */
export const sectionFrames = (k: number): LifeFrameKey[] => (k === CHAPTER_VI.sections.length - 1 ? [SECTION_FRAME[k], 'close'] : [SECTION_FRAME[k]])
