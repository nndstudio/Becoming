/**
 * BECOMING — the cinematic asset manifest.
 *
 * One record of every scene the director can show: what it is made of, how
 * it moves, what it sounds like, and — for each asset — whether it exists.
 * Scenes read their choreography from here; docs/ASSET-MANIFEST.md is written
 * from it (docs/qa/manifest.cjs), so the record and the running site cannot
 * drift apart.
 *
 * Status, strictly:
 *   ready      the file exists in this repository and is shown
 *   proposed   built here from the artist's own material, shown, awaiting the artist's review
 *   missing    the slot exists and is wired; no file has been supplied — nothing stands in for it
 *   reference  named by the artist as a reference only (no rights, never bundled)
 *   withheld   exists, deliberately not shown until the artist approves it
 *
 * No AI-generated, stock or invented footage, imagery or sound is listed as
 * ready, because none exists here. A `missing` video slot means exactly that:
 * the environment is built from light, type and the artist's works until
 * footage is supplied.
 */
import { LIFE } from './life'
import chapterII from './chapter-02.json'
import { ARTWORKS, ARIZONA_IDS, CHAPTERS, COLLECTION_IDS, type ArtworkId, type ChapterId } from './story'
import { PALETTES } from './palettes'
import { BREAKING_ART } from './breaking'
import { DESIGN_ART } from './design'

export type Status = 'ready' | 'proposed' | 'missing' | 'reference' | 'withheld'

export interface MediaSlot {
  src: string | null
  /** A portrait cut for phones, if different. */
  mobile?: string | null
  poster?: string | null
  status: Status
  note: string
  /** On-screen credit and licence, for footage that is not the artist's own. */
  credit?: string
}

export interface Treatment {
  /** What happens around the work, and how the work itself comes to life (content/life.ts). */
  description: string
  status: Status
}

// ---------------------------------------------------------------------------
// The opening: one continuous sequence, five movements (seconds from start).

export interface OpeningMovement {
  id: string
  name: string
  from: number
  to: number
  /** What the frame shows (and what it is made of). */
  picture: string
  /** Typography cue: the HTML card shown in this movement, if any. */
  card: string | null
}

export const OPENING = {
  length: 22,
  movements: [
    { id: 'gate', name: 'The string', from: 0, to: 0.35, picture: 'Black, one string of light. Touching it plucks it and starts the sound and the film.', card: null },
    {
      id: 'entering',
      name: 'You are entering',
      from: 0.35,
      to: 5.6,
      picture: 'One soft flare, then black: sacred geometry (a dial, the Fruit of Life and Metatron\'s cube, a hexagram, the Seed of Life) draws itself line by line in light, designed in code, swelling under a riser; YOU ARE ENTERING, then BECOMING NN letter by letter. Sedona photographs removed at the artist\'s word, 2026-12-12.',
      card: 'You are entering BECOMING NN',
    },
    {
      id: 'montage',
      name: 'Artist. Musician. Designer.',
      from: 5.6,
      to: 12.9,
      picture: "The artist's works full-bleed, cut on synthesised hits (never more than three cuts a second), under the three words, with a riser into black.",
      card: 'Artist. Musician. Designer.',
    },
    {
      id: 'arizona',
      name: 'Arizona',
      from: 12.9,
      to: 16.1,
      picture: "Two of the artist's Arizona paintings, alive, under the line An interactive autobiography.",
      card: 'An interactive autobiography',
    },
    { id: 'title', name: 'BECOMING', from: 16.1, to: 22, picture: 'A breath of black, then the living colour portrait; BECOMING slams in letter by letter, then the line; the Awakening follows on the same work.', card: 'BECOMING' },
  ] satisfies OpeningMovement[],
  /** The footage slot: the artist's own Arizona film. */
  footage: {
    src: null,
    mobile: null,
    poster: null,
    status: 'missing',
    note: "The artist's own Arizona footage (the artist was gathering clips, 2026-12-10). The cold open is sacred geometry now (2026-12-12); where his clips would go is his call.",
  } satisfies MediaSlot,
  works: ['color', 'az02', 'az03', 'king', 'ink', 'nirvana', 'ornament', 'lion'] as ArtworkId[],
}

/** Which opening movement a time (seconds) falls in. */
export function openingMovement(seconds: number) {
  const m = OPENING.movements
  for (let i = 0; i < m.length; i++) if (seconds < m[i].to) return i
  return m.length - 1
}

// ---------------------------------------------------------------------------
// Chapter II: six environments. The text is the author's (chapter-02.json),
// shown complete, one passage at a time. Each passage is a director beat.

export interface Environment {
  id: string
  /** The environment's name, as the artist gave it in the production directive. */
  name: string
  /** Heading: the approved package title, or a verbatim phrase of the text. */
  title: string
  titleSource: 'package' | 'excerpt'
  /** Opening line for the environment's first card (package line), if any. */
  line: string | null
  /** Paragraph indices of chapter-02.json, grouped into passages (one beat each). */
  passages: number[][]
  /** Visual world: a designed 3D set built in code (gl/sets), staged, never presented as footage. */
  world: string
  /** Typographic register of the passage text. */
  type: 'chapel' | 'bedroom' | 'hymn' | 'shore' | 'stage' | 'echo'
  video: MediaSlot
  ambience: MediaSlot
  /** Package art direction, for whoever supplies footage. */
  direction: string
}

const P = chapterII.movements
const noFootage = (what: string): MediaSlot => ({ src: null, mobile: null, poster: null, status: 'missing', note: `${what} Never substitute stock, generated or reconstructed childhood footage.` })
/** Ambience synthesised in the browser (audio/ambience.ts): no recording, nothing sampled. */
const synth = (what: string): MediaSlot => ({ src: null, status: 'proposed', note: `${what} Synthesised in the browser (audio/ambience.ts); an original recording from the artist would replace it.` })

