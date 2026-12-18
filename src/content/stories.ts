/**
 * BECOMING's written stories (the artist, 2026-12-18: "I would like to create a new editorial story …
 * Integrate the article into the existing Stories section. Add a featured story card linking to the full
 * article."). The chapters are the stories the exhibition tells; these are the stories he writes. Each is
 * its own page at /stories/<slug>/, built at build time from his words (content/stories/<slug>.json,
 * verbatim) and the media placed here (src/stories/render.ts), so the words are in the page itself for
 * readers and search engines, with no WebGL and no app around them. /stories/ lists them; the Menu
 * features the newest (content/featured.ts).
 *
 * Media come from the artist's own files, or from stock he has licensed and approved, with a record in
 * docs/licences/ and a credit on the page; never generated, and never a picture of a person who could be
 * taken for him. A photograph he has not chosen yet is `pending`: the review shows its place and what it
 * is to show, and a build for his domain (VITE_SITE_URL) refuses a story with one.
 */
import life from './stories/the-life-i-am-still-becoming.json' with { type: 'json' }

export type StoryText = typeof life

/** A still, in public/stories/<slug>/<stem>-<width>.{avif,webp}, and .jpg at the largest width. */
export type Still = {
  kind: 'still'
  stem: string
  widths: number[]
  w: number
  h: number
  alt: string
  caption?: string
  credit: string
  /** object-position where a frame crops it. */
  focus?: string
}
/**
 * A moving image: <stem>-720.mp4 and <stem>-1080.mp4 (H.264, no sound, seamless loops), with its first
 * frame as <stem>-poster-{960,1920} stills. It plays only while in view, never with reduced motion unless
 * asked, and always has a pause button (WCAG 2.2.2).
 */
export type Clip = { kind: 'clip'; stem: string; alt: string; caption?: string; credit: string; focus?: string }
/** A photograph still to come from the artist: its place in the review, never in an upload. */
export type Pending = { kind: 'pending'; subject: string }
export type Media = Still | Clip | Pending

/**
 * How a picture sits. wide: wider than the words; bleed: edge to edge; side: beside a section's heading,
 * on the given side (stacked on phones). At a section's head a wide picture follows the heading, a bleed
 * one comes before it, or carries it (`over`, on wide screens).
 */
export type Figure = { media: Media; layout: 'wide' | 'bleed' | 'side'; side?: 'left' | 'right'; over?: boolean }

export type Story = {
  text: StoryText
  /** The opening picture, under the title. */
  hero: Still
  /** By section index (0 is the untitled opening): with its heading, or after a paragraph (its index). */
  figures: { section: number; at: 'head' | number; figure: Figure }[]
  /** The last picture, after his signature. */
  close?: Figure
  /** His shortest lines, set as display lines: their exact text, each one of his paragraphs. */
  display: string[]
  /** For the Menu and the stories page: a 3:2 still. */
  card: Still
  /** Set when he publishes it (never invented); until then the page carries no date. */
  published?: string
}

const SEDONA = 'Sedona, Arizona'
const PANORAMA_CREDIT = 'Photograph supplied by Niels Nielsen'
const FOOTAGE_CREDIT = 'Footage licensed through Envato Elements'
const PANORAMA = { kind: 'still', stem: 'sedona-golden-hour', w: 2000, h: 674, credit: PANORAMA_CREDIT } as const
const PANORAMA_WIDTHS = [800, 1200, 1600, 2000]

