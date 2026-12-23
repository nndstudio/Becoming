/**
 * BECOMING 2.0 — story content.
 *
 * All copy below is carried over verbatim from Phase 01 (author-approved
 * editorial text). Do not add biographical statements here without author
 * approval. Draft beats in /docs are an archive, not publishable copy.
 *
 * Labels are descriptive, not confirmed artwork titles (see docs/PHASE-01.md).
 */

import chapterII from './chapter-02.json'
import { BREAKING_STEPS } from './breaking'
import { FAITH_STEPS } from './faith'
import { DESIGN_STEPS } from './design'
import { LIFE_STEPS } from './chapter-06'
import { ARIZONA, COLLECTION } from './collection'

export const ART_BASE = import.meta.env.BASE_URL + 'artwork/'

/** Normalised crop rectangle [u0, v0, u1, v1] in image space (top-left origin). */
export type Crop = readonly [number, number, number, number]

export interface Artwork {
  id: string
  file: string
  /** Pixel size of the original file — drives plane aspect before textures load. */
  width: number
  height: number
  alt: string
  /**
   * Region the WebGL surface focuses on. The full, uncropped original is always
   * what the DOM <img> shows (fallback + assistive technology).
   */
  crop: Crop
  /** A cut-out on a transparent ground: hung without a mount, drawn with its own edge. */
  cutout?: boolean
}

const CORE_ARTWORKS = {
  color: {
    id: 'color',
    file: 'vibrant-magenta-cyan-yellow-portrait-flowing-niels-nielsen.jpg',
    width: 960,
    height: 960,
    alt: 'Vibrant magenta, cyan and yellow portrait with flowing hair',
    crop: [0, 0, 1, 1],
  },
  ink: {
    id: 'ink',
    // The flat drawing with its verse, from the artist's own animation
    // (2026-12-10); it replaced the framed-on-a-wall mock-up (ink.webp, kept).
    file: 'black-ink-drawing-face-hair-dissolves-niels-nielsen.webp',
    width: 1316,
    height: 650,
    alt: 'Black ink drawing of a face whose hair dissolves into flowing ink, with the words Exodus 14:14, The Lord will fight for you',
    crop: [0, 0, 1, 1],
  },
  ornament: {
    id: 'ornament',
    file: 'ornamental-heart-shaped-portrait-framed-flowers-niels-nielsen.webp',
    width: 1536,
    height: 1536,
    alt: 'Ornamental heart-shaped portrait framed by flowers and leaves in red, green and gold',
    crop: [0, 0, 1, 1],
  },
  king: {
    id: 'king',
    file: 'poster-style-portrait-jesus-crown-thorns-niels-nielsen.webp',
    width: 1024,
    height: 1535,
    alt: 'Poster-style portrait of Jesus with a crown of thorns beneath the words Jesus is King',
    crop: [0, 0, 1, 1],
  },
  lion: {
    id: 'lion',
    file: 'roaring-lion-purple-gold-black-star-niels-nielsen.webp',
    width: 896,
    height: 1374,
    alt: 'A roaring lion in purple, gold and black, a Star of David hanging from a chain at its chest, cut out on a transparent ground',
    crop: [0, 0, 1, 1],
    cutout: true,
  },
  nirvana: {
    id: 'nirvana',
    file: 'poster-woman-profile-eyes-closed-hair-niels-nielsen.webp',
    width: 1600,
    height: 2400,
    alt: 'Poster of a woman in profile, eyes closed, her hair a cloud of orange, yellow, green and red paint that drips below her, with flocks of folded-paper birds in every colour flying across the black ground',
    crop: [0, 0, 1, 1],
  },
  // Held back from Phase 01 until the artist approved it by name (2026-12-11:
  // "INRI is fine"); hung in Chapter IV, I believe (content/faith.ts).
  inri: {
    id: 'inri',
    file: 'graffiti-style-painting-jesus-cross-gold-niels-nielsen.webp',
    width: 1536,
    height: 1024,
    alt: 'Graffiti-style painting of Jesus on the cross in gold, red and black, a glowing halo over the crown of thorns beneath the sign INRI, the wall around him sprayed with crowns, crosses and the words Save, Jesus, Eternal, Holy and Redeem',
    crop: [0, 0, 1, 1],
  },
} as const satisfies Record<string, Artwork>

