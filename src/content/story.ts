/**
 * BECOMING 2.0 — story content.
 *
 * All copy below is carried over verbatim from Phase 01 (author-approved
 * editorial text). Do not add biographical statements here without author
 * approval. Draft beats in /docs are an archive, not publishable copy.
 *
 * Labels are descriptive, not confirmed artwork titles (see docs/PHASE-01.md).
 */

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
}

export const ARTWORKS = {
  color: {
    id: 'color',
    file: 'color.jpg',
    width: 960,
    height: 960,
    alt: 'Vibrant magenta, cyan and yellow portrait with flowing hair',
    crop: [0, 0, 1, 1],
  },
  ink: {
    id: 'ink',
    file: 'ink.webp',
    width: 1536,
    height: 1024,
    alt: 'Black ink drawing of a face whose hair dissolves into flowing ink, framed on a sunlit wall',
    // Focus on the framed drawing; the room mock-up stays in the DOM original.
    crop: [0.228, 0.255, 0.772, 0.728],
  },
  ornament: {
    id: 'ornament',
    file: 'ornament.webp',
    width: 1536,
    height: 1536,
    alt: 'Ornamental heart-shaped portrait framed by flowers and leaves in red, green and gold',
    crop: [0, 0, 1, 1],
  },
  king: {
    id: 'king',
    file: 'king.webp',
    width: 1024,
    height: 1535,
    alt: 'Poster-style portrait of Jesus with a crown of thorns beneath the words Jesus is King',
    crop: [0, 0, 1, 1],
  },
  // inri.webp is retained in /public/artwork but intentionally NOT displayed,
  // matching the Phase 01 decision. Add it here only with author approval.
} as const satisfies Record<string, Artwork>

export type ArtworkId = keyof typeof ARTWORKS

/**
 * An environment is one "world" of the experience: an artwork (or the void),
 * a palette, a camera shot and a pigment behaviour.
 */
export interface Environment {
  id: string
  art: ArtworkId
  /** 0 = artwork hidden (void / pigment-dust only), 1 = fully present. */
  presence: number
  /** Background gradient: [top, bottom]. */
  sky: readonly [string, string]
  /** Text colour used by the DOM layer while this environment is active. */
  ink: string
  /** Accent used for highlights, progress and particle tint. */
  accent: string
  /** Shader personality. */
  flow: number // fluid warping of pigment
  relief: number // luminance → depth displacement
  dust: number // particle density multiplier 0..1
  /** Side the artwork sits on in wide layouts: -1 left, 0 centre, 1 right. */
  side: -1 | 0 | 1
  /** Camera shot: orbit yaw/pitch (radians), dolly distance multiplier, roll. */
  shot: { yaw: number; pitch: number; dolly: number; roll: number }
}

export const ENVIRONMENTS: readonly Environment[] = [
  {
    id: 'opening',
    art: 'color',
    presence: 1,
    sky: ['#f3eee2', '#e6dece'],
    ink: '#161613',
    accent: '#e7137d',
    flow: 0.9,
    relief: 0.55,
    dust: 0.55,
    side: 1,
    shot: { yaw: -0.16, pitch: 0.04, dolly: 1, roll: 0.012 },
  },
  {
    id: 'prologue',
    art: 'color',
    presence: 0,
    sky: ['#1d1e1a', '#0d0d0b'],
    ink: '#eee9dc',
    accent: '#f31183',
    flow: 1.4,
    relief: 0.2,
    dust: 1,
    side: 0,
    shot: { yaw: 0, pitch: -0.02, dolly: 0.82, roll: 0 },
  },
  {
    id: 'create',
    art: 'color',
    presence: 1,
    sky: ['#1a2768', '#0c1238'],
    ink: '#ffffff',
    accent: '#f31183',
    flow: 1.1,
    relief: 0.75,
    dust: 0.7,
    side: -1,
    shot: { yaw: 0.2, pitch: 0.03, dolly: 0.96, roll: -0.01 },
  },
  {
    id: 'listen',
    art: 'ink',
    presence: 1,
    sky: ['#e9e3d6', '#d4cab7'],
    ink: '#191a17',
    accent: '#3b3a35',
    flow: 0.55,
    relief: 0.9,
    dust: 0.35,
    side: 1,
    shot: { yaw: -0.22, pitch: -0.04, dolly: 1.02, roll: 0.008 },
  },
  {
    id: 'explore',
    art: 'ornament',
    presence: 1,
    sky: ['#e5ecb2', '#c7d38a'],
    ink: '#1d2412',
    accent: '#b3261e',
    flow: 0.7,
    relief: 0.6,
    dust: 0.45,
    side: -1,
    shot: { yaw: 0.24, pitch: 0.05, dolly: 0.98, roll: -0.012 },
  },
  {
    id: 'believe',
    art: 'king',
    presence: 1,
    sky: ['#24160e', '#0c0705'],
    ink: '#f4db9e',
    accent: '#f2a93b',
    flow: 0.45,
    relief: 0.5,
    dust: 0.8,
    side: 1,
    shot: { yaw: -0.18, pitch: -0.06, dolly: 0.94, roll: 0.006 },
  },
  {
    id: 'becoming',
    art: 'color',
    presence: 0.85,
    sky: ['#f3eee2', '#e2d8c4'],
    ink: '#161613',
    accent: '#e7137d',
    flow: 1.25,
    relief: 0.35,
    dust: 0.9,
    side: 1,
    shot: { yaw: -0.12, pitch: 0.08, dolly: 1.12, roll: 0 },
  },
]

export const ENV_INDEX = Object.fromEntries(ENVIRONMENTS.map((e, i) => [e.id, i])) as Record<string, number>

/** The four works of Phase 01, in story order — copy verbatim. */
export const WORKS = [
  {
    env: 'create',
    art: 'color' as ArtworkId,
    label: 'Color / movement',
    words: 'I create.',
    copy: 'Art gives me another language. Color, movement and sound are ways of expressing things I cannot always put into words.',
  },
  {
    env: 'listen',
    art: 'ink' as ArtworkId,
    label: 'Ink / stillness',
    words: 'I listen.',
    copy: 'There is beauty in the space between things. The silence between guitar notes. The quiet of a line on paper.',
  },
  {
    env: 'explore',
    art: 'ornament' as ArtworkId,
    label: 'Form / identity',
    words: 'I explore.',
    copy: 'I am an artist, a musician and a designer. I want to keep discovering what those disciplines can become together.',
  },
  {
    env: 'believe',
    art: 'king' as ArtworkId,
    label: 'Faith / devotion',
    words: 'I believe.',
    copy: 'My faith in Jesus Christ is part of who I am. It belongs in the story I tell through my work.',
  },
] as const

export const SPOTIFY = {
  title: 'Kazukii Spotify playlist',
  src: 'https://open.spotify.com/embed/playlist/37i9dQZF1DZ06evO33Sjvj',
  note: 'Playback is independent of the visual sequence.',
}

export const STUDIO_URL = 'https://nnart.co'
