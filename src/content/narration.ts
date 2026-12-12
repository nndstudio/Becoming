/**
 * The narrator (the artist, 2026-12-12: "Stock narrator"): the long stories
 * (Chapter II's worlds, Beyond the Interface, I believe, The Breaking) read
 * aloud by a generated stock voice, never an imitation of the artist's.
 * Every line is his approved text, read verbatim, made offline by
 * docs/qa/narrate.mjs into public/narration/ and listed in narration.json.
 * Empty until generated: nothing plays and the Menu offers no switch.
 * The site says only "Read by a generated voice" (no AI service is named).
 */
import data from './narration.json'

export interface NarrationLine {
  /** Path under public/, without a leading slash. */
  src: string
  /** Seconds. */
  dur: number
}

export const NARRATION: { voice: string; lines: Record<string, NarrationLine> } = data

/** The passages read aloud, in both editions (the same DOM). */
export const NARRATED = '.env > .passage, .fth-passage, .brk-passage, .brk-scripture, .dz-passage'

/**
 * A passage's key: FNV-1a of its text without white space, lower-cased, so
 * the exhibition's split lines and the editorial's plain text agree.
 */
export function narrationKey(text: string) {
  const s = text.replace(/\s+/g, '').toLowerCase()
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(36).padStart(7, '0')
}

export const narrationOf = (text: string | null | undefined) => (text ? NARRATION.lines[narrationKey(text)] : undefined)
