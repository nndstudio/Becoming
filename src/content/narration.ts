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

/**
 * The words a passage says: its text without its drawings (svg), such as the
 * seals under the scripture, whose Hebrew and Greek bands are text too and
 * would change its key, and without what is shown but not read
 * ([data-unspoken]: his signature at the close of Chapter VI). Not without
 * aria-hidden: the exhibition's split lines carry it and are the words themselves.
 */
export function spokenText(el: Element | null | undefined) {
  if (!el) return null
  if (!el.querySelector('svg, [data-unspoken]')) return el.textContent
  const copy = el.cloneNode(true) as Element
  copy.querySelectorAll('svg, [data-unspoken]').forEach((e) => e.remove())
  return copy.textContent
}

/**
 * A passage's line. The lines were made from his words as written; a passage
 * whose straight apostrophes are shown as true ones (typeset.ts) is found by
 * its words as written when not as shown.
 */
export function narrationOf(text: string | null | undefined) {
  if (!text) return undefined
  return NARRATION.lines[narrationKey(text)] ?? (text.includes('’') ? NARRATION.lines[narrationKey(text.replace(/’/g, "'"))] : undefined)
}