/** Every work the stage can hang: the four story works, the collection, the Arizona paintings. */
export const ARTWORKS = { ...CORE_ARTWORKS, ...COLLECTION, ...ARIZONA }
/**
 * Works held back from the gallery until a clean file is supplied. n09 (the
 * cracked skull with the flame): the site's web copy carries cut-out damage
 * (grey blocks, white squares and coloured specks around every shape), which
 * read as pixelation on screen (the artist, 2026-12-10: "it looks
 * pixelated … not looking good").
 */
export const HELD_BACK: readonly string[] = ['n09']
export const COLLECTION_IDS = (Object.keys(COLLECTION) as (keyof typeof COLLECTION)[]).filter((id) => !HELD_BACK.includes(id))
export const ARIZONA_IDS = Object.keys(ARIZONA) as (keyof typeof ARIZONA)[]
/**
 * The collection wall in "Still becoming" hangs in bays of a few works each,
 * one movement per bay, so every work hangs large (the artist's request,
 * 2026-12-10: "enlarge the artwork"): fours, then threes.
 */
/**
 * Still becoming, the gallery (the artist's direction, 2026-12-10: every work
 * fills the screen; glide through it with the mouse, no numbers): one
 * movement for the closing words over the cover work, then the collection
 * side by side, glided through (director/glide.ts).
 */
export const GALLERY = {
  ids: COLLECTION_IDS,
  /** The work under the closing words: two blue eyes above a red sun and a breaking wave. */
  cover: COLLECTION_IDS.indexOf('n26'),
}
export const COLLECTION_BAYS: readonly (keyof typeof COLLECTION)[][] = (() => {
  const n = COLLECTION_IDS.length
  const fours = n - 3 * Math.ceil(n / 4) >= 0 ? (n - 3 * Math.ceil(n / 4)) : 0
  const sizes: number[] = []
  let left = n
  for (let i = 0; left > 0; i++) {
    const s = i < fours ? 4 : Math.min(3, left)
    sizes.push(s)
    left -= s
  }
  let k = 0
  return sizes.map((s) => COLLECTION_IDS.slice(k, (k += s)))
})()

export type ArtworkId = keyof typeof ARTWORKS

/** The palette of one chapter's space. */
export interface Palette {
  /** Clear colour of the scene (what is seen beyond the wall). */
  bg: string
  wallTop: string
  wallBottom: string
  /** Text colour of the DOM layer in this chapter. */
  ink: string
  accent: string
}

/**
 * A chapter is one independent scene in the director's sequence. Order here
 * is the order of the film. Each id maps to a scene in src/gl/scenes/ and a
 * section in App.tsx.
 */
export interface Chapter {
  id: 'film' | 'awakening' | 'prologue' | 'beginning' | 'create' | 'listen' | 'explore' | 'design' | 'believe' | 'breaking' | 'life' | 'becoming'
  /** Short name for the chapter navigation. */
  nav: string
  palette: Palette
  /** How this chapter is touched (shown as a quiet cue; empty = none). */
  interaction: string
  /** Movements within the chapter, stepped through by the director (default 1). */
  beats?: number
}