export const THE_LIFE: Story = {
  text: life,
  // Opening: Arizona desert mountains during golden hour (his brief).
  hero: {
    ...PANORAMA,
    widths: PANORAMA_WIDTHS,
    alt: 'Sedona, Arizona, at golden hour: red rock mesas lit gold under a dark storm, rain falling from the clouds across an orange sky, the town among green trees below and junipers in the foreground.',
    caption: `${SEDONA}, at golden hour`,
    focus: '46% 62%',
  },
  figures: [
    // Career: a sophisticated, authentic creative workspace.
    { section: 1, at: 'head', figure: { layout: 'wide', media: { kind: 'pending', subject: 'A sophisticated, authentic creative workspace' } } },
    // Beauty: intimate editorial photography representing self-expression and personal care.
    { section: 2, at: 'head', figure: { layout: 'side', side: 'right', media: { kind: 'pending', subject: 'Intimate editorial photography: self-expression and personal care' } } },
    // Personal battles: a quiet, reflective environment.
    { section: 3, at: 'head', figure: { layout: 'bleed', media: { kind: 'pending', subject: 'A quiet, reflective environment' } } },
    // Arizona: desert hiking trails, saguaros, mountains and natural landscapes; his two clips of Sedona.
    {
      section: 4,
      at: 'head',
      figure: {
        layout: 'bleed',
        over: true,
        media: {
          kind: 'clip',
          stem: 'bell-rock',
          alt: 'Aerial view of Bell Rock in Sedona, Arizona: tiers of red sandstone under a sky of white clouds, a road curving through green desert scrub, and distant mesas beyond.',
          caption: `Bell Rock, ${SEDONA}`,
          credit: FOOTAGE_CREDIT,
          focus: '72% 50%',
        },
      },
    },
    {
      section: 4,
      at: 2,
      figure: {
        layout: 'wide',
        media: {
          kind: 'clip',
          stem: 'red-rocks',
          alt: 'Aerial view along a red sandstone cliff in Sedona, Arizona, towards red rock buttes and spires, with green scrub on the slopes and blue mountains on the horizon.',
          caption: `Red rock country, ${SEDONA}`,
          credit: FOOTAGE_CREDIT,
          focus: '62% 50%',
        },
      },
    },
    // Meditation and prayer: a peaceful space with natural light and minimal distractions.
    { section: 5, at: 'head', figure: { layout: 'side', side: 'left', media: { kind: 'pending', subject: 'A peaceful space with natural light and minimal distractions' } } },
  ],
  // Closing: a tranquil Arizona sunset. Until he chooses one, the story ends where it began.
  close: {
    layout: 'bleed',
    media: {
      ...PANORAMA,
      widths: PANORAMA_WIDTHS,
      alt: 'Sedona, Arizona, at golden hour, as at the story’s opening: the red rock mesas lit gold under the storm, the town and the trees below.',
      caption: SEDONA,
      focus: '58% 58%',
    },
  },
  display: [
    'I don\'t always succeed.',
    'And I think that is worth admitting.',
    'Those are the moments I value.',
    'Not where I think I should be.',
    'Just where I am.',
    'For now, that is my story.',
  ],
  card: { kind: 'still', stem: 'card', widths: [480, 960], w: 1011, h: 674, alt: '', credit: PANORAMA_CREDIT, focus: '50% 60%' },
}

/** Every story, newest first. */
export const STORIES: Story[] = [THE_LIFE]

const figuresOf = (s: Story) => [...s.figures.map((f) => f.figure), ...(s.close ? [s.close] : [])]

/** The pictures still to come, by subject. */
export const pendingOf = (s: Story) => figuresOf(s).flatMap((f) => (f.media.kind === 'pending' ? [f.media.subject] : []))

/** The words, counted as a reader meets them (title to signature). */
export const wordsOf = (s: Story) =>
  [s.text.title, s.text.subtitle, ...s.text.sections.flatMap((x) => [x.heading ?? '', ...x.paragraphs]), s.text.signoff]
    .join(' ')
    .split(/\s+/)
    .filter((w) => /\p{L}/u.test(w)).length

/** Minutes to read, at 230 words a minute. */
export const minutesOf = (s: Story) => Math.max(1, Math.round(wordsOf(s) / 230))

/** What would make a page wrong: a display line that is not one of his paragraphs, a picture placed where nothing is. */
export function problemsOf(s: Story): string[] {
  const all = s.text.sections.flatMap((x) => x.paragraphs)
  const out = s.display.filter((d) => all.filter((p) => p === d).length !== 1).map((d) => `display line is not exactly one paragraph: ${d}`)
  for (const f of s.figures) {
    const sec = s.text.sections[f.section]
    if (!sec) out.push(`figure in section ${f.section}, which does not exist`)
    else if (f.at !== 'head' && !sec.paragraphs[f.at]) out.push(`figure after paragraph ${f.at} of section ${f.section}, which does not exist`)
    else if (f.at === 'head' && !sec.heading) out.push(`figure at the head of section ${f.section}, which has no heading`)
  }
  return out
}
