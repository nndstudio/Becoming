/**
 * The guide's voice at the navigation (the artist, 2026-12-17: "when a user enters the home page I want the voice to
 * say welcome to becomingnn.com - next they'll explain how to navigate to my stories in a polite soft woman's voice.
 * Next, when a user hover's on the section, the same voice will say a quick summary of that section coming from the
 * page content"). The script, her voice and her lines are his approvals of 2026-12-17 ("Approve the script", "D",
 * "London accent", "make her accent a little stronger", "Approve her lines"); mockup 3 shows her words ("and approve
 * mock up 3"). The lines are her approved takes, made ready by docs/qa/guide-voice.py into public/guide/ with the
 * moment of every word (guide-voice.json). No AI service is named on the site, and she is not labelled.
 */
import data from './guide-voice.json'
import type { ChapterId } from './story'

/** A stretch of a line between her pauses: its words, start and end (s), and what ends it: a sentence ('s'), a
 * phrase ('p', where a narrow screen may split a sentence) or only a pause (''). */
export type GuideUnit = [text: string, start: number, end: number, brk: '' | 'p' | 's']

export interface GuideLine {
  /** Path under public/, without a leading slash. */
  src: string
  /** Seconds. */
  dur: number
  units: GuideUnit[]
  /** Every word's start and end (s), in the order of the units' words. */
  words: [number, number][]
}

export const GUIDE_LINES = (data as unknown as { lines: Record<string, GuideLine> }).lines

/**
 * The welcome, the first time the ring opens in a visit: "Welcome to becomingnn.com." / "This ring holds the stories
 * of Niels Nielsen's life." / then how to choose a story, with a mouse or by touch. A visitor who has heard it before
 * (another visit) hears only "Welcome back to becomingnn.com."
 */
export const WELCOME = { pointer: ['w1', 'w2', 'w3'], touch: ['w1', 'w2', 'p3'], back: ['r1'] }

/** Each story: its name, then his own line from its page, verbatim (spoken on a rest, or a tap on a phone). */
export const STORY_LINE: Record<ChapterId, string> = {
  film: 's01',
  awakening: 's02',
  prologue: 's03',
  beginning: 's04',
  create: 's05',
  listen: 's06',
  explore: 's07',
  design: 's08',
  believe: 's09',
  breaking: 's10',
  life: 's12',
  becoming: 's11',
}

/** The words she says in a line, in order, each with its moment. */
export function wordsOf(line: GuideLine, units: readonly number[]) {
  const out: { w: string; a: number; b: number }[] = []
  let wi = 0
  line.units.forEach((u, ui) => {
    const ws = u[0].split(' ')
    if (units.includes(ui)) ws.forEach((w, j) => out.push({ w, a: line.words[wi + j][0], b: line.words[wi + j][1] }))
    wi += ws.length
  })
  return out
}

/**
 * Her words always keep to one line, never wider than 30 em (mockup 3): the whole line if it fits, else a sentence at
 * a time, else a phrase at a time (else from pause to pause). `fits` measures a text in the line's own type. Returns
 * the groups as lists of unit indexes, in order.
 */
export function groupsOf(line: GuideLine, fits: (text: string) => boolean): number[][] {
  const text = (us: number[]) => us.map((u) => line.units[u][0]).join(' ')
  const all = line.units.map((_, i) => i)
  if (fits(text(all))) return [all]
  // Phrases (ended by 'p' or 's') and the sentences they make.
  const sentences: number[][][] = []
  let phrase: number[] = []
  let sentence: number[][] = []
  line.units.forEach((u, i) => {
    phrase.push(i)
    if (u[3]) {
      sentence.push(phrase)
      phrase = []
      if (u[3] === 's') {
        sentences.push(sentence)
        sentence = []
      }
    }
  })
  if (phrase.length) sentence.push(phrase)
  if (sentence.length) sentences.push(sentence)
  const out: number[][] = []
  for (const s of sentences) {
    const us = s.flat()
    if (fits(text(us))) {
      out.push(us)
      continue
    }
    for (const p of s) {
      if (fits(text(p))) {
        out.push(p)
        continue
      }
      // A phrase still too long for a narrow screen: from pause to pause, as many as fit together.
      let run: number[] = []
      for (const u of p) {
        if (run.length && !fits(text([...run, u]))) {
          out.push(run)
          run = []
        }
        run.push(u)
      }
      if (run.length) out.push(run)
    }
  }
  return out
}