export const CHAPTERS: readonly Chapter[] = [
  {
    id: 'film',
    nav: 'Opening film',
    palette: { bg: '#0a0a09', wallTop: '#0a0a09', wallBottom: '#0a0a09', ink: '#eee9dc', accent: '#e7137d' },
    interaction: '',
  },
  {
    id: 'awakening',
    nav: 'Awakening',
    palette: { bg: '#e6dece', wallTop: '#f3eee2', wallBottom: '#e3dac8', ink: '#161613', accent: '#e7137d' },
    interaction: 'Move to look around',
  },
  {
    id: 'prologue',
    nav: 'Prologue',
    palette: { bg: '#0d0d0b', wallTop: '#1d1e1a', wallBottom: '#0d0d0b', ink: '#eee9dc', accent: '#f31183' },
    interaction: 'Move to steer through the words',
  },
  {
    id: 'beginning',
    nav: 'The Beginning',
    palette: { bg: '#cbb795', wallTop: '#f1e5cc', wallBottom: '#cdb48d', ink: '#2b2016', accent: '#9a4521' }, // accent deepened from #b0532a to 3.3:1 on its ground (WCAG 1.4.11)
    interaction: 'Scroll for the next passage',
    beats: 26, // six environments, the complete text in passages (content/manifest.ts CHAPTER_II_STEPS)
  },
  {
    id: 'create',
    nav: 'I create',
    palette: { bg: '#0c1238', wallTop: '#1a2768', wallBottom: '#0c1238', ink: '#ffffff', accent: '#f31183' },
    interaction: 'Drag to walk around the work',
    beats: 2, // the colour portrait, then Colorful Nirvana
  },
  {
    id: 'listen',
    nav: 'I listen',
    palette: { bg: '#d4cab7', wallTop: '#ece6da', wallBottom: '#d4cab7', ink: '#191a17', accent: '#3b3a35' },
    interaction: 'Touch the string',
  },
  {
    id: 'explore',
    nav: 'I explore',
    palette: { bg: '#c7d38a', wallTop: '#e5ecb2', wallBottom: '#c2cf84', ink: '#1d2412', accent: '#b3261e' },
    interaction: 'Move the light across the wall',
  },
  {
    id: 'design',
    nav: 'Beyond the Interface',
    // Chapter III (the artist's handoff, 2026-12-11): his life in design, seven scenes (content/design.ts).
    palette: { bg: '#0b0b0a', wallTop: '#151412', wallBottom: '#0b0b0a', ink: '#f1ece0', accent: '#cdb98a' },
    interaction: 'Scroll for the next passage',
    beats: DESIGN_STEPS.length,
  },
  {
    id: 'believe',
    nav: 'I believe',
    palette: { bg: '#0c0705', wallTop: '#2a1a10', wallBottom: '#0c0705', ink: '#f4db9e', accent: '#f2a93b' },
    interaction: 'Scroll for the next passage',
    // IV (the artist's handoff, 2026-12-11): eleven scenes, his complete text in passages (content/faith.ts).
    beats: FAITH_STEPS.length,
  },
  {
    id: 'breaking',
    nav: 'The Breaking',
    // Chapter V (the artist's handoff, 2026-12-10): eight scenes, his complete text in passages (content/breaking.ts).
    palette: { bg: '#07080a', wallTop: '#14161a', wallBottom: '#07080a', ink: '#ece7de', accent: '#b3262c' },
    interaction: 'Scroll for the next passage',
    beats: BREAKING_STEPS.length,
  },
  {
    id: 'life',
    nav: 'The Life I Am Still Becoming',
    // Chapter VI (the artist's story, 2026-12-18; his mockups approved the same day): his text verbatim in
    // content/stories/the-life-i-am-still-becoming.json, in passages (content/chapter-06.ts), over his Sedona
    // films and panorama (gl/scenes/Life.tsx). The desert at dusk; its accent is the sandstone.
    palette: { bg: '#110d0a', wallTop: '#1f1813', wallBottom: '#110d0a', ink: '#efe4d2', accent: '#d9895b' },
    interaction: 'Scroll for the next passage',
    beats: LIFE_STEPS.length,
  },
  {
    id: 'becoming',
    nav: 'Still becoming',
    palette: { bg: '#080807', wallTop: '#161513', wallBottom: '#050504', ink: '#efe9dc', accent: '#e7137d' }, // black, at the artist's request (2026-12-10)
    interaction: 'Swipe or drag to glide through the works',
    beats: 2, // the closing words, then the gallery: every work full screen, glided through (director/glide.ts)
  },
]

export type ChapterId = Chapter['id']
export const CHAPTER_INDEX = Object.fromEntries(CHAPTERS.map((c, i) => [c.id, i])) as Record<ChapterId, number>