export const ENVIRONMENTS: Environment[] = [
  {
    id: 'pastors-son',
    name: 'The pastor’s son',
    title: P[0].title,
    titleSource: 'package',
    line: P[0].line,
    passages: [[0], [1], [2]],
    world: 'Resonance, a designed world built in code (gl/sets/Resonance.ts; the artist, 2026-12-10: “a beautiful scene … energetic and calming … like a movie”): six strings of light from a bridge across a glowing sound hole and its rosette, which the visitor plays, over an endless field of strings in depth that vibrate with the music, and drifting dust. Lit as a dark church: shafts of stained-glass colour. The earlier room is kept, unstaged.',
    type: 'chapel',
    video: noFootage('Church interior: the artist’s own footage or photographs, if they exist.'),
    ambience: synth('Room tone of an empty church.'),
    direction: P[0].artDirection,
  },
  {
    id: 'six-years-old',
    name: 'Six years old',
    title: P[1].title,
    titleSource: 'package',
    line: P[1].line,
    passages: [[3], [4], [5], [6, 7]],
    world: 'Resonance, a designed world built in code (gl/sets/Resonance.ts; the artist, 2026-12-10: “a beautiful scene … energetic and calming … like a movie”): six strings of light from a bridge across a glowing sound hole and its rosette, which the visitor plays, over an endless field of strings in depth that vibrate with the music, and drifting dust. Lit as an afternoon room: one warm window beam, dust in it. The earlier room is kept, unstaged.',
    type: 'bedroom',
    video: noFootage('Guitar, strings and wood in a child’s room: authentic or licensed media only.'),
    ambience: synth('An afternoon room: air, distant birds.'),
    direction: P[1].artDirection,
  },
  {
    id: 'music-and-faith',
    name: 'Music and faith',
    title: 'Where two important parts of my life came together',
    titleSource: 'excerpt',
    line: null,
    passages: [[8], [9]],
    world: 'Resonance, a designed world built in code (gl/sets/Resonance.ts; the artist, 2026-12-10: “a beautiful scene … energetic and calming … like a movie”): six strings of light from a bridge across a glowing sound hole and its rosette, which the visitor plays, over an endless field of strings in depth that vibrate with the music, and drifting dust. Lit gold over deep blue, the light falling straight down. The earlier room is kept, unstaged.',
    type: 'hymn',
    video: noFootage('Worship music at his father’s church.'),
    ambience: synth('Church room tone.'),
    direction: 'Church light and guitar together; no reconstructed services or congregations.',
  },
  {
    id: 'by-the-ocean',
    name: 'Somewhere by the ocean',
    title: P[2].title,
    titleSource: 'package',
    line: P[2].line,
    passages: [[10], [11], [12, 13]],
    world: 'Real footage of a beach (the artist’s decision, 2026-12-10): waves breaking under sun glitter, licensed stock, labelled as atmospheric footage, never as the artist’s own beach. The designed shore (gl/sets/Shore.ts) is kept but no longer staged.',
    type: 'shore',
    video: {
      src: 'film/shore-isola-rossa-30.mp4',
      poster: 'film/shore-isola-rossa.jpg',
      status: 'ready',
      credit: 'Atmospheric footage, not the artist’s beach: Isola Rossa, Corsica (2017), by Benoît Prieur, CC0, Wikimedia Commons.',
      note: 'Stock footage chosen with the artist’s approval (2026-12-10, “free licensed stock”). Source: https://commons.wikimedia.org/wiki/File:Plage_d%27Isola_Rossa_-_2017_-_vagues.webm — Benoît Prieur, own work, 13 Jul 2017, CC0 1.0 (public domain dedication). Cut to an 18.5 s seamless loop (1.5 s crossfade), 1280×720 H.264, no audio. Never present it as the artist’s own beach or childhood footage.',
    },
    ambience: synth('Surf and wind.'),
    direction: P[2].artDirection,
  },
  {
    id: 'first-stage',
    name: 'The first stage',
    title: P[3].title,
    titleSource: 'package',
    line: P[3].line,
    passages: [[14], [15, 16], [17, 18], [19]],
    world: 'Resonance, a designed world built in code (gl/sets/Resonance.ts; the artist, 2026-12-10: “a beautiful scene … energetic and calming … like a movie”): six strings of light from a bridge across a glowing sound hole and its rosette, which the visitor plays, over an endless field of strings in depth that vibrate with the music, and drifting dust. Lit as a stage: black, one white spot, magenta haze; the strings answer the music hardest here. The earlier room is kept, unstaged.',
    type: 'stage',
    video: noFootage('Stage light and guitar performance — never a fabricated historical concert.'),
    ambience: synth('A hall and a crowd.'),
    direction: P[3].artDirection,
  },
  {
    id: 'boy-within',
    name: 'The boy within',
    title: P[4].title,
    titleSource: 'package',
    line: P[4].line,
    passages: [[20], [21, 22], [23], [24, 25], [26, 27, 28]],
    world: 'Resonance, a designed world built in code (gl/sets/Resonance.ts; the artist, 2026-12-10: “a beautiful scene … energetic and calming … like a movie”): six strings of light from a bridge across a glowing sound hole and its rosette, which the visitor plays, over an endless field of strings in depth that vibrate with the music, and drifting dust. Lit at dusk: violet, and the colours of the colour portrait rising. The earlier room is kept, unstaged.',
    type: 'echo',
    video: noFootage('Intimate guitar detail and stillness.'),
    ambience: synth('Dusk: crickets, quiet room tone.'),
    direction: P[4].artDirection,
  },
]

