/**
 * The visitor's phrase: the notes they play on the strings (audio.playString),
 * kept in the browser only, never sent anywhere. A pause of eight seconds
 * starts a new phrase. The keepsake (Keepsake.tsx) draws and replays it.
 */
export interface Note {
  /** String, 0 (lowest) to 5. */
  i: number
  /** Seconds from the phrase's first note. */
  t: number
  /** Frequency it sounded at (tuned to the song then playing). */
  f: number
}

const MAX = 32
let notes: Note[] = []
let start = 0
let last = 0
let song: string | null = null
const listeners = new Set<() => void>()

export const phrase = {
  record(i: number, f: number, source: string | null) {
    const now = performance.now() / 1000
    if (!notes.length || now - last > 8) {
      notes = []
      start = now
      song = source
    }
    last = now
    if (notes.length < MAX) notes = [...notes, { i, t: now - start, f }]
    listeners.forEach((fn) => fn())
  },
  get notes(): readonly Note[] {
    return notes
  },
  /** The song that was playing when the phrase began. */
  get song() {
    return song
  },
  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => void listeners.delete(fn)
  },
}