/**
 * The opening film. The architecture is complete; the footage is not.
 * Add the artist's own Arizona landscape clips here (place files in
 * public/film/). Never substitute stock or generated footage.
 *
 * - sources: ordered by preference; `media` selects per viewport
 *   (e.g. '(max-width: 700px)' for a portrait cut).
 * - poster: first frame as an image, shown before playback and for reduced motion.
 * - Until sources exist the film chapter is a typographic title sequence and
 *   says so on screen.
 */
export const FILM = {
  sources: [] as { src: string; type: string; media?: string }[],
  poster: null as string | null,
  credit: '',
  /** Length of the opening (seconds), after the gate: five movements, content/manifest.ts OPENING. */
  titleSequence: 24,
}

/**
 * Soundtrack for the audiovisual engine. Must be an original recording or
 * appropriately licensed, and served from this origin (the analyser cannot
 * read cross-origin audio). `cues` maps a chapter to a start time (seconds).
 * Empty until a cleared track is supplied; the Spotify embed below is
 * independent and cannot be analysed.
 */
export const SOUNDTRACK = {
  src: null as string | null,
  title: '',
  credit: '',
  cues: {} as Partial<Record<ChapterId, number>>,
}

/**
 * Chapter II — The Beginning. Author's handoff (docs/chapter-02/), carried
 * verbatim: five movements, each with an on-screen line and its passage of
 * the complete first-person text. Canonical source: chapter-02.json.
 * No media was supplied: the chapter is text-first by design, and must never
 * present atmospheric references as real childhood footage.
 */
export interface Movement {
  id: string
  label: string
  title: string
  line: string
  paragraphs: string[]
}
export const CHAPTER_II = chapterII as {
  id: string
  roman: string
  title: string
  subtitle: string
  author: string
  soundtrack: { artist: string; track: string; mode: string }
  paragraphs: string[]
  movements: Movement[]
}

/** The four works of Phase 01, in story order — copy verbatim. */
export const WORKS = [
  {
    chapter: 'create' as ChapterId,
    art: 'color' as ArtworkId,
    label: 'Color / movement',
    words: 'I create.',
    copy: 'Art gives me another language. Color, movement and sound are ways of expressing things I cannot always put into words.',
  },
  {
    chapter: 'listen' as ChapterId,
    art: 'ink' as ArtworkId,
    label: 'Ink / stillness',
    words: 'I listen.',
    copy: 'There is beauty in the space between things. The silence between guitar notes. The quiet of a line on paper.',
  },
  {
    chapter: 'explore' as ChapterId,
    art: 'ornament' as ArtworkId,
    label: 'Form / identity',
    words: 'I explore.',
    copy: 'I am an artist, a musician and a designer. I want to keep discovering what those disciplines can become together.',
  },
  {
    chapter: 'believe' as ChapterId,
    art: 'king' as ArtworkId,
    label: 'Faith / devotion',
    words: 'I believe.',
    copy: 'My faith in Jesus Christ is part of who I am. It belongs in the story I tell through my work.',
  },
] as const

export const SPOTIFY = {
  title: 'Niels Nielsen on Spotify',
  src: 'https://open.spotify.com/embed/playlist/37i9dQZF1DZ06evO33Sjvj',
  note: 'The music of Niels Nielsen, streamed by Spotify. It plays independently: streaming audio cannot be analysed, so it does not drive the exhibition.',
}

export const STUDIO_URL = 'https://nnart.co'
/** Where a shared keepsake points: the public experience (replace with its own domain when it has one). */
/** The site's own address: becomingnn.com when built for it (VITE_SITE_URL, the DreamHost deploy), else the artifact. */
export const SHARE_URL: string = import.meta.env.VITE_SITE_URL || 'https://claude.ai/artifact/HCA1SJYwAQAR3od2y9MTvF'

/**
 * The welcome (the artist, 2026-12-12: "Welcome to becoming NN - please enjoy
 * your visit and be blessed"; text only, never read by the narrator): over the
 * exhibition's gate and on the editorial edition's first screen.
 */
export const WELCOME = ['Welcome to BECOMING NN.', 'Please enjoy your visit and be blessed.'] as const