/** One beat of Chapter II: an environment's opening card, or a passage of text. */
export interface Step {
  env: number
  /** -1 for the environment's opening card (title and line). */
  passage: number
  paragraphs: number[]
}

export const CHAPTER_II_STEPS: Step[] = ENVIRONMENTS.flatMap((e, env) => [
  ...(e.line ? [{ env, passage: -1, paragraphs: [] as number[] }] : []),
  ...e.passages.map((paragraphs, passage) => ({ env, passage, paragraphs })),
])

/** The first beat of each environment. */
export const ENVIRONMENT_STARTS = ENVIRONMENTS.map((_, env) => CHAPTER_II_STEPS.findIndex((s) => s.env === env))

/** Reading time for a step at a calm pace (~170 words a minute), in seconds. */
export function readingTime(step: Step) {
  if (step.passage < 0) return 7
  const words = step.paragraphs.reduce((n, i) => n + chapterII.paragraphs[i].split(/\s+/).length, 0)
  return Math.max(6, 3 + words / 2.8)
}

// Every paragraph appears exactly once, in order: the complete text.
if (import.meta.env.DEV) {
  const all = CHAPTER_II_STEPS.flatMap((s) => s.paragraphs)
  if (CHAPTER_II_STEPS.length !== (CHAPTERS.find((c) => c.id === 'beginning')?.beats ?? 0)) console.error('CHAPTERS.beginning.beats must equal CHAPTER_II_STEPS.length', CHAPTER_II_STEPS.length)
  if (all.length !== chapterII.paragraphs.length || all.some((p, i) => p !== i)) console.error('Chapter II steps do not cover the text in order', all)
}

// ---------------------------------------------------------------------------
// Every work: where it hangs and how it lives. Every work comes to life (the
// artist's direction, 2026-12-09) from its own pixels only.

const STORY_TREATMENT: Partial<Record<ArtworkId, Treatment>> = {
  color: {
    description: 'Opening: emerges from the pigment of the last desert painting and stands in a light of its own magenta and yellow. Awakening: hung alone; the room turns with the visitor’s gaze. I create: walk around it.',
    status: 'proposed',
  },
  ink: { description: 'I listen: a single string across the room, sounding when touched; the room answers the sound.', status: 'proposed' },
  ornament: { description: 'I explore: a raking light the visitor moves reveals a pattern engraved in the wall.', status: 'proposed' },
  king: {
    description: 'I believe — alive, at the artist’s request: the figure in the oval breathes and leans towards the visitor, the halo’s rays turn behind the head, the sunburst at the foot turns the other way, a glint crosses the lettering, the stars catch the light; a shaft of light from above gathers while the visitor stays. Only the poster’s own pixels; still in reduced motion.',
    status: 'proposed',
  },
  nirvana: { description: 'I create: Colorful Nirvana hangs to the left of the colour portrait, at the same height, in the same room (supplied by the artist 2026-12-10).', status: 'proposed' },
  lion: { description: 'I believe: a cut-out hung without a mount beside Jesus is King, in the same shaft of light (placed at the artist’s request).', status: 'proposed' },
}

export function treatmentOf(id: ArtworkId): Treatment {
  const base = placementOf(id)
  const life = LIFE[id]
  if (!life || id === 'king') return base
  return { ...base, description: `${base.description} Alive (its own pixels only; still in reduced motion): ${life.note}` }
}

function placementOf(id: ArtworkId): Treatment {
  const story = STORY_TREATMENT[id]
  if (story) return story
  const p = PALETTES[id]
  if ((ARIZONA_IDS as string[]).includes(id))
    return { description: `Opening: hung in the dark as dawn comes up in its own ${p.colors[0]} / ${p.colors[1]}; the last of the three flows into the colour portrait as pigment.`, status: 'proposed' }
  return {
    description: `Collection wall: chosen, its light pool takes the work’s own colours (${p.colors[0]}, ${p.colors[1]}) from the side its light comes from, breathing slowly; in the viewer, the room takes the same colours.`,
    status: 'proposed',
  }
}

// ---------------------------------------------------------------------------
// Scenes: one per chapter, in the director's order.

/** A scene's music: a track by Niels Nielsen or a guest artist, played only when supplied and cleared by the artist. */
export interface MusicSlot extends MediaSlot {
  artist: string
  title: string
  /** Where in the track the scene starts (seconds). */
  from: number
  /** Keep the track running past the scene's end (the next scene's music crossfades in). */
  loop: boolean
  /** Playback gain, so every track sits at the same loudness (about −17 LUFS). */
  gain: number
  /** The release's full artist line, shown only in the DJ player (the artist's request, 2026-12-10). */
  dj?: string
  /** A rights line the artist asked for, shown under the title (DJ player) and in the credits. */
  credit?: string
}

