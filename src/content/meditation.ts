/**
 * The meditation room (the artist, 2026-12-18): "an extremely immersive experience with beautiful sounds, immersive
 * visuals that include context such as "This is your safe space, close your eyes, let everyone and everything go. Be
 * present and be at peace in this safe space". I want this section to be beyond explanation." Its design and working
 * mockup were approved the same evening ("Approve the meditation room"); the research, the measurements and the
 * mockup's record are in docs/research/research_notes/meditation-room.md. The room is a page of its own,
 * /meditation/ (meditation/index.html, src/meditation/), light enough for a phone: none of the site's 3D stage.
 *
 * Plain data only: vite.config.ts reads this file too (the room's page, and its check against the manifest).
 */
import MUSIC_MAP from './music-map.json' with { type: 'json' }

/** His words, verbatim (2026-12-18), one phrase on each out-breath. Never edited: the screen shows them as he wrote them. */
export const ROOM_LINES = [
  'This is your safe space,',
  'close your eyes,',
  'let everyone and everything go.',
  'Be present and be at peace in this safe space',
] as const

/** All four, as one passage: the page's description and what a shared link carries. */
export const ROOM_WORDS = 'This is your safe space, close your eyes, let everyone and everything go. Be present and be at peace in this safe space.'

/**
 * Her voice saying them, one file per phrase (paths under public/). She is the site's guide, in her approved voice
 * (marin, London, "a little stronger", 2026-12-17), in a meditation's manner: one take of all four phrases (take 5 of
 * five, every word heard back correctly), its ends trimmed and mastered at −18 LUFS, then cut at 0.00–2.94,
 * 3.59–5.30, 5.69–8.93 and 10.15–16.09 s, 96 kbps mono with short fades. These are the files he heard in the approved
 * mockup, unchanged; a new take gets a new name (its hash), as her other lines do.
 */
export const ROOM_VOICE = ['guide/m1-177658f1.mp3', 'guide/m2-994b3246.mp3', 'guide/m3-0feea55a.mp3', 'guide/m4-1cc84e60.mp3'] as const

export interface RoomSong {
  /** Under public/audio/. */
  file: string
  title: string
  artist: string
  /** The site's loudness-matched gain for this song (about −17 LUFS), as the manifest gives it. */
  gain: number
  /** Where its sound begins and where it starts its own fade into silence (s), from docs/qa/music-map.py. */
  head: number
  tail: number
}

const edges = (file: string) => (MUSIC_MAP as Record<string, { head?: number; tail?: number; seconds: number }>)[file]
const song = (file: string, title: string, artist: string, gain: number): RoomSong => ({
  file,
  title,
  artist,
  gain,
  head: edges(file)?.head ?? 0,
  tail: edges(file)?.tail ?? edges(file)?.seconds ?? Infinity,
})

/**
 * The room's music: the three calmest songs on the site, all in A minor and free of a beat (measured, the research
 * notes §1), in this order and then round again, each handing over to the next as the site's own programme does
 * (seven seconds, equal power). 19 minutes together. Credited as the site credits them, under their own names.
 * File, title, artist and gain as content/manifest.ts gives them: the build stops if they no longer agree.
 */
export const ROOM_MUSIC: readonly RoomSong[] = [
  song('mettaverse-regenerative-reset.mp3', 'Regenerative Reset', 'Mettaverse', 0.589),
  song('kjg-shattered-promise.mp3', 'Shattered Promise', 'Kenneth James Gibson', 0.741),
  song('pigdan-our-future.mp3', 'Our Future (Beat Free Mix)', 'Pig&Dan', 0.495),
]
