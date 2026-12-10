/**
 * The artist's own recordings that answer the visitor (docs/RECORDING-BRIEF.md).
 * Both lists are empty until the files are supplied: nothing is generated
 * or imitated, and nothing stands in.
 *
 * DUET: his guitar's replies. When a visitor plays a phrase on the strings in
 * Chapter II and lets it rest, one of these answers, in the key of the song
 * playing (the music map's key), on its beat. `key` is the brief's folder
 * name: 'G-major', 'D-minor', 'C-major', 'A#-minor', and so on.
 *
 * VOICE: lines of Chapter II read by the artist, keyed by paragraph index in
 * content/chapter-02.json (0-based: paragraph [4] in the brief is 3). Each is
 * the approved text, read verbatim, heard as its passage appears.
 *
 * Add each file with when it was supplied, e.g.
 *   { key: 'G-major', kind: 'calm', src: 'audio/duet/G-major/calm-01.wav', supplied: '2026-12-11' }
 *   3: { src: 'audio/voice/p04.wav', supplied: '2026-12-11' }
 */
export type DuetKind = 'calm' | 'bright' | 'resolve'

export interface DuetPhrase {
  key: string
  kind: DuetKind
  /** Path under public/, without a leading slash. */
  src: string
  supplied: string
}

export interface VoiceLine {
  src: string
  supplied: string
}

export const DUET: DuetPhrase[] = []

export const VOICE: Record<number, VoiceLine> = {}

/**
 * NAV_VOICE: the artist saying the Menu's names (his idea, 2026-12-10),
 * heard when a visitor hovers over or moves to a chapter or a world. Keyed
 * by chapter id ('film', 'awakening', … 'becoming') or Chapter II world id
 * ('pastors-son', 'six-years-old', 'music-and-faith', 'by-the-ocean',
 * 'first-stage', 'boy-within'), e.g.
 *   awakening: { src: 'audio/voice/nav/awakening.wav', supplied: '2026-12-11' }
 */
export const NAV_VOICE: Record<string, VoiceLine> = {}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
/** The music map's key (root 0..11, mode) as the brief names it: 'A#-minor'. */
export const keyName = (root: number, mode: string) => `${NAMES[((root % 12) + 12) % 12]}-${mode}`

if (import.meta.env.DEV) {
  ;(window as unknown as { __recordings: unknown }).__recordings = { DUET, VOICE, NAV_VOICE }
}