/** Every track is credited to the artist by name (the artist's request, 2026-12-10: Niels Nielsen everywhere, never Kazukii). */
const ARTIST = 'Niels Nielsen'
/** The artist's own track, the only one supplied so far (2026-12-09). */
const RYTHM_CORE_TRAP: MusicSlot = {
  src: 'audio/kazukii-rythm-core-trap.mp4',
  status: 'ready',
  artist: ARTIST,
  title: 'Rythm core trap',
  from: 0,
  loop: true,
  gain: 0.708, // −3 dB: measured −14.0 LUFS, true peak +0.7 dBTP → about −17 LUFS, −2.3 dBTP
  note: 'The artist’s own track (Launchpad export, 6 Aug 2026, 2:52; supplied 2026-12-09 for the opening, artist confirmed ownership). Audio stream copied from the upload unchanged (AAC 44.1 kHz stereo, audio-only MP4). Title as the file names it, pending confirmation.',
}
/** The artist's own track, supplied 2026-12-10 ("use all 3"); for the engraved ornament and the faith room. */
const MIDDLE_EASTERN_MIX: MusicSlot = {
  src: 'audio/kazukii-middle-eastern-mix.mp4',
  status: 'ready',
  artist: ARTIST,
  title: 'Middle Eastern mix (take 1)',
  from: 0,
  loop: true,
  gain: 1.122, // +1 dB: measured −18.0 LUFS, true peak −1.4 dBTP → about −17 LUFS, −0.4 dBTP
  note: 'The artist’s own track (m4a, 13 Sep 2022, 3:24, AAC 128 kb/s; supplied 2026-12-10, artist confirmed). Audio stream copied unchanged into an audio-only MP4. Title as the file names it, pending confirmation.',
}
/** The artist's own track, supplied 2026-12-10 with Colorful Nirvana; for I create and I listen. */
const DEEP_MOTION: MusicSlot = {
  src: 'audio/kazukii-deep-motion.mp4',
  status: 'ready',
  artist: ARTIST,
  title: 'Deep Motion',
  from: 0,
  loop: true,
  gain: 0.582, // −4.7 dB: measured −12.3 LUFS, true peak +2.2 dBTP → about −17 LUFS, −2.5 dBTP
  note: 'The artist’s own track (m4a, 8 Dec 2021, 3:14, AAC 130 kb/s; supplied 2026-12-10). Audio stream copied unchanged into an audio-only MP4. Title as the file names it.',
}
/** The artist's own track (WAV, 5 May 2021, 2:46; supplied 2026-12-10). For the first stage: slow, cinematic, from near silence to full. */
const DYSTOPIAN_SOUNDTRACK: MusicSlot = {
  src: 'audio/kazukii-dystopian-soundtrack.mp4',
  status: 'ready',
  artist: ARTIST,
  title: 'Dystopian Soundtrack',
  from: 0,
  loop: true,
  gain: 1, // encoded from the WAV at −3.9 dB: measured −13.1 LUFS, +0.3 dBTP → −17.1 LUFS, −1.3 dBTP
  note: 'The artist’s own track (WAV 16-bit/44.1 kHz, 5 May 2021, 2:46; supplied 2026-12-10). Encoded once to AAC 192 kb/s at −3.9 dB for the web; the WAV is not served.',
}
/** The artist's own track (BandLab video export by nndesign, 2 Nov 2023, 4:14; supplied 2026-12-10). For the shore: warm, a steady groove. */
const MIXDOWN_FINAL: MusicSlot = {
  src: 'audio/kazukii-mixdown-final.mp4',
  status: 'ready',
  artist: ARTIST,
  title: 'mixdown – final',
  from: 0,
  loop: true,
  gain: 0.785, // −2.1 dB: measured −14.9 LUFS, +0.2 dBTP → about −17 LUFS, −1.9 dBTP
  note: 'The artist’s own track (BandLab export “mixdown-final-video”, 2023, 4:14). Audio stream copied unchanged; the cover-art picture is not used. Title as the file names it, pending the artist’s title.',
}
/** The artist's own track (WAV, "DJ Set", 5 Apr 2022, 2:47; supplied 2026-12-10). Warm, unhurried (about 92 bpm): for the Awakening and the Prologue, after the mellow opening. */
const DJ_SET: MusicSlot = {
  src: 'audio/kazukii-dj-set.mp4',
  status: 'ready',
  artist: ARTIST,
  title: 'DJ Set',
  from: 0,
  loop: true,
  gain: 1, // encoded from the WAV at −3.3 dB: measured −14.0 LUFS, +0.2 dBTP → −17.4 LUFS, −2.6 dBTP
  note: 'The artist’s own track (WAV 16-bit/44.1 kHz, “DJ Set 4/5/22”, 2:47; supplied 2026-12-10). Encoded once to AAC 192 kb/s at −3.3 dB for the web; the WAV is not served. Title as the file names it, pending the artist’s title.',
}
/** The artist's own track (m4a, "Future Visions", 16 Jul 2021, 1:56; supplied 2026-12-10). For Still becoming, the motion gallery: the work still to come. */
const FUTURE_VISIONS: MusicSlot = {
  src: 'audio/kazukii-future-visions.mp4',
  status: 'ready',
  artist: ARTIST,
  title: 'Future Visions',
  from: 0,
  loop: true,
  gain: 0.861, // −1.3 dB: measured −15.7 LUFS, true peak +0.2 dBTP → about −17 LUFS, −1.1 dBTP
  note: 'The artist’s own track (m4a, 16 Jul 2021, 1:56, AAC 128 kb/s; supplied 2026-12-10). Audio stream copied unchanged into an audio-only MP4. Title as the file names it.',
}
/** The faith sections take the most mellow track (the artist's request, 2026-12-10). */
/**
 * The Kazukii library (supplied 2026-12-10; the artist confirmed the rights to
 * stream all four in full, collaborations and label releases included). On
 * the site each is credited to Niels Nielsen with the co-artists; the release's
 * artist line (with Kazukii) appears only in the DJ player (the artist's
 * request, 2026-12-10). MP3 streams copied unchanged, cover art and tags
 * removed; gain to about −17 LUFS (measured with ffmpeg ebur128).
 */
