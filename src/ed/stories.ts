/**
 * The twelve stories as the editorial edition's wheel holds them (the approved boards, 2026-12-19): each its number,
 * its name, his own line from its page (the guide's approved script, content/guide-voice.ts, without the name she
 * says first), its colour on paper, and the work printed into the wheel's heart when the story comes to the top.
 * The works are his, treated from his own watercolour washes (docs/qa/ed-treat.py → public/ed/).
 */
import { CHAPTERS, type ChapterId } from '../content/story'
import { GUIDE_LINES, STORY_LINE } from '../content/guide-voice'

export interface EdStory {
  id: ChapterId
  index: number
  /** 01 … 12 */
  n: string
  name: string
  /** His line from the story's page, verbatim. */
  line: string
  /** The story's colour as drawn: its diamond on the ring, its name on the wheel, its large titles. */
  tone: string
  /** The same colour deepened for small type on paper (labels; 4.5:1 or more). */
  text: string
  /** The same colour lightened for type on a night or black ground. */
  dark: string
  /** The treated work at the wheel's heart: public/ed/heart-<id>-<768|1280>.webp, with its arrival map. */
  heart: string
  /** Built: it opens from the wheel (all twelve since Preview 2). */
  open: boolean
}

const TONE: Record<ChapterId, [string, string, string]> = {
  film: ['#e7137d', '#b80b62', '#f45aa5'],
  awakening: ['#e7137d', '#b80b62', '#f45aa5'],
  prologue: ['#f31183', '#b80b62', '#f45aa5'],
  beginning: ['#9a4521', '#964320', '#e39a6c'],
  create: ['#f31183', '#b80b62', '#f45aa5'],
  listen: ['#3b3a35', '#3b3a35', '#cfc9bd'],
  explore: ['#b3261e', '#b3261e', '#ee8a80'],
  design: ['#cdb98a', '#6b5a2d', '#cdb98a'],
  believe: ['#f2a93b', '#854e07', '#f2c27a'],
  breaking: ['#b3262c', '#b3262c', '#e8a39b'],
  // its light colour as the phone board's E2 sets the wheel's name in Bell Rock (#f6d9c3)
  life: ['#d9895b', '#8f4724', '#f6d9c3'],
  becoming: ['#e7137d', '#b80b62', '#f45aa5'],
}

/** His line: the guide's words for the story after its name ("I believe. | Faith. | Grace. …"). */
const lineOf = (id: ChapterId) =>
  GUIDE_LINES[STORY_LINE[id]].units
    .slice(1)
    .map((u) => u[0])
    .join(' ')

export const STORIES: EdStory[] = CHAPTERS.map((c, index) => ({
  id: c.id,
  index,
  n: String(index + 1).padStart(2, '0'),
  name: c.nav,
  line: lineOf(c.id),
  tone: TONE[c.id][0],
  text: TONE[c.id][1],
  dark: TONE[c.id][2],
  heart: c.id,
  open: true,
}))

export const storyOf = (id: string | null | undefined) => STORIES.find((s) => s.id === id)

/** Where the home wheel starts: the Awakening at the top (A1). */
export const HOME_FIRST = 1