const KAZUKII = (o: { file: string; title: string; artist: string; dj: string; gain: number; note: string }): MusicSlot => ({
  src: `audio/${o.file}`,
  status: 'ready',
  artist: o.artist,
  dj: o.dj,
  title: o.title,
  from: 0,
  loop: true,
  gain: o.gain,
  note: o.note,
})
const I_TRIED = KAZUKII({ file: 'kazukii-i-tried.mp3', title: 'I Tried', artist: 'Niels Nielsen with CloudNone', dj: 'Kazukii & CloudNone', gain: 0.462, note: 'LOST TAPES (2025-11-07), ambient, 72 BPM, 3:16. Measured −10.3 LUFS, peak +0.2 dBFS; −6.7 dB.' })
const HAUNTED = KAZUKII({ file: 'kazukii-haunted.mp3', title: 'haunted', artist: 'Niels Nielsen with Øneheart', dj: 'Kazukii & Øneheart', gain: 0.537, note: 'Monstercat single (2023-09-19), electronica, 99 BPM, 2:14. Measured −11.6 LUFS, peak −0.1 dBFS; −5.4 dB.' })
const RESTLESS = KAZUKII({ file: 'kazukii-restless.mp3', title: 'restless', artist: 'Niels Nielsen with Øneheart', dj: 'Kazukii & Øneheart', gain: 0.617, note: 'Monstercat (2023-12-15), electronica, 143 BPM, 2:38. Measured −12.8 LUFS, peak +0.3 dBFS; −4.2 dB.' })
const DRIFTING = KAZUKII({ file: 'kazukii-drifting.mp3', title: 'Drifting', artist: 'Niels Nielsen with Direct and CloudNone', dj: 'Direct, Kazukii & CloudNone', gain: 0.359, note: 'Single via DistroKid (2024-06-21), house, 132 BPM, 3:46. Measured −8.1 LUFS, peak +2.5 dBFS (as released); −8.9 dB.' })
const WANT_ME_TO = KAZUKII({ file: 'kazukii-want-me-to.mp3', title: 'Want Me To', artist: 'Niels Nielsen', dj: 'Kazukii', gain: 0.741, note: 'Supplied by the artist 2026-12-11 (2026), 3:53; A major, about 141 BPM. Measured −14.4 LUFS, peak −0.2 dBFS; −2.6 dB.' })
const TIME_WE_LOST = KAZUKII({ file: 'kazukii-time-we-lost.mp3', title: 'Time We Lost', artist: 'Niels Nielsen', dj: 'Kazukii', gain: 0.507, note: 'Supplied by the artist 2026-12-11 (2017), 4:00; A♯ minor, about 133 BPM. Measured −11.1 LUFS, peak +0.4 dBFS; −5.9 dB. The navigation\'s music (the artist: "use collapse or time we lost for the main navigation music page").' })
const COLLAPSE = KAZUKII({ file: 'kazukii-collapse.mp3', title: 'Collapse', artist: 'Niels Nielsen', dj: 'Kazukii', gain: 0.462, note: 'Supplied by the artist 2026-12-11 (2026), 3:33; F major, about 130 BPM. Measured −10.3 LUFS, peak +1.4 dBFS (as released); −6.7 dB. His direction for Chapter V: it opens The Breaking.' })
/**
 * Tracks by other artists (the artist supplied them, 2026-12-10, and
 * confirmed permission to stream them on the site). Credited to their own
 * artists everywhere, never to Niels Nielsen; MP3 streams copied unchanged,
 * tags and cover art removed; gain to about −17 LUFS (ffmpeg ebur128).
 */
const GUEST = (o: { file: string; title: string; artist: string; gain: number; note: string }): MusicSlot => ({
  src: `audio/${o.file}`,
  status: 'ready',
  artist: o.artist,
  dj: o.artist,
  title: o.title,
  from: 0,
  loop: true,
  gain: o.gain,
  note: o.note,
})
const SHATTERED_PROMISE = GUEST({ file: 'kjg-shattered-promise.mp3', title: 'Shattered Promise', artist: 'Kenneth James Gibson', gain: 0.741, note: 'Kompakt, Pop Ambient 2027 (2026-12-04), ambient, 4:50; A minor, almost no beat, a slow build. Measured −14.4 LUFS, peak −1.0 dBFS; −2.6 dB.' })
const THROUGH_THE_FIELDS = GUEST({ file: 'oneheart-through-the-fields.mp3', title: 'through the fields', artist: 'Øneheart', gain: 0.767, note: 'find yourself (2026-05-22), ambient, 1:52; A♯ minor, 90 BPM, the darkest of the library. Measured −14.7 LUFS, peak −0.1 dBFS; −2.3 dB.' })
const BUBBLY = GUEST({ file: 'cloudnone-bubbly.mp3', title: 'Bubbly', artist: 'CloudNone', gain: 0.351, note: 'Dream Running, LOST TAPES (2025-11-07), electronica, 1:58; F major, 130 BPM, the brightest of the library, building. Measured −7.9 LUFS, peak +1.2 dBFS; −9.1 dB.' })
// Supplied 2026-12-11, permission to stream confirmed by the artist ("Yes I do").
const CALM_ROADS = GUEST({ file: 'cloudnone-calm-roads.mp3', title: 'calm roads', artist: 'CloudNone', gain: 0.331, note: 'LOST TAPES (2025-11-07), electronica, 1:31; F minor, 128 BPM, a clear pulse. Measured −7.4 LUFS, peak +0.2 dBFS; −9.6 dB.' })
const SEVILLA = GUEST({ file: 'cloudnone-sevilla.mp3', title: 'Sevilla (Demo 01)', artist: 'CloudNone', gain: 0.407, note: 'LOST TAPES (2025-11-07), electronica, 3:26; G♯ major, about 141 BPM. Measured −9.2 LUFS, peak +0.1 dBFS; −7.8 dB.' })
const JUST_A_MEMORY = GUEST({ file: 'cloudnone-just-a-memory.mp3', title: 'JustAMemory', artist: 'CloudNone', gain: 0.299, note: 'LOST TAPES (2025-11-07), electronica, 1:15; A♯ major, 128 BPM. Measured −6.5 LUFS, peak +0.3 dBFS; −10.5 dB.' })
const FEEL_SOMETHING = GUEST({ file: 'cloudnone-feel-something.mp3', title: 'Feel Something', artist: 'CloudNone', gain: 0.288, note: 'LOST TAPES (2025-11-07), UK garage / bassline, 2:22; A♯ minor, 130 BPM. Measured −6.2 LUFS, peak +0.6 dBFS; −10.8 dB.' })
const OUR_FUTURE = GUEST({ file: 'pigdan-our-future.mp3', title: 'Our Future (Beat Free Mix)', artist: 'Pig&Dan', gain: 0.495, note: 'Bedrock Records, Quattro IV - Soundscape (2026-12-04), 4:48; A minor, beat free (tagged 143 BPM). Measured −10.9 LUFS, peak −0.2 dBFS; −6.1 dB. The artist meant this track by "our future beat mix" (2026-12-11: "yes switch it").' })
// Supplied 2026-12-12 from the artist's purchase of Light Forms; permission to stream confirmed by the artist ("Yes").
const REGENERATIVE_RESET = GUEST({ file: 'mettaverse-regenerative-reset.mp3', title: 'Regenerative Reset', artist: 'Mettaverse', gain: 0.589, note: 'Light Forms (2020), track 4, ambient, 9:36; A minor, beat free. Measured −12.4 LUFS, peak −0.2 dBFS; −4.6 dB. In I believe and The Breaking (the artist, 2026-12-12: "add this track to i believe and the breaking").' })
const ANOTHER_NIGHT = GUEST({ file: 'cloudnone-another-night.mp3', title: 'another night in bed alone', artist: 'CloudNone', gain: 0.302, note: 'Dream Running, LOST TAPES (2025-11-07), electronica, 1:00; A major, 126 BPM, warm and level. Measured −6.6 LUFS, peak +0.4 dBFS; −10.4 dB.' })

/**
 * Chapter V keeps to the mellow songs (the artist, 2026-12-10: "use kazukii
 * mellow tracks"; then of the new tracks, "decide which should flow well into
 * the new story"): by measurement the darkest and slowest, minor keys and a
 * weak pulse, opening on Shattered Promise.
 */
/** The navigator after the opening (the artist, 2026-12-11: "Haunted for the music"). */
export const NAV_MUSIC = TIME_WE_LOST
// Regenerative Reset first (the artist, 2026-12-12: the chapter opens on it), then Collapse (his direction,
// 2026-12-11) and the songs in key order: Am → F → Dm (its relative) → Am → G → B♭m.
export const BREAKING_MUSIC = [REGENERATIVE_RESET, COLLAPSE, HAUNTED, SHATTERED_PROMISE, I_TRIED, THROUGH_THE_FIELDS]

/**
 * The entrance (the artist, 2026-12-10: "Use this track when they enter the
 * site"): his own recording "Indie grooves" (m4a from 18 Apr 2024, 6:04 AM,
 * as the file names it; 4:38, AAC 125 kb/s, supplied 2026-12-10). Stream
 * copied unchanged into an audio-only MP4, tags removed. Measured −17.7 LUFS,
 * true peak −0.1 dBTP: already at the library's level, so no gain. C major,
 * about 152 BPM (docs/qa/music-map.py).
 */
export const INDIE_GROOVES: MusicSlot = {
  src: 'audio/niels-indie-grooves.mp4',
  status: 'ready',
  artist: ARTIST,
  title: 'Indie grooves',
  // The artist, 2026-12-10: "that's me so please add niels nielsen - Original soundtrack - copyright@2027 niels nielsen".
  dj: 'Niels Nielsen · Original soundtrack · © 2027 Niels Nielsen',
  credit: 'Original soundtrack · © 2027 Niels Nielsen',
  from: 0,
  loop: true,
  gain: 1,
  note: 'The artist’s own recording (m4a, 18 Apr 2024, 4:38; supplied 2026-12-10), the song a visitor enters to. Title as the file names it. Measured −17.7 LUFS, true peak −0.1 dBTP; no gain.',
}

/**
 * Every track the artist has supplied, in the DJ's running order (audio/dj.ts):
 * from the most mellow to the most driving, by measurement.
 */
/** What plays, in the scenes and the DJ player: only the Kazukii library (the artist, 2026-12-10: "only use these songs for now"). */
// Ordered by key (the artist, 2026-12-11: "make sure all of the songs blend
// together"), each song beside one in the same key, its relative or a fifth
// away (Camelot wheel, from music-map.json): C 8B → G 9B → C 8B → Am 8A → Dm 7A
// → Am → Am → F 7B → F 7B (Collapse) → B♭ 6B → A♭ 4B → Fm 4A → B♭m 3A → B♭m → B♭m (Time We Lost) → B♭m, then A 11B →
// A → round to C. The three leaps that remain (B♭→A♭, B♭m→A, A→C) are
// bridged by the bass swap (audio/engine.ts).
export const TRACKS: readonly MusicSlot[] = [INDIE_GROOVES, I_TRIED, RESTLESS, SHATTERED_PROMISE, REGENERATIVE_RESET, HAUNTED, OUR_FUTURE, FUTURE_VISIONS, BUBBLY, COLLAPSE, JUST_A_MEMORY, SEVILLA, CALM_ROADS, FEEL_SOMETHING, DRIFTING, TIME_WE_LOST, THROUGH_THE_FIELDS, ANOTHER_NIGHT, WANT_ME_TO]
/**
 * Chapter III's design chapter: Kazukii "Pull" is the artist's creative
 * direction (2026-12-11), not yet supplied. Missing, so nothing stands in:
 * the programme carries on from the song before it.
 */
const PULL: MusicSlot = {
  src: null,
  mobile: null,
  poster: null,
  status: 'missing',
  artist: ARTIST,
  title: 'Pull',
  from: 0,
  loop: true,
  gain: 1,
  note: 'Creative direction for Beyond the Interface (the artist, 2026-12-11). Plays only when the file is supplied and the rights confirmed.',
}
/** The gallery opens on Our Future (the artist: "our future beat mix … for the gallery"; 2026-12-11: "yes switch it"), then the bright, driving songs carry on. */
export const GALLERY_MUSIC = [OUR_FUTURE, FUTURE_VISIONS, BUBBLY, DRIFTING]
/** I believe (the artist, 2026-12-11: "our future can be added to I believe"): opening on Mettaverse's Regenerative Reset (the artist, 2026-12-12), then Our Future and the calm songs, all in neighbouring keys (Am → Am → G → Am, ambient). "You Found Me" stays his direction until supplied. */
export const FAITH_MUSIC = [REGENERATIVE_RESET, OUR_FUTURE, I_TRIED, SHATTERED_PROMISE]
/** The artist's earlier tracks: kept on record, not played until the artist asks. Their files wait in archive/audio/ (outside public/, so the site does not ship 23 MB nobody hears); move one back to public/audio/ to play it again. */
export const RETIRED_TRACKS: readonly MusicSlot[] = [MIXDOWN_FINAL, DJ_SET, DEEP_MOTION, MIDDLE_EASTERN_MIX, DYSTOPIAN_SOUNDTRACK, RYTHM_CORE_TRAP]

export interface SceneRecord {
  id: ChapterId
  music: MusicSlot
  works: ArtworkId[]
  video: MediaSlot
  ambience: MediaSlot
  camera: string
  typography: string
  transition: { duration: number; reduced: number; kind: string }
  /** Chapters whose assets are warmed when this one is on screen. */
  preload: ChapterId[]
}

const T = { duration: 2.6, reduced: 0.55, kind: 'Ink: the next scene spreads from where the visitor acted, with a camera move.' }

export const SCENES: Record<ChapterId, SceneRecord> = {
  film: {
    id: 'film',
    // The artist's direction (2026-12-10): the mellow track opens the intro.
    music: { ...INDIE_GROOVES, note: 'The opening: the song a visitor enters to (the artist, 2026-12-10: "Use this track when they enter the site"). ' + INDIE_GROOVES.note },
    works: OPENING.works,
    video: OPENING.footage,
    ambience: synth('Desert wind under the cold open, then the gallery hush.'),
    camera: 'Full-bleed cuts with a slow push on each; no push, weave or grain in reduced motion.',
    typography: 'Slam words on the hits: NIELS NIELSEN, ARTIST. MUSICIAN. DESIGNER., then BECOMING letter by letter.',
    transition: T,
    preload: ['awakening'],
  },
  awakening: {
    id: 'awakening',
    music: { ...HAUNTED, note: 'The Awakening and the Prologue share haunted, after the mellow opening (2026-12-10). ' + HAUNTED.note },
    works: ['color'],
    video: noFootage('None planned.'),
    ambience: synth('A gallery hush.'),
    camera: 'Rest, with parallax that follows the visitor.',
    typography: 'A masked display title; a single line of intro.',
    transition: T,
    preload: ['prologue', 'beginning'],
  },
  prologue: {
    id: 'prologue',
    music: HAUNTED,
    works: [],
    video: noFootage('None planned.'),
    ambience: synth('A gallery hush.'),
    camera: 'Steered by the visitor through dimensional words.',
    typography: 'Words set in space.',
    transition: T,
    preload: ['beginning'],
  },
  beginning: {
    id: 'beginning',
    music: HAUNTED,
    works: [],
    video: noFootage('Per environment — see ENVIRONMENTS.'),
    ambience: synth('Per environment — see ENVIRONMENTS.'),
    camera: 'Per environment: a camera move inside one room, never a cut.',
    typography: 'Per environment: chapel, bedroom, hymn, shore, stage, echo.',
    transition: T,
    preload: ['create'],
  },
  create: { id: 'create', music: BUBBLY, works: ['color', 'nirvana'], video: noFootage('None planned.'), ambience: synth('A gallery hush.'), camera: 'Orbit around the work by drag.', typography: 'Editorial copy beside the work.', transition: T, preload: ['listen'] },
  listen: { id: 'listen', music: ANOTHER_NIGHT, works: ['ink'], video: noFootage('None planned.'), ambience: synth('A gallery hush.'), camera: 'Rest.', typography: 'Editorial copy beside the work.', transition: T, preload: ['explore'] },
  explore: { id: 'explore', music: DRIFTING, works: ['ornament'], video: noFootage('None planned.'), ambience: synth('A gallery hush.'), camera: 'Rest; the light moves, not the camera.', typography: 'Editorial copy beside the work.', transition: T, preload: ['design'] },
  design: {
    id: 'design',
    // "Pull" is coming; until then one of his new songs (the artist, 2026-12-11: "use the new songs I've sent you for now").
    music: PULL.status === 'ready' ? PULL : SEVILLA,
    works: DESIGN_ART,
    video: noFootage('A world of code (gl/code/world.ts) that draws his own designs from his portfolio, and answers the hand; no employer or government design files.'),
    ambience: synth('None: the music carries the chapter.'),
    camera: 'Rest; the world moves: his Lexus circuit driven, the Pirates site entered, his kiosk’s rings flown through, his emblem turning in depth.',
    typography: 'His signatures in monumental Anton, one line gold; his words in Bodoni; the interface demonstrations in Space Grotesk; NN DESIGN. in Archivo Black.',
    transition: T,
    preload: ['believe'],
  },
  believe: { id: 'believe', music: REGENERATIVE_RESET, works: ['king', 'lion'], video: noFootage('None planned.'), ambience: synth('A gallery hush.'), camera: 'A slow rise while the visitor stays.', typography: 'Editorial copy beside the work.', transition: T, preload: ['breaking'] },
  breaking: {
    id: 'breaking',
    // Chapter V's music: Regenerative Reset (the artist, 2026-12-12: open both chapters on it), then Collapse and the mellow songs (BREAKING_MUSIC).
    music: { ...REGENERATIVE_RESET, note: 'Chapter V opens on Mettaverse\'s Regenerative Reset (the artist, 2026-12-12), then Collapse (his direction, supplied 2026-12-11), keeping to the mellow songs (BREAKING_MUSIC). You Found Me (Kazukii) remains the artist’s direction, not yet supplied. ' + REGENERATIVE_RESET.note },
    works: BREAKING_ART,
    video: noFootage('Eight scenes designed in code (gl/sets/Breaking.ts): symbolic, never documentary.'),
    ambience: synth('Sparse: the music steps back in the treatment and the quiet presence, and holds a silence before the light.'),
    camera: 'Per scene: travel through the desert, stillness in the treatment room, depth through the body, the world passing the still figure.',
    typography: 'His signature typography per scene (Anton, Archivo Black, Bodoni Moda), his narrative in passages (Chipno).',
    transition: T,
    preload: ['life', 'becoming'],
  },
  life: {
    id: 'life',
    // Chapter VI's music: his own Want Me To (the artist approved, 2026-12-18): the one song of his that no chapter or world opened on.
    music: { ...WANT_ME_TO, note: 'Chapter VI opens on his Want Me To (approved 2026-12-18 with the chapter’s mockups), then the programme carries on. ' + WANT_ME_TO.note },
    works: [],
    video: {
      src: 'stories/the-life-i-am-still-becoming/bell-rock-1080.mp4',
      mobile: 'stories/the-life-i-am-still-becoming/bell-rock-720.mp4',
      poster: 'stories/the-life-i-am-still-becoming/bell-rock-poster-1920.webp',
      status: 'ready',
      credit: 'Footage of Sedona, Arizona (Bell Rock; the red rock country) and of woven lamps at night, licensed through Envato Elements.',
      note: 'Two aerial films sent by the artist, 2026-12-18, for this story (Bell Rock; the red rock formations), each a seamless silent loop at 1080p and 720p with its poster (docs/qa/story-media.py), and his panorama of Sedona at golden hour for the close; then, for four of his sections (the mockup approved 2026-12-18), a film of woven lamps at night (The things I don’t always talk about; its loop begins at the approved frame) and three photographs (a studio at night, its TV switched off by a plain edit; a white boxer; an open Bible). Behind his words full screen (gl/scenes/Life.tsx). The films under his Envato Elements licence, the panorama and the photographs under his licence, as he sent them (his word, 2026-12-18: "everything is under my license don’t need to ask"); licence record docs/licences/story-the-life-i-am-still-becoming.md. Never presented as his own filming.',
    },
    ambience: synth('None: the music carries the chapter.'),
    camera: 'At rest: the films carry the motion, the photographs and the films alike breathing slowly; each section on its own frame of them, through the ink veil.',
    typography: 'The Breaking’s opening and passages (Anton title, Chipno paragraphs, Bodoni statements) and I believe’s section cards (his number drawn in light, his heading in Bodoni italic).',
    transition: T,
    preload: ['becoming'],
  },
  becoming: {
    id: 'becoming',
    music: OUR_FUTURE,
    works: ['color', 'ink', 'ornament', 'king', ...COLLECTION_IDS],
    video: noFootage('None planned.'),
    ambience: synth('A gallery hush.'),
    camera: 'The story works, then a sideways walk along four bays of the collection.',
    typography: 'A closing line; quiet captions in the viewer.',
    transition: T,
    preload: [],
  },
}

/** The soundtrack slot (the engine plays only this, when supplied and cleared). */
export const MUSIC = {
  reference: { artist: chapterII.soundtrack.artist, track: chapterII.soundtrack.track, status: 'reference' as Status, note: 'Reference only until sync rights and a master are supplied. The Spotify embed is independent and never analysed.' },
}

/** Chapter II environments with their own track (by ENVIRONMENTS id); the rest carry on the one before. */
const ENV_MUSIC: Partial<Record<string, MusicSlot>> = {
  'pastors-son': I_TRIED,
  'music-and-faith': I_TRIED,
  'by-the-ocean': DRIFTING,
  'first-stage': RESTLESS,
}

/** The song a section asks for (null: none supplied yet); the engine hands over to it on arrival. */
export const sceneMusic = (index: number, beat = 0) => {
  const id = CHAPTERS[index]?.id
  // A Chapter II world without its own track carries on the song of the world before it.
  let music = SCENES[id]?.music
  if (id === 'beginning') {
    for (let e = CHAPTER_II_STEPS[beat]?.env ?? 0; e >= 0; e--) {
      const own = ENV_MUSIC[ENVIRONMENTS[e].id]
      if (own) { music = own; break }
    }
  }
  return music?.src && music.status === 'ready' ? music : null
}

// inri.webp was held back from Phase 01 until the artist approved it by name (2026-12-11: "INRI is fine").
export const WITHHELD: { file: string; note: string; status: Status }[] = []

/** Images a scene needs, for warming the cache ahead of a transition. */
export function imagesOf(id: ChapterId) {
  return SCENES[id].works.map((w) => ARTWORKS[w].file)
}

export const CHAPTER_IDS = CHAPTERS.map((c) => c.id)

if (import.meta.env.DEV) {
  ;(window as unknown as { __manifest: unknown }).__manifest = { OPENING, ENVIRONMENTS, CHAPTER_II_STEPS, SCENES, MUSIC, WITHHELD, treatments: Object.fromEntries(Object.keys(ARTWORKS).map((id) => [id, treatmentOf(id as ArtworkId)])) }
}
