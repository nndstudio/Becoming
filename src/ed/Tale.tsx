/**
 * The other eleven stories in the editorial edition (the approved boards, desktop and phone, 2026-12-19), each from
 * its tale (tales.ts): a title spread, the work printed into the paper beside its name, by its kind (E1 a colour work
 * beside its name; E2 a photograph or film printed into the paper; B3 a night story opening in the dark; on black, his
 * ink as gold lines), then its sections (an opening, his passages in one calm column, his works beside them: the same
 * reading as I believe, Story.tsx), and its end, rising into the next story (Turn.tsx).
 *
 * Each reads itself (read.ts, useReading.tsx), as I believe does, in its own colours (INKS): `data-say` marks each of
 * the narrator's lines (docs/qa/read-lines.mjs gives them the same names), `data-rest` a thing the page stands at for a
 * while in silence (an exhibit, a work of the gallery). The Breaking's words come as embers, its seal is broken and
 * mended by the voice (VoiceSeal.tsx), its works are lit from their hearts, and from the quiet presence on it is gold.
 *
 * Where the reader is goes to the wheel (`onWhere`) and to the narrator (`ed-where`), as in I believe. Calm by default;
 * with reduced motion every block is its still.
 */
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { gsap } from 'gsap'
import { audio } from '../audio/engine'
import { ART_BASE, ARTWORKS, COLLECTION_IDS, type ArtworkId } from '../content/story'
import { CHAPTER_III, caseOf } from '../content/design'
import { ENVIRONMENTS } from '../content/manifest'
import { clipFile, motionOf } from '../content/motion'
import { FRAMES, LIFE_DIR, MEDIA, type LifeFrameKey, type LifeMedia } from '../content/chapter-06'
import { typeset } from '../content/typeset'
import { Brands, Case, Directory, Disciplines, Gateway } from '../DesignChapter'
import { SystemDemo } from '../SystemDemo'
import { Arrow } from '../Arrow'
import { SignUp } from '../news/SignUp'
import { GRAIN, LIFE_FOOT, LIFE_FOOT_H, LIFE_MASK, PRINT, liveMask, panel, spread } from './art'
import { ahead, arrive, layerIn, saving, wait } from './arrive'
import { fitBlack, fontsReady, outlineFigures } from './type'
import { FOOT, lackOf } from './frame'
import { STORIES } from './stories'
import { taleOf, type PrintKey, type Tale as TaleData, type TBlock } from './tales'
import { Blot, Seal, alt, besideWheel, blotWork, panelIn, useRoom, workAhead, type Where } from './Story'
import { MENDS, sayTo, Seams, seamsTo, VoiceSeal } from './VoiceSeal'
import { useReading } from './useReading'
import { Accord, type AccordApi } from './Accord'
import { Interface, type InterfaceApi } from './ui/Interface'
import type { Wire } from './ui/wire'
import { split } from './geo'
import type { Ink } from './read'
import { Carry, Rise, type Night } from './Turn'
import type { Pt } from './spread'

const LIFE = import.meta.env.BASE_URL + LIFE_DIR
/** The stories whose title picture runs down to the foot of a phone's screen, under the wheel. */
const OVER = new Set(['breaking', 'life'])

/** A box in board pixels (its height from the picture's own shape when not given). */
type Box = { x: number; y: number; w: number; h?: number }
/** A title spread's composition, in board pixels (the boards' E1, E2, B3; the stacked spreads for wide works). */
interface Comp {
  art: Box | null
  num: { x: number; top: number; cap: number } | null
  col: { left: number; top: number; width: number }
  /** The name's largest size; it is fitted to the column. */
  max: number
  /** Its lines broken at its last space (OPENING / FILM). */
  split?: boolean
  sub: number
  lead: number
  /** The spread's own height, at least the screen's. */
  h: number
}

const D: Partial<Record<string, Comp>> = {
  // E1 as approved: Colorful Nirvana, her black running out into the paper
  create: { art: { x: 770.4, y: 72.4, w: 720, h: 1080 }, num: { x: 402, top: 176, cap: 112 }, col: { left: 400, top: 326, width: 400 }, max: 118, sub: 30, lead: 28, h: 1180 },
  film: { art: { x: 790, y: 100, w: 640 }, num: { x: 402, top: 176, cap: 112 }, col: { left: 400, top: 326, width: 340 }, max: 118, split: true, sub: 30, lead: 26, h: 900 },
  awakening: { art: { x: 740, y: 60, w: 700 }, num: { x: 402, top: 176, cap: 112 }, col: { left: 400, top: 326, width: 320 }, max: 118, sub: 30, lead: 26, h: 900 },
  prologue: { art: { x: 800, y: 50, w: 620 }, num: { x: 402, top: 176, cap: 112 }, col: { left: 400, top: 326, width: 360 }, max: 112, sub: 30, lead: 24, h: 900 },
  explore: { art: { x: 760, y: 80, w: 680 }, num: { x: 402, top: 176, cap: 112 }, col: { left: 400, top: 326, width: 340 }, max: 118, sub: 30, lead: 26, h: 900 },
  // the wide works over their words, the number beside the name (as the board's D2)
  listen: { art: { x: 400, y: 56, w: 1000 }, num: { x: 402, top: 600, cap: 112 }, col: { left: 620, top: 592, width: 660 }, max: 118, sub: 30, lead: 26, h: 900 },
  beginning: { art: { x: 470, y: 40, w: 880 }, num: { x: 402, top: 664, cap: 112 }, col: { left: 620, top: 656, width: 700 }, max: 100, sub: 30, lead: 26, h: 900 },
  design: { art: { x: 520, y: 0, w: 900, h: 600 }, num: { x: 402, top: 600, cap: 112 }, col: { left: 620, top: 592, width: 700 }, max: 84, sub: 30, lead: 26, h: 900 },
  becoming: { art: { x: 520, y: 30, w: 800 }, num: { x: 402, top: 600, cap: 112 }, col: { left: 620, top: 596, width: 700 }, max: 100, sub: 30, lead: 26, h: 900 },
  // B3 as approved: the road under dusk, the night spreading over it
  // (the name's line box stands 26 board pixels above its capitals, which the board sets at 303)
  breaking: { art: { x: 440, y: -10, w: 1000, h: 1000 }, num: { x: 376, top: 92, cap: 150 }, col: { left: 372, top: 274, width: 880 }, max: 400, sub: 36, lead: 36, h: 990 },
  // E2 as approved: Bell Rock printed into the paper, the film playing in it
  life: { art: { x: 160, y: 192.75, w: 1300, h: 731.25 }, num: null, col: { left: 400, top: 118, width: 600 }, max: 100, sub: 27, lead: 27, h: 924 },
}
const P: Partial<Record<string, Comp>> = {
  create: { art: { x: 100, y: 40, w: 293, h: 440 }, num: { x: 20, top: 84, cap: 84 }, col: { left: 24, top: 500, width: 342 }, max: 84, sub: 22, lead: 20, h: 844 },
  film: { art: { x: 110, y: 60, w: 280 }, num: { x: 20, top: 84, cap: 84 }, col: { left: 24, top: 380, width: 342 }, max: 84, split: true, sub: 22, lead: 20, h: 760 },
  awakening: { art: { x: 112, y: 50, w: 280 }, num: { x: 20, top: 84, cap: 84 }, col: { left: 24, top: 380, width: 342 }, max: 84, sub: 22, lead: 20, h: 760 },
  prologue: { art: { x: 132, y: 40, w: 258 }, num: { x: 20, top: 84, cap: 84 }, col: { left: 24, top: 390, width: 342 }, max: 84, sub: 22, lead: 20, h: 780 },
  explore: { art: { x: 100, y: 60, w: 290 }, num: { x: 20, top: 84, cap: 84 }, col: { left: 24, top: 390, width: 342 }, max: 84, sub: 22, lead: 20, h: 760 },
  listen: { art: { x: -6, y: 90, w: 402 }, num: { x: 20, top: 316, cap: 84 }, col: { left: 24, top: 430, width: 342 }, max: 84, sub: 22, lead: 20, h: 760 },
  beginning: { art: { x: -6, y: 80, w: 402 }, num: { x: 20, top: 370, cap: 84 }, col: { left: 24, top: 484, width: 342 }, max: 84, split: true, sub: 22, lead: 20, h: 800 },
  design: { art: { x: 0, y: 64, w: 390, h: 250 }, num: { x: 20, top: 380, cap: 84 }, col: { left: 24, top: 494, width: 342 }, max: 64, sub: 22, lead: 20, h: 820 },
  becoming: { art: { x: -6, y: 80, w: 402 }, num: { x: 20, top: 376, cap: 84 }, col: { left: 24, top: 490, width: 342 }, max: 84, split: true, sub: 22, lead: 20, h: 820 },
  breaking: { art: { x: -162, y: 312, w: 600, h: 600 }, num: { x: 20, top: 90, cap: 112 }, col: { left: 24, top: 218, width: 348 }, max: 111, split: true, sub: 23, lead: 23, h: 912 },
  life: { art: { x: -368, y: 402, w: 800, h: 450 }, num: null, col: { left: 24, top: 88, width: 344 }, max: 50, sub: 20, lead: 20, h: 860 },
}

/** A phone's spread on a screen shorter than its board, in board pixels: the picture, the number, the words' top, the
 *  name's scale and the room left under the name before his words. */
interface Fit {
  art: (Box & { h: number }) | null
  num: Comp['num']
  colTop: number
  k: number
  gap: number
  /** How far the spread's foot rises. */
  lift: number
}
/** The column's parts, measured once Couture has loaded (board pixels): above the name (its kicker, as it wraps) and
 *  below it (his words and the byline, with their margins). */
interface ColParts {
  kick: number
  rest: number
}
/**
 * Phones: the board is 844 px tall, and Safari leaves an iPhone 664 of them with its bars shown (about 750 without; an SE
 * 553, a small Android in Chrome about 585). The height the screen lacks (`lack`, from 100svh, so nothing moves as the bars
 * slide away) comes out of the picture: it shrinks, to half at most, about its right edge (or its centre, a picture the
 * width of the screen, whose number below it shrinks with it), and what stands below it rises as much, keeping its
 * spacing; past that the name gives a little. So the spread stands whole above the wheel's name, as on the board. Where
 * that would take the name below 0.88, the name alone stands above the wheel's paper (to 0.8 at most) and his words wait
 * under the wheel, coming up with the scroll, never half covered by the wheel's name. A spread whose picture runs under
 * the words (B3, E2) keeps the board.
 */
function fit(C: Comp, art: (Box & { h: number }) | null, lack: number, m: ColParts, nameH: number): Fit {
  const same: Fit = { art, num: C.num, colTop: C.col.top, k: 1, gap: 0, lift: 0 }
  if (lack <= 0 || !art || art.y + art.h > C.col.top) return same
  const foot = 844 - lack
  const all = C.col.top + m.kick + nameH + m.rest - (foot - FOOT.name)
  if (all <= 0) return same
  const num = C.num
  const wide = !!num && num.top >= art.y + art.h
  const S = art.h + (wide && num ? num.cap : 0)
  const shape = (need: number) => {
    const v = Math.max(0.5, 1 - need / S)
    const rest = need - S * (1 - v)
    return { v, k: rest > 0 ? 1 - rest / nameH : 1 }
  }
  let { v, k } = shape(all)
  const whole = k >= 0.88
  if (!whole) ({ v, k } = shape(Math.max(0, C.col.top + m.kick + nameH - (foot - FOOT.veil))))
  k = Math.max(0.8, Math.min(1, k))
  const w = art.w * v
  const h = art.h * v
  const shift = art.h - h + (wide && num ? num.cap * (1 - v) : 0)
  const colTop = C.col.top - shift
  const gap = whole ? 0 : Math.max(0, foot - FOOT.under - (colTop + m.kick + nameH * k + 16))
  return {
    art: { x: wide ? art.x + (art.w - w) / 2 : art.x + art.w - w, y: art.y, w, h },
    num: num && (wide ? { x: num.x, top: num.top - (art.h - h), cap: num.cap * v } : num),
    colTop,
    k,
    gap,
    lift: shift + nameH * (1 - k) - gap,
  }
}

/** Every block of the page in order, as the wheel and the narrator follow them. */
interface Flat {
  kind: 'title' | 'open' | 'block' | 'signoff'
  sec: number
  block?: TBlock
  /** Its place among the section's passages (-1 for none) and how many there are. */
  p: number
  n: number
  step: number
  /** Its lines' name (docs/qa/read-lines.mjs): `i<j>` before the first section, `p<section>.<j>` in one. */
  say: string
  /** Phones: a picture printed above it (its frame changes here). */
  frame?: PrintKey
}

const short = (p: string) => p.trim().split(/\s+/).length <= 5
/** Few words: they stand large. */
const few = (paras: string[]) => paras.join(' ').trim().split(/\s+/).length <= 17
/** A headline's size by its length: 1 the largest. */
const sizeOf = (text: string) => (text.length > 70 ? 4 : text.length > 42 ? 3 : text.length > 24 ? 2 : 1)

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const unit = (hex: string) => rgb(hex).map((v) => v / 255)
/** Ink on paper: wet in a colour, over a wash of it. */
const onPaper = (wet: string, wash: string): Ink => ({ ink: [16, 16, 16], wet: rgb(wet), wetLetter: rgb(wet), trace: 'rgba(16,16,16,.2)', wash: unit(wash), tint: unit(wet) })
/** Light on the dark: a word glows, then cools to his cream. */
const onDark = (hot: string, wash: number[], tint: string): Ink => ({ ink: [236, 231, 222], wet: rgb(hot), wetLetter: rgb(hot), trace: 'rgba(236,231,222,.24)', wash, tint: unit(tint) })
const MAGENTA = onPaper('#b80b62', '#f58fc0')
/** The Breaking: embers over crimson, then, from the quiet presence on, gold. */
const EMBER = onDark('#ff6854', [0.52, 0.055, 0.06], '#8a1a18')
const MENDED = onDark('#ffce76', [0.5, 0.29, 0.07], '#b9812f')
/** The Beginning: each world in its own light (content/tone.ts), the sea its sea. */
const WORLDS = [onPaper('#964320', '#f2c27a'), onPaper('#854e07', '#ffd49a'), onPaper('#785605', '#f4c867'), onPaper('#0e637d', '#8fd3e6'), onPaper('#b80b62', '#ff9acb'), onPaper('#9d2f72', '#ffa9d2')]
const WORLD_TONES = ['#964320', '#854e07', '#785605', '#0e637d', '#b80b62', '#9d2f72']
/** What Beyond the Interface's title shows: his own pages, drawn as wireframes (ui/wire.ts). */
const WIRES = 'Wireframes drawing themselves into his own designs: the Lexus performance driving school, Harley-Davidson and the APS Energy Estimator, his white NN Design emblem turning beside them.'
const INKS: Partial<Record<string, (sec: number) => Ink>> = {
  beginning: (k) => WORLDS[k] ?? WORLDS[0],
  // the brown of his own drawing (his choice, 2026-12-23); what waits is darker, to hold on the deeper wash
  listen: () => ({ ...onPaper('#4a2c1c', '#9c755c'), trace: 'rgba(16,16,16,.36)' }),
  explore: () => onPaper('#b3261e', '#f0a79b'),
  design: () => onDark('#ffe2a0', [0.42, 0.31, 0.12], '#a88a4a'),
  becoming: () => onDark('#ff8cc4', [0.42, 0.05, 0.22], '#a01a5c'),
  breaking: (k) => (k < MENDS ? EMBER : MENDED),
  life: () => onPaper('#8f4724', '#f0b48c'),
}
/** The painted hearts of The Breaking's works, in their panels (computers, phones), measured from their pixels. */
const HEARTS: Partial<Record<string, [[number, number], [number, number]]>> = {
  n42: [[0.725, 0.586], [0.722, 0.748]],
  n43: [[0.626, 0.361], [0.624, 0.36]],
  n44: [[0.655, 0.399], [0.64, 0.39]],
  n45: [[0.72, 0.416], [0.72, 0.407]],
  n46: [[0.79, 0.27], [0.74, 0.22]],
  n47: [[0.74, 0.506], [0.739, 0.594]],
  n48: [[0.624, 0.478], [0.625, 0.537]],
}

const passages = (bs: TBlock[]) => bs.filter((b) => b.kind === 'pass' || b.kind === 'state')
function flatten(t: TaleData): Flat[] {
  const out: Flat[] = [{ kind: 'title', sec: -1, p: -1, n: 0, step: 0, say: '' }]
  let frame: PrintKey | undefined = t.title.media
  const push = (b: TBlock, sec: number, ps: TBlock[], say: string) => {
    const f: Flat = { kind: 'block', sec, block: b, p: ps.indexOf(b), n: ps.length, step: b.step, say }
    if (b.media && b.media !== frame) f.frame = frame = b.media
    out.push(f)
  }
  const ip = passages(t.intro)
  t.intro.forEach((b, j) => push(b, -1, ip, `i${j}`))
  t.sections.forEach((s, k) => {
    const ps = passages(s.blocks)
    out.push({ kind: 'open', sec: k, p: -1, n: ps.length, step: s.step, say: `${k}` })
    s.blocks.forEach((b, j) => push(b, k, ps, `p${k}.${j}`))
  })
  if (t.signoff) out.push({ kind: 'signoff', sec: t.sections.length - 1, p: -1, n: 0, step: out[out.length - 1].step, say: '' })
  return out
}

const spokenOf = (f: Flat) => (f.block?.spoken ? (f.block.say ?? f.block.paras.join('\n\n')) : null)

/** The Beginning's footage of the shore (the exhibition's "Somewhere by the ocean": atmospheric footage, CC0, credited
 *  on screen as it is there). */
const SHORE = ENVIRONMENTS.find((e) => e.type === 'shore')!.video
const isLife = (k: PrintKey): k is LifeFrameKey => k !== 'shore'

/** A still of a print's frame, at least `want` pixels wide where there is one. */
function stillOf(k: PrintKey, want: number) {
  if (!isLife(k)) return import.meta.env.BASE_URL + SHORE.poster
  const f = FRAMES[k]
  const m = MEDIA[f.media]
  const widths = m.kind === 'still' ? (m.widths ?? [m.w]) : f.still.endsWith('-poster') ? [1920] : [960, 1920]
  const w = widths.find((x) => x >= want) ?? widths[widths.length - 1]
  return `${LIFE}${f.still}-${w}.webp`
}
/** Where a frame is held in a box of this shape (the shore: its breaking waves, clear of the people on the sand). */
function focusOf(k: PrintKey, tall: boolean) {
  if (!isLife(k)) return tall ? '20% 50%' : '10% 50%'
  const f = FRAMES[k] as (typeof FRAMES)[LifeFrameKey] & { tall?: { x: number; y: number }; ed?: { wide?: { x: number; y: number }; tall?: { x: number; y: number } } }
  const p = (tall ? (f.ed?.tall ?? f.tall) : f.ed?.wide) ?? { x: f.x, y: f.y }
  return `${(p.x * 100).toFixed(1)}% ${(p.y * 100).toFixed(1)}%`
}
/** Chapter VI's films: the two of Sedona and the lamps ("Let's make sure we still use the videos as well"), each where
 *  its frame is shown, from its own moment; 1080p where the picture is drawn more than 900 pixels tall, never when
 *  saving data, as on the stage. */
const FILM: Partial<Record<LifeMedia, string>> = { bell: 'bell-rock', red: 'red-rocks', lamps: 'woven-lamps' }
const filmQ = (tall: number) => (!saving() && tall * devicePixelRatio > 900 ? 1080 : 720)
const filmOf = (k: PrintKey, tall = 0) => {
  if (!isLife(k)) return SHORE.src ? import.meta.env.BASE_URL + SHORE.src : null
  const stem = FILM[FRAMES[k].media]
  return stem ? `${LIFE}${stem}-${filmQ(tall)}.mp4` : null
}
const startOf = (k: PrintKey) => (isLife(k) ? ((FRAMES[k] as { at?: number }).at ?? 0) : 0)
const altOf = (k: PrintKey) => (isLife(k) ? MEDIA[FRAMES[k].media].alt : 'Waves breaking on a beach under a clear sky.')
/** Its credit, on screen while it is (stock is credited as it is in the exhibition; his photographs as supplied by him). */
const creditOf = (k: PrintKey) => (isLife(k) ? MEDIA[FRAMES[k].media].credit : (SHORE.credit ?? ''))
/** The Sedona films as an old print, warm and faded, with moving grain (the artist, 2026-12-20: "a retro vintage styling
 *  for the Sedona video as well with some grain to it"): ed.css .is-vintage, .ed-grain. */
const VINTAGE = new Set<LifeMedia>(['bell', 'red'])
const vintageOf = (k: PrintKey) => isLife(k) && VINTAGE.has(FRAMES[k].media)
const grainStyle: CSSProperties = { backgroundImage: `url(${GRAIN})` }
function grainEl() {
  const g = document.createElement('i')
  g.className = 'ed-grain'
  g.style.backgroundImage = `url(${GRAIN})`
  g.setAttribute('aria-hidden', 'true')
  return g
}
/** Where a picture is held in its print (beside the words, or on phones below them), where that differs: the lamps in
 *  their row, receding, in the print's heart (held at the film's left, the nearest lamp stood under the wash with only
 *  night beside it). */
const PRINT_AT: Partial<Record<PrintKey, string>> = { battles: '100% 50%' }

/** The beat nearest after `at` seconds from now (the song's, from music-map.json; else `at`). */
function beatAt(at: number) {
  const p = audio.pulse()
  if (!p) return at + 0.25
  const step = p.beat * (p.beat < 0.45 ? 2 : 1)
  let t = at - 0.2 + p.next
  while (t < at) t += step
  return t
}

const px = (v: number) => `calc(var(--u) * ${+v.toFixed(2)}px)`
const left = (v: number) => `calc(var(--u) * ${+v.toFixed(2)}px + var(--cl))`
const top = (v: number, phone: boolean) => (phone ? px(v) : `calc(var(--u) * ${+v.toFixed(2)}px + var(--oy) * 0.5)`)

export const Tale = memo(function Tale({
  index,
  phone,
  motion,
  root,
  entering,
  beat,
  onWhere,
  onNext,
  onNight,
  onZone,
  onOver,
  onStudio,
  hold,
}: {
  /** The story (its index in STORIES). */
  index: number
  phone: boolean
  motion: boolean
  root: RefObject<HTMLElement | null>
  /** Coming in (from the wheel or the story before): the title arrives. */
  entering: boolean
  /** A link into the story (#breaking-12): the beat to open at. */
  beat: number | null
  onWhere: (w: Where) => void
  onNext: (index: number, from: Pt | null) => void
  onNight: Night
  onZone: (colour: string | null) => void
  /** Phones: the title's picture stands under the wheel at the foot (it stands in it in cream, the paper's fall away). */
  onOver: (on: boolean) => void
  /** I create: the watercolour studio. */
  onStudio?: () => void
  /** Something stands over the page (the Menu, the opening): the reading waits. */
  hold: boolean
}) {
  const st = STORIES[index]
  const tale = taleOf(st.id)!
  const flat = useMemo(() => flatten(tale), [tale])
  const ref = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  /** Computers: what is printed beside the words, credited at the screen's lower right while it is (stock as licensed,
   *  his photographs as supplied by him). */
  const creditRef = useRef<HTMLParagraphElement>(null)
  const prints = useMemo(() => flat.some((f) => f.block?.media), [flat])
  const [typed, setTyped] = useState(false)
  const [viewing, setViewing] = useState<ArtworkId | null>(null)
  /** What stands beside the words (computers): `w:<work>` or `m:<print>`. */
  const panelWork = useRef('')

  /** The Beginning's strings, plucked by the voice; Beyond the Interface's designs, to use. */
  const accord = useRef<AccordApi>(null)
  const ui = useRef<InterfaceApi>(null)
  // the wheel's name beside a story stands on two lines, or (phones) runs out to where the button is
  const nameLines = phone ? (st.name.length > 19 ? 3 : 0) : split(st.name.toUpperCase()).length - 1
  const [subLines, setSubLines] = useState(0)
  const low = nameLines + (phone ? 0 : subLines)
  const reading = useReading({
    story: st.id,
    ref,
    phone,
    motion,
    hold: hold || viewing !== null,
    low,
    link: beat ? flat.reduce((best, f, j) => (f.step <= beat && f.kind !== 'title' ? j : best), 0) : null,
    keeps: (b) => b > 0,
    ink: (b) => INKS[st.id]?.(flat[b].sec) ?? MAGENTA,
    work: (i) => {
      const f = flat[i]
      const b = f.block
      const heart = b && HEARTS[b.work]?.[phone ? 1 : 0]
      if (phone) {
        if (b?.blot) return blotWork(ref.current, i, true, heart)
        const print = f.frame && ref.current?.querySelector<HTMLElement>(`[data-b="${i}"] .ed-pblot`)
        if (!print || print.dataset.t || print.dataset.read) return null
        print.dataset.read = '1'
        const img = print.querySelector('img')
        if (img) img.style.opacity = ''
        return { print }
      }
      const host = panelRef.current
      const want = b?.media ? `m:${b.media}` : b?.work ? `w:${b.work}` : ''
      if (!host || !want || want === panelWork.current) return null
      panelWork.current = want
      host.classList.toggle('is-print', !!b!.media)
      if (!b!.media) return panelIn(host, b!.work, true, heart)
      host.classList.remove('is-away')
      return { print: printIn(host, b!.media, motion, true) }
    },
    ahead: (i) => {
      const next = flat.findIndex((x, j) => j >= i && !!(phone ? x.block?.blot : x.block?.work))
      if (next > 0) workAhead(ref.current, phone ? next : -1, flat[next].block!.work!)
    },
    stays: (i) => !phone && !!flat[i].block?.work && `w:${flat[i].block!.work}` === panelWork.current,
    // The Breaking's seal follows his line
    onWord: () => accord.current?.word(),
    onSay: (id, b, k) => {
      const at = flat[b]
      if (at.block?.kind === 'pass') ui.current?.said(at.sec, at.p, k, at.n)
      if (st.id !== 'breaking') return
      const el = ref.current?.querySelector<HTMLElement>(`[data-b="${b}"]`)
      if (id[0] === 'h') {
        sayTo(el ?? null, k)
        if (flat[b].sec === MENDS) el?.classList.toggle('is-gold', k > 0.6)
      } else if (flat[b].block?.kind === 'verse') seamsTo(el ?? null, k)
    },
  })
  const { modeRef } = reading

  useEffect(() => {
    let on = true
    void fontsReady().then(() => on && setTyped(true))
    return () => {
      on = false
    }
  }, [])

  // Where the reader is: the block crossing 40 % of the screen's height (as in I believe).
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const blocks = [...el.querySelectorAll<HTMLElement>('[data-b]')]
    // the end (the rise and Next): the work beside the words goes, as at I believe's closing verse
    const end = el.querySelector<HTMLElement>('.ed-end')
    let current = -1
    let away = true
    // the page laid out again: what stood beside the words has gone with it
    panelWork.current = ''
    const credit = (text: string) => {
      const c = creditRef.current
      if (!c) return
      if (text && c.textContent !== text) c.textContent = text
      c.classList.toggle('is-away', !text)
    }
    const leave = () => {
      const host = panelRef.current
      if (!host || phone) return
      if (!away) host.classList.add('is-away')
      away = true
      credit('')
      // a film beside the words rests while they have none (after the fade)
      window.setTimeout(() => away && host.querySelectorAll('video').forEach((v) => v.pause()), 800)
    }
    const show = (f: Flat) => {
      const host = panelRef.current
      if (!host || phone) return
      const b = f.block
      const want = b?.media ? `m:${b.media}` : b?.work ? `w:${b.work}` : ''
      if (!want) {
        leave()
        return
      }
      if (want !== panelWork.current) {
        panelWork.current = want
        // a print is pressed into the paper (multiply); his works stand as their treatments are, untouched by it
        host.classList.toggle('is-print', !!b!.media)
        if (b!.media) printIn(host, b!.media, motion)
        else {
          const Pn = panel(b!.work, 'd')
          layerIn(host, Pn.src, Pn.arr, motion, alt(b!.work))
          const later = flat.slice(flat.indexOf(f) + 1).find((x) => x.block?.work && x.block.work !== b!.work)
          if (later) new Image().src = panel(later.block!.work, 'd').src
        }
      }
      if (away) {
        host.classList.remove('is-away')
        if (motion) for (const v of host.querySelectorAll<HTMLVideoElement>(':scope > :not(.is-leaving) video')) void v.play().catch(() => {})
      }
      away = false
      credit(b!.media ? creditOf(b!.media) : '')
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          if (e.target === end) {
            current = -2
            leave()
            ui.current?.show(-1, 0, 1, true)
            continue
          }
          const i = +(e.target as HTMLElement).dataset.b!
          if (i === current) continue
          current = i
          const f = flat[i]
          const w = whereOf(tale, f)
          onWhere(w)
          if (!phone) setSubLines(w.sub.includes('\n') ? 1 : 0)
          const told = f.block?.kind === 'pass' && f.sec >= 0
          accord.current?.show(told, WORLD_TONES[f.sec])
          ui.current?.show(told ? f.sec : -1, f.p, f.n, modeRef.current !== 'reading')
          show(f)
          root.current?.dispatchEvent(new CustomEvent('ed-where', { detail: { text: motion ? null : spokenOf(f) } }))
        }
      },
      { rootMargin: '-40% 0px -59% 0px' },
    )
    blocks.forEach((b) => io.observe(b))
    if (end) io.observe(end)
    return () => {
      io.disconnect()
      root.current?.dispatchEvent(new CustomEvent('ed-where', { detail: { text: null } }))
    }
  }, [phone, motion, onWhere, root, flat, tale])

  // Each part arrives as it is reached (as in I believe): words rise, a section's number grows from Imbue's hairline to
  // its Black on the song's beat, a seal turns in; works on phones arrive through their washes.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const parts = [...el.querySelectorAll<HTMLElement | SVGElement>('[data-rv]')]
    const blots = [...el.querySelectorAll<HTMLElement>('.ed-blot')]
    if (motion) {
      for (const p of parts) {
        const kind = p.dataset.rv
        if (kind === 'num') gsap.set(p, { opacity: 0, fontWeight: 100 })
        else if (kind === 'seal') gsap.set(p, { opacity: 0, rotate: -18, scale: 0.97 })
        else gsap.set(p, { opacity: 0, y: 28 })
      }
    }
    const reveal = (p: HTMLElement | SVGElement) => {
      const kind = p.dataset.rv
      if (kind === 'num') {
        const b = audio.pulse()
        const wait = b ? (b.next < 0.12 ? b.next + b.beat : b.next) : 0.15
        gsap.to(p, { opacity: 1, duration: 0.5, delay: wait })
        gsap.to(p, { fontWeight: 900, duration: 1.5, ease: 'power2.inOut', delay: wait })
        window.setTimeout(() => audio.navNote(+(p.dataset.k ?? 0), 0.35), wait * 1000)
      } else if (kind === 'seal') gsap.to(p, { opacity: 1, rotate: 0, scale: 1, duration: 2.2, ease: 'power3.out' })
      else gsap.to(p, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', delay: +(p.dataset.d ?? 0) })
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          const fig = e.target as HTMLElement
          // while the story reads itself its works are painted by the voice (read.ts)
          if (fig.classList.contains('ed-blot') && (modeRef.current === 'reading' || fig.dataset.read)) continue
          io.unobserve(fig)
          if (fig.classList.contains('ed-blot')) {
            fig.dataset.t = String(performance.now())
            const img = fig.querySelector('img')
            if (img && fig.dataset.arr) void arrive(fig, img, fig.dataset.arr, motion)
            else if (img) img.style.opacity = ''
          } else if (motion) reveal(fig)
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.12 },
    )
    if (motion) parts.forEach((p) => io.observe(p))
    blots.forEach((b) => io.observe(b))
    // the reading stopped: the works on the screen arrive as they do under the visitor's own scroll
    const look = () => blots.forEach((b) => (io.unobserve(b), !b.dataset.t && io.observe(b)))
    el.addEventListener('ed-look', look)
    const turning = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('is-turning', e.isIntersecting)), { rootMargin: '40% 0px 40% 0px' })
    if (motion) el.querySelectorAll('.ed-seal').forEach((s) => turning.observe(s))
    // Chapter VI's lamps play only while on screen
    const films = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        const v = e.target as HTMLVideoElement
        if (e.isIntersecting && motion) void v.play().catch(() => {})
        else v.pause()
      }),
    )
    el.querySelectorAll('video.ed-film').forEach((v) => films.observe(v))
    return () => {
      io.disconnect()
      turning.disconnect()
      films.disconnect()
      el.removeEventListener('ed-look', look)
      gsap.killTweensOf(parts)
    }
  }, [motion, phone, typed, modeRef])

  // A link to a passage: open there, once the faces are in.
  useEffect(() => {
    if (beat === null || beat <= 0 || !typed) return
    const i = flat.reduce((best, f, j) => (f.step <= beat && f.kind !== 'title' ? j : best), 0)
    const target = ref.current?.querySelector<HTMLElement>(`[data-b="${i}"]`)
    if (!target) return
    const r = target.getBoundingClientRect()
    scrollTo(0, scrollY + r.top + Math.min(r.height / 2, innerHeight * 0.2) - innerHeight * 0.4)
    // only on arrival, once set
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed])

  const ground = tale.ground
  const lastSec = tale.sections.length - 1
  // the story's colour stands where I believe has its amber (numbers, kicks, the studio), for paper or for the dark
  const tones = {
    '--amber': st.tone,
    '--amber-t': ground === 'paper' ? st.text : st.dark,
    '--print-g': `url(${PRINT.g})`,
  } as CSSProperties

  return (
    <article ref={ref} className={`ed-story ed-tale is-read is-${ground}`} style={tones} data-story={st.id} aria-labelledby="ed-story-title" onClick={(e) => reading.tap(e.target as Element, e.detail)}>
      {reading.canvas}
      {reading.button}
      {!phone && (
        <div
          ref={panelRef}
          className="ed-panel is-away"
          style={prints ? ({ '--mask': `url(${PRINT.d})` } as CSSProperties) : undefined}
          aria-hidden="true"
        />
      )}
      {st.id === 'beginning' && <Accord phone={phone} api={accord} />}
      {st.id === 'design' && <Interface phone={phone} motion={motion} api={ui} />}
      {!phone && prints && <p ref={creditRef} className="ed-credit ed-print-credit is-away" />}

      <Spread tale={tale} index={index} phone={phone} motion={motion} entering={entering} typed={typed} onOver={onOver} left={motion && reading.left ? leftOf(tale, reading.left) : null} onLeft={reading.readLeft} />

      {tale.intro.length > 0 && (
        <div className="ed-sec ed-tale-intro">
          {flat.map((f, i) => (f.kind === 'block' && f.sec < 0 ? <BlockView key={i} i={i} f={f} tale={tale} phone={phone} motion={motion} onStudio={onStudio} onView={setViewing} /> : null))}
        </div>
      )}

      {tale.sections.map((s, k) => (
        <section key={s.id} className="ed-sec" aria-labelledby={`ed-${s.id}`}>
          {flat.map((f, i) => {
            if (f.sec !== k) return null
            if (f.kind === 'open') return <Opening key={i} i={i} tale={tale} k={k} index={index} phone={phone} />
            if (f.kind === 'block') return <BlockView key={i} i={i} f={f} tale={tale} phone={phone} motion={motion} onStudio={onStudio} onView={setViewing} />
            return null
          })}
          {k === lastSec && tale.signoff && (
            <p className="ed-signoff" data-b={flat.length - 1} data-rv="rise" data-unspoken="">
              {tale.signoff}
            </p>
          )}
        </section>
      ))}

      {/* the last story ends on the newsletter: the reading comes to rest there, and the way on is below it */}
      {st.id === 'becoming' && (
        <div className="ed-news">
          <SignUp place="end" edition motion={motion} seen={reading.theirs} />
          <span className="ed-end-stop" data-b={flat.length - 1} data-rest={1.6} data-stop="foot" />
        </div>
      )}
      <div className="ed-end is-tale">
        {st.id !== 'becoming' && <span className="ed-end-stop" data-b={flat.length - 1} data-rest={1.6} data-stop="foot" />}
        <Rise phone={phone} motion={motion} from={index} onNext={onNext} onNight={onNight} />
      </div>
      <Carry phone={phone} from={index} onNext={onNext} onZone={onZone} />

      {viewing && <Viewer id={viewing} onClose={() => setViewing(null)} />}
    </article>
  )
})

/** Where a visitor who came back had stopped: his section's number, or nothing to name. */
const leftOf = (t: TaleData, id: string) => {
  const s = /^[a-z](\d+)/.exec(id)
  return `Read on${s && id[0] !== 'i' && id[0] !== 'r' && t.sections[+s[1]]?.number ? ` from ${t.sections[+s[1]].number}` : ''}`
}

/** A section's name over its passages. The Life's sections are named by their headings (its kicks are their numerals). */
const nameOf = (t: TaleData, s: TaleData['sections'][number]) => (t.id === 'life' ? [s.kick, s.heading] : [s.number, s.kick]).filter(Boolean).join(' · ')

/** Where the reader is, for the wheel: the section under the story's name, its passages as ticks. */
function whereOf(t: TaleData, f: Flat): Where {
  if (f.kind === 'title') return { sub: '', n: 0, at: -1, dim: false, step: 0 }
  const s = f.sec >= 0 ? t.sections[f.sec] : null
  // at its opening the section's name is beside its number already
  const sub = !s ? '' : f.kind === 'open' ? s.number : besideWheel(nameOf(t, s))
  return { sub, n: f.n > 1 ? f.n : 0, at: f.p, dim: f.block?.kind === 'verse', step: f.step }
}

/** A picture of Chapter VI printed into the paper beside the words (computers): a new layer over the last, which goes. */
function printIn(host: HTMLElement, k: PrintKey, motion: boolean, read = false) {
  for (const old of [...host.children] as HTMLElement[]) {
    if (old.classList.contains('is-leaving')) continue
    old.classList.add('is-leaving')
    old.querySelector('video')?.pause()
    window.setTimeout(() => old.remove(), 900)
  }
  const layer = document.createElement('div')
  layer.className = vintageOf(k) ? 'ed-print is-vintage' : 'ed-print'
  const film = motion ? filmOf(k, host.getBoundingClientRect().height) : null
  const pos = PRINT_AT[k] ?? focusOf(k, true)
  if (film) {
    const v = document.createElement('video')
    v.muted = true
    v.loop = true
    v.playsInline = true
    v.poster = stillOf(k, 1200)
    const at = startOf(k)
    if (at) v.addEventListener('loadedmetadata', () => (v.currentTime = at), { once: true })
    v.src = film
    v.style.objectPosition = pos
    v.setAttribute('aria-hidden', 'true')
    layer.append(v)
    void v.play().catch(() => {})
  } else {
    const img = new Image()
    img.decoding = 'async'
    img.alt = altOf(k)
    img.src = stillOf(k, 1200)
    img.style.objectPosition = pos
    layer.append(img)
  }
  if (vintageOf(k)) layer.append(grainEl())
  // read aloud, it is washed in by the voice (read.ts)
  if (motion && !read) {
    layer.style.opacity = '0'
    host.append(layer)
    gsap.to(layer, { opacity: 1, duration: 1.1, ease: 'power1.inOut' })
  } else host.append(layer)
  return layer
}

/** The title spreads whose work has generated motion from his own file (content/motion.ts, the artist's decision of
 *  2026-12-10): the clip plays in the work's own sharp part (its live mask) once the still has come. */
const LIVE: Partial<Record<string, ArtworkId>> = { film: 'az02', awakening: 'color', create: 'nirvana', listen: 'ink', explore: 'ornament' }
/** A drawing's clip as ink on the paper, as ed-treat.py lifts the still's lines (line_alpha): its paper measured once
 *  (luminance 214 to 222), a line from 187 down, whole at 105; in his sepia. */
const INK_RGB = [0x36, 0x25, 0x1b]
/** Held from the still while the drawing moves (in the clip's 1316 x 650 pixels, with a feather): Exodus 14:14 and its
 *  words, which the clip garbles mid-loop, and her face (faces and lettering keep their drawing). */
const KEEP = [
  [880, 515, 1300, 630, 18],
  [250, 150, 480, 440, 24],
]
const LINE_LUT = (() => {
  const t = new Uint8ClampedArray(256)
  for (let L = 0; L < 256; L++) {
    const x = Math.min(1, Math.max(0, (187 - L) / 82))
    t[L] = Math.round(x * x * (3 - 2 * x) * 255)
  }
  return t
})()

/** His work's clip in its spread: over the still, faded in once it plays (a drawing: its lines drawn as ink on the
 *  paper each frame, the still's lines giving way to them); only while on screen. It loads as it is made (played for a
 *  moment and paused, since an iPhone loads a clip only once it has played) and comes at `start`. */
function liveIn(host: HTMLElement, src: string, lines: string | null, small: boolean, still: HTMLElement | null) {
  const v = document.createElement('video')
  v.muted = true
  v.loop = true
  v.playsInline = true
  v.preload = 'auto'
  v.setAttribute('aria-hidden', 'true')
  v.src = src
  let going = false
  let shown = false
  const show = () => {
    if (shown || !going) return
    shown = true
    gsap.to(host, { opacity: 1, duration: 1.4, ease: 'power1.inOut' })
    if (lines && still) gsap.to(still, { opacity: 0, duration: 1.4, ease: 'power1.inOut' })
  }
  let raf = 0
  let on = true
  if (lines) {
    const cv = document.createElement('canvas')
    const W = small ? 658 : 1316
    const H = small ? 325 : 650
    cv.width = W
    cv.height = H
    host.append(cv)
    const g = cv.getContext('2d', { willReadFrequently: true })!
    // what is held: its weight per pixel, and the still's own lines there
    const k = W / 1316
    const kw = new Uint8Array(W * H)
    for (const [x0, y0, x1, y1, f] of KEEP) {
      const r = (t: number) => Math.min(1, Math.max(0, t / (f * k)))
      for (let y = Math.floor(y0 * k); y < Math.ceil(y1 * k); y++)
        for (let x = Math.floor(x0 * k); x < Math.ceil(x1 * k); x++) {
          const w = Math.round(255 * r(x - x0 * k) * r(x1 * k - x) * r(y - y0 * k) * r(y1 * k - y))
          if (w > kw[y * W + x]) kw[y * W + x] = w
        }
    }
    let sa: Uint8ClampedArray | null = null
    const im = new Image()
    im.decoding = 'async'
    im.src = lines
    void im.decode().then(
      () => {
        const c2 = document.createElement('canvas')
        c2.width = W
        c2.height = H
        const g2 = c2.getContext('2d', { willReadFrequently: true })!
        g2.drawImage(im, 0, 0, W, H)
        const d = g2.getImageData(0, 0, W, H).data
        sa = new Uint8ClampedArray(W * H)
        for (let j = 0; j < W * H; j++) sa[j] = d[4 * j + 3]
      },
      () => {},
    )
    let last = -1
    const draw = () => {
      raf = 0
      if (!on || !going || v.paused) return
      if (sa && v.readyState >= 2 && v.currentTime !== last) {
        last = v.currentTime
        g.drawImage(v, 0, 0, W, H)
        const d = g.getImageData(0, 0, W, H)
        const p = d.data
        for (let i = 0, j = 0; i < p.length; i += 4, j++) {
          let a = LINE_LUT[(54 * p[i] + 183 * p[i + 1] + 19 * p[i + 2]) >> 8]
          const w = kw[j]
          if (w) a = (a * (255 - w) + sa[j] * w + 127) / 255
          p[i] = INK_RGB[0]
          p[i + 1] = INK_RGB[1]
          p[i + 2] = INK_RGB[2]
          p[i + 3] = a
        }
        g.putImageData(d, 0, 0)
        show()
      }
      raf = requestAnimationFrame(draw)
    }
    v.addEventListener('playing', () => {
      if (!raf) raf = requestAnimationFrame(draw)
    })
  } else {
    host.append(v)
    v.addEventListener('playing', show)
  }
  // loading: played for a moment, unseen, then held
  void v.play().then(
    () => !going && v.pause(),
    () => {},
  )
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => {}) : v.pause()))
  const start = () => {
    if (going || !on) return
    going = true
    v.pause()
    v.currentTime = 0
    io.observe(host)
  }
  const stop = () => {
    on = false
    cancelAnimationFrame(raf)
    io.disconnect()
    v.pause()
    v.removeAttribute('src')
    v.load()
    gsap.killTweensOf([host, still].filter((x) => x))
    host.replaceChildren()
    host.style.opacity = '0'
    if (still) still.style.opacity = ''
  }
  return { start, stop }
}

/** The title spread. */
function Spread({
  tale,
  index,
  phone,
  motion,
  entering,
  typed,
  onOver,
  left: leftAt,
  onLeft,
}: {
  tale: TaleData
  index: number
  phone: boolean
  motion: boolean
  entering: boolean
  typed: boolean
  onOver: (on: boolean) => void
  /** "Read on from IV", for a visitor who stopped there. */
  left: string | null
  onLeft: () => void
}) {
  const st = STORIES[index]
  const C = (phone ? P : D)[tale.id]!
  const ref = useRef<HTMLElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const numRef = useRef<SVGSVGElement>(null)
  const filmRef = useRef<HTMLDivElement>(null)
  const vidRef = useRef<HTMLVideoElement>(null)
  const liveRef = useRef<HTMLDivElement>(null)
  const clip = LIVE[tale.id] ? motionOf(LIVE[tale.id]!) : null
  /** E2: the reader has left the first screen (Bell Rock's foot in the paper). */
  const [away, setAway] = useState(false)
  const S = tale.title.work ? spread(tale.id) : tale.id === 'life' ? spread('life') : null
  const wires = tale.id === 'design'
  const art = C.art && (S || C.art.h) ? { ...C.art, h: C.art.h ?? (C.art.w * S!.img[1]) / S!.img[0] } : null
  const night = tale.ground === 'night'
  const dark = tale.ground !== 'paper'
  // Phones: the screen's height with its bars shown, in board pixels (fit), and where the name begins in its column,
  // below the kicker as it wraps, once Couture has loaded: the spread is fitted before it first shows.
  const room = useRoom(phone)
  const [parts, setParts] = useState<ColParts | null>(null)
  const ready = typed && (!phone || (room !== null && parts !== null))

  // the name's lines, fitted to the column, all at one size
  const lines = useMemo(() => {
    const ls = tale.title.name.flatMap((l) => {
      if (!C.split || tale.title.name.length > 1 || !l.t.includes(' ')) return [l]
      const at = l.t.lastIndexOf(' ')
      return [{ ...l, t: l.t.slice(0, at) }, { ...l, t: l.t.slice(at + 1) }]
    })
    if (!typed) return { ls, size: C.max }
    const size = Math.min(C.max, ...ls.map((l) => fitBlack(l.t, C.col.width, 0).size))
    return { ls, size: Math.floor(size * 10) / 10 }
  }, [tale, C, typed])

  useLayoutEffect(() => {
    const col = ref.current?.querySelector<HTMLElement>('.ed-spread-col')
    const h = col?.querySelector<HTMLElement>('.ed-spread-name')
    const gap = col?.querySelector<HTMLElement>('.ed-spread-gap')
    if (!phone || !typed || !room || !col || !h || !gap) return
    const next = { kick: h.offsetTop / room.u, rest: (col.offsetHeight - gap.offsetTop - gap.offsetHeight) / room.u }
    setParts((p) => (p && Math.abs(p.kick - next.kick) < 0.5 && Math.abs(p.rest - next.rest) < 0.5 ? p : next))
  }, [phone, typed, room])
  const lack = room ? lackOf(room.u, room.vh) : 0
  const G: Fit =
    phone && parts ? fit(C, art, lack, parts, lines.ls.length * lines.size * 0.9) : { art, num: C.num, colTop: C.col.top, k: 1, gap: 0, lift: 0 }

  // The arrival: the work blooms in along his wash; the number draws itself on the song's beat with its note; the name
  // grows from Imbue's hairline to its Black; his words rise after it.
  useLayoutEffect(() => {
    const host = artRef.current
    const el = ref.current
    if (!el || !ready) return
    const come = entering && motion
    const paths = numRef.current?.querySelectorAll('path') ?? []
    const name = el.querySelectorAll('.ed-nl')
    const rest = el.querySelectorAll('[data-tr]')
    let gone = false
    let drawn: Wire | null = null
    const artIn = (m: boolean) => {
      if (wires && host) {
        void import('./ui/wire').then((w) => {
          if (gone) return
          drawn = w.wire(host, phone, motion)
          drawn.start()
        })
        return
      }
      if (!host || !S) return
      const layer = layerIn(host, S.src, S.arr, m, tale.id === 'life' ? '' : alt(tale.title.work), 2.6)
      if (tale.id === 'life') layer.dataset.still = ''
    }
    const tl = gsap.timeline({ paused: !come })
    if (come) {
      if (paths.length) gsap.set(paths, { strokeDashoffset: 1 })
      gsap.set(name, { fontWeight: 100, opacity: 0 })
      gsap.set(rest, { opacity: 0, y: 20 })
      if (filmRef.current) gsap.set(filmRef.current, { opacity: 0 })
      tl.call(() => artIn(true), [], 0.45)
      const at = beatAt(1.15)
      tl.call(() => audio.navNote(index, 0.4), [], at)
      if (paths.length) tl.to(paths, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut', stagger: 0.06 }, at)
      tl.to(name, { opacity: 1, duration: 0.6, stagger: 0.12 }, at + (paths.length ? 0.35 : 0))
      tl.to(name, { fontWeight: 900, duration: 1.6, ease: 'power2.inOut', stagger: 0.12 }, at + (paths.length ? 0.35 : 0))
      tl.to(rest, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.1 }, at + 0.8)
      if (filmRef.current) tl.to(filmRef.current, { opacity: 1, duration: 1.6, ease: 'power1.inOut' }, 3.1)
      tl.play()
    } else {
      artIn(false)
      if (paths.length) gsap.set(paths, { strokeDashoffset: 0 })
    }
    return () => {
      gone = true
      tl.kill()
      drawn?.end()
      host?.replaceChildren()
    }
    // the title arrives once, when the story opens (or the layout changes)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, ready])

  // Phones (the phone board's B3 and E2): while the title's picture runs under the wheel at the foot, the wheel stands in
  // it in cream, with no fall of paper under it.
  useEffect(() => {
    const el = artRef.current
    if (!phone || !el || !OVER.has(tale.id)) return
    let raf = 0
    let was: boolean | null = null
    const check = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const on = r.bottom > innerHeight - 30 && r.top < innerHeight - 160 && !(tale.id === 'life' && away)
      if (on !== was) onOver((was = on))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    check()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
      onOver(false)
    }
  }, [phone, tale.id, onOver, away])

  // E2: once the reader leaves the first screen, the paper takes Bell Rock's foot along his wash (ed.css; the first
  // screen stays the board's), and back at the top it returns.
  useEffect(() => {
    const el = ref.current
    if (!el || tale.id !== 'life') return
    let raf = 0
    let was = false
    const check = () => {
      raf = 0
      const now = el.getBoundingClientRect().top < -2
      if (now === was) return
      was = now
      setAway(now)
      if (motion) gsap.to(el, { '--foot': now ? 1 : 0, duration: now ? 0.9 : 0.6, ease: 'power2.inOut', overwrite: true })
      else gsap.set(el, { '--foot': now ? 1 : 0 })
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    check()
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', onScroll)
      gsap.killTweensOf(el)
    }
  }, [tale.id, motion])

  // His work's generated motion: once the still has bloomed in (or at once, when the story opens without its arrival),
  // the clip comes over it in the work's own sharp part. Not with reduced motion, nor when saving data. Arriving, the
  // clip loads once the still has come (at most 2.5 s), so it is ready at its moment.
  useEffect(() => {
    const host = liveRef.current
    if (!host || !clip || !motion || !ready || saving()) return
    let made: ReturnType<typeof liveIn> | null = null
    let gone = false
    const make = () =>
      (made ??= liveIn(host, import.meta.env.BASE_URL + clipFile(clip), tale.id === 'listen' ? spread('listen').src : null, phone, artRef.current))
    if (entering) void Promise.race([ahead(S, true), wait(2500)]).then(() => !gone && make())
    const t = window.setTimeout(() => make().start(), entering ? 3600 : 700)
    return () => {
      gone = true
      window.clearTimeout(t)
      made?.stop()
    }
    // the clip comes once the story has opened (or the layout changes)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, ready, motion, clip])

  // The Life's film plays in its print while the spread is on screen.
  useEffect(() => {
    const v = vidRef.current
    if (!v) return
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && motion ? void v.play().catch(() => {}) : v.pause()))
    io.observe(v)
    return () => io.disconnect()
  }, [motion])

  const O = G.num ? outlineFigures(st.n, G.num.x, G.num.top, G.num.cap) : null
  const fa = G.art
  const bw = phone ? 390 : 1440
  const bh = phone ? 844 : 900
  const numColour = night ? 'var(--cream)' : dark ? st.tone : st.tone
  const nameColour = night ? 'var(--cream)' : dark ? 'var(--ink)' : tale.title.name.some((l) => l.tone) ? 'var(--ink)' : st.tone
  const toneColour = dark ? st.tone : tale.id === 'life' ? st.text : st.tone
  const T = tale.title
  const b3 = tale.id === 'breaking'
  const e2 = tale.id === 'life'

  return (
    <header
      ref={ref}
      className={`ed-spread is-${tale.id}${ready ? ' is-typed' : ''}`}
      data-b={0}
      style={{ minHeight: `max(100svh, ${px(C.h - G.lift)})`, ...(e2 ? { ['--foot-mask' as string]: `url(${LIFE_FOOT})`, ['--foot-h' as string]: `${(LIFE_FOOT_H * 100).toFixed(2)}%` } : null) }}
    >
      {fa && (
        <div
          ref={artRef}
          className={`ed-spread-art${e2 ? ' is-vintage' : ''}`}
          style={{ left: left(fa.x), top: top(fa.y, phone), width: px(fa.w), height: px(fa.h) }}
          role={e2 ? undefined : 'img'}
          aria-label={e2 ? undefined : wires ? WIRES : alt(T.work)}
        />
      )}
      {clip && fa && motion && (
        <>
          <div
            ref={liveRef}
            className={`ed-spread-live${tale.id === 'listen' ? ' is-lines' : ''}`}
            style={{ left: left(fa.x), top: top(fa.y, phone), width: px(fa.w), height: px(fa.h), opacity: 0, ['--mask' as string]: `url(${liveMask(tale.id)})` }}
            aria-hidden="true"
          />
        </>
      )}
      {e2 && fa && (
        <div
          ref={filmRef}
          className="ed-spread-film is-vintage"
          style={{ left: left(fa.x), top: top(fa.y, phone), width: px(fa.w), height: px(fa.h), ['--mask' as string]: `url(${LIFE_MASK})` }}
          aria-hidden="true"
        >
          <video ref={vidRef} src={`${LIFE}bell-rock-${filmQ(phone ? 0 : innerHeight * 0.82)}.mp4`} muted loop playsInline preload="metadata" />
          <i className="ed-grain" style={grainStyle} />
        </div>
      )}
      {e2 && fa && T.media && (
        // its credit on the paper beside it: at its foot on the left (computers), under the byline (phones)
        <p
          className="ed-credit ed-spread-credit"
          data-tr=""
          style={phone ? { left: left(24), top: px(340), width: px(300) } : { left: left(96), top: top(836, false), width: px(236), textAlign: 'right' }}
        >
          {creditOf(T.media)}
        </p>
      )}
      {O && (
        <svg ref={numRef} className="ed-spread-n" viewBox={`0 0 ${bw} ${bh}`} style={{ width: px(bw), height: px(bh), top: phone ? 0 : 'calc(var(--oy) * 0.5)' }} aria-hidden="true">
          {O.digits.map((d, i) => (
            <g key={i} transform={`translate(${d.x} ${d.y}) scale(${d.k})`} strokeWidth={(phone ? 1.25 : 1.45) / d.k} stroke={numColour}>
              {d.paths.map((p, j) => (
                <path key={j} d={p} pathLength={1} />
              ))}
            </g>
          ))}
        </svg>
      )}
      <div
        className={`ed-spread-col${b3 ? ' is-b3' : ''}${e2 ? ' is-e2' : ''}`}
        style={{ left: left(C.col.left), top: top(G.colTop, phone), width: px(C.col.width), ['--sub' as string]: px(C.sub), ['--lead' as string]: px(C.lead) }}
      >
        {T.kick && !b3 && !e2 && (
          <p className="ed-h4 ed-spread-kick" data-tr="">
            {T.kick}
          </p>
        )}
        <h2 id="ed-story-title" className="ed-spread-name" tabIndex={-1} style={{ fontSize: px(lines.size * G.k), color: nameColour }}>
          <span className="sr-only">
            {st.n} {b3 || e2 ? `${T.kick}. ` : ''}
          </span>
          {lines.ls.map((l, i) => (
            <span key={i} className="ed-nl" style={l.tone ? { color: toneColour } : undefined}>
              {l.t}
            </span>
          ))}
        </h2>
        <span data-say="title" />
        <i className="ed-spread-gap" style={{ height: px(G.gap) }} />
        {T.sub && (
          <p className="ed-spread-sub" data-tr="" data-say="sub">
            {typeset(T.sub)}
          </p>
        )}
        {T.lead && (
          <p className={b3 ? 'ed-spread-sub' : 'ed-spread-lead'} data-tr="" data-say="lead">
            {typeset(T.lead)}
          </p>
        )}
        {T.by && (
          <p className="ed-h6 ed-spread-by" data-tr="">
            {phone
              ? T.by.split(' | ').map((x, i) => (
                  <span key={i} className="ed-nl">
                    {x}
                  </span>
                ))
              : T.by}
          </p>
        )}
        {/* a story that is its title: the work is looked at a while before the page goes on */}
        {!tale.sections.length && <span data-rest={3.4} style={{ position: 'absolute', top: 0 }} />}
        {leftAt && (
          <button type="button" className="ed-lab ed-left" onClick={onLeft}>
            {leftAt}
          </button>
        )}
      </div>
    </header>
  )
}

/** A section's opening (the board's C1, by story): its number growing from Imbue's hairline to its Black on the beat,
 * over The Breaking's seal in its scenes; its name, then his heading or his signature typography and his line. */
function Opening({ i, tale, k, index, phone }: { i: number; tale: TaleData; k: number; index: number; phone: boolean }) {
  const s = tale.sections[k]
  const breaking = tale.id === 'breaking'
  const R = phone ? 160 : 330
  const long = s.number.length > 2
  return (
    <div className={`ed-open is-${tale.id}${breaking && k >= MENDS ? ' is-gold' : ''}`} data-b={i} style={tale.id === 'beginning' ? ({ '--amber': WORLD_TONES[k], '--amber-t': WORLD_TONES[k] } as CSSProperties) : undefined}>
      {breaking && (
        <div className="ed-open-seal ed-bseal" data-rv="seal">
          <VoiceSeal scene={k} />
        </div>
      )}
      {s.number && (
        <svg className="ed-open-n" viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} aria-hidden="true">
          <text
            data-rv="num"
            data-k={index}
            textAnchor="middle"
            x="0"
            y={phone ? (long ? 44 : 60.6) : long ? 90 : 125}
            fontSize={phone ? (long ? 120 : 168) : long ? 250 : 346.7}
            letterSpacing={phone ? 2 : 4}
          >
            {s.number}
          </text>
        </svg>
      )}
      <div className="ed-open-col">
        <h3 id={`ed-${s.id}`} className="ed-h4 ed-kick">
          {s.number && <span className="sr-only">{s.number}. </span>}
          <span data-say={`t${k}`}>{s.kick}</span>
        </h3>
        {s.heading && (
          <p className={`ed-hd is-${sizeOf(s.heading)}`} data-say={`h${k}`} data-head="">
            {typeset(s.heading)}
          </p>
        )}
        {s.sig && (
          <p className="ed-hd is-sig" data-say={`h${k}`} data-head="" data-unspoken="">
            {s.sig.map((l, j) => (
              <span key={j}>{l}</span>
            ))}
          </p>
        )}
        {s.after && (
          <p className="ed-lead ed-after" data-say={`a${k}`}>
            {typeset(s.after)}
          </p>
        )}
        {s.lead && (
          <p className="ed-lead" data-say={`l${k}`}>
            {typeset(s.lead)}
          </p>
        )}
      </div>
    </div>
  )
}

/** A block of his words, a statement, a verse or an exhibit. */
function BlockView({
  i,
  f,
  tale,
  phone,
  motion,
  onStudio,
  onView,
}: {
  i: number
  f: Flat
  tale: TaleData
  phone: boolean
  motion: boolean
  onStudio?: () => void
  onView: (id: ArtworkId) => void
}) {
  const b = f.block!
  const s = f.sec >= 0 ? tale.sections[f.sec] : null
  const label = s ? nameOf(tale, s) : ''
  const world = tale.id === 'beginning' && f.sec >= 0 ? ({ '--amber': WORLD_TONES[f.sec], '--amber-t': WORLD_TONES[f.sec] } as CSSProperties) : undefined
  if (b.kind === 'pass') {
    // a run of short lines, each standing alone: "Standing. Walking. Getting dressed."
    const cries = !few(b.paras) && b.paras.filter(short).length > 2
    const litany = b.paras.length > 2 && b.paras.every((p) => p.trim().split(/\s+/).length <= 3)
    // The Breaking's last three lines, each growing to its full weight
    const last = tale.id === 'breaking' && f.sec === tale.sections.length - 1 && f.p >= f.n - 3
    const ui = phone && tale.id === 'design' && f.sec >= 0
    const art = phone && (b.blot || f.frame || ui)
    return (
      <div className={`ed-pass${few(b.paras) ? ` is-large${b.paras.join(' ').length > 64 ? ' is-many' : ''}` : ''}${last ? ' is-last' : ''}${art ? ' has-art' : ''}${ui ? ' has-ui' : ''}`} data-b={i} style={world}>
        {phone && b.blot && <Blot work={b.blot} motion={motion} />}
        {phone && f.frame && <PrintBlot k={f.frame} motion={motion} />}
        {phone && f.frame && creditOf(f.frame) && <p className="ed-credit ed-pcredit">{creditOf(f.frame)}</p>}
        {label && (
          <p className="ed-h4 ed-kick" aria-hidden="true">
            {label}
          </p>
        )}
        {f.n > 1 && (
          <span className="sr-only">
            Passage {f.p + 1} of {f.n}
          </span>
        )}
        {last ? (
          <p className="ed-hd" data-say={f.say} data-head="">
            {typeset(b.paras.join(' '))}
          </p>
        ) : (
          <div className={`ed-words${litany ? ' is-litany' : ''}`} data-say={f.say}>
            {b.paras.map((x, j) => (
              <p key={j} className={cries && short(x) ? 'is-cry' : undefined}>{typeset(x)}</p>
            ))}
          </div>
        )}
      </div>
    )
  }
  if (b.kind === 'state') {
    const [first, ...rest] = b.paras
    return (
      <div className={`ed-state${phone && b.blot ? ' has-art' : ''}`} data-b={i}>
        {phone && b.blot && <Blot work={b.blot} motion={motion} />}
        {rest.length > 0 && (
          <p className="ed-h4 ed-state-kick" data-say={`${f.say}.k`}>
            {first}
          </p>
        )}
        {(rest.length ? rest : [first]).map((x, j) => (
          <p key={j} className={`ed-hd is-${sizeOf(x)}`} data-say={f.say} data-head="">
            {x}
          </p>
        ))}
      </div>
    )
  }
  if (b.kind === 'verse') {
    const len = b.paras.join(' ').length
    return (
      <div className="ed-verse-block is-seal" data-b={i}>
        <blockquote className={`ed-verse${len > 170 ? ' is-longer' : len > 60 ? ' is-long' : ''}`} data-say={f.say}>
          {b.paras.map((v, j) => (
            <p key={j}>{typeset(v)}</p>
          ))}
          <cite className="cite">{b.cite}</cite>
        </blockquote>
        <div className="ed-verse-art" data-rv="seal" data-last="">
          <Seal id={`ed-t${i}`} R={phone ? 160 : 310} cite={b.cite!} />
          {tale.id === 'breaking' && <Seams />}
        </div>
      </div>
    )
  }
  return <Exhibit i={i} f={f} b={b} tale={tale} phone={phone} motion={motion} onStudio={onStudio} onView={onView} />
}

/** Phones: a picture of Chapter VI printed into the paper above his words, where its frame changes. */
function PrintBlot({ k, motion }: { k: PrintKey; motion: boolean }) {
  const film = motion ? filmOf(k) : null
  const pos = PRINT_AT[k] ?? focusOf(k, false)
  const old = vintageOf(k)
  const at = startOf(k)
  return (
    <figure className={`ed-blot ed-pblot${old ? ' is-vintage' : ''}`} style={{ ['--mask' as string]: `url(${PRINT.p})` }}>
      {film ? (
        <video
          className="ed-film"
          src={film}
          poster={stillOf(k, 960)}
          muted
          loop
          playsInline
          preload="none"
          style={{ objectPosition: pos }}
          aria-hidden="true"
          onLoadedMetadata={at ? (e) => (e.currentTarget.currentTime = at) : undefined}
        />
      ) : (
        <img src={stillOf(k, 960)} alt={altOf(k)} loading="lazy" decoding="async" style={{ objectPosition: pos, ...(motion ? { opacity: 0 } : null) }} />
      )}
      {old && <i className="ed-grain" style={grainStyle} aria-hidden="true" />}
    </figure>
  )
}

/** The narrator's lines in an exhibit, and what the page stands at in silence, for how long at least. */
const EX_SAY: Partial<Record<string, [string, string][]>> = {
  brands: [['.dz-brand-list', 'n']],
  case: [['.dz-case-name', 'n'], ['.dz-case-title', 't'], ['.dz-case-about', 'a']],
  disciplines: [['.dz-disc-title', 'n']],
  directory: [['.dz-dir-title', 'n']],
  gateway: [['.dz-gate-statement', 'n']],
}
const EX_REST: Partial<Record<string, [string, number]>> = {
  case: ['.dz-work', 3.2],
  disciplines: ['.dz-ring-stage', 4],
  system: ['.dz-exhibit', 5],
  directory: ['.dz-dir', 4.5],
}

/** The exhibits: I create's watercolour studio; Beyond the Interface's opening and its exhibits (his brands, case
 * studies, disciplines, the design system, the directory, the gateway: DesignChapter.tsx's own, set in Couture on
 * black); the gallery. */
function Exhibit({
  i,
  f,
  b,
  tale,
  phone,
  motion,
  onStudio,
  onView,
}: {
  i: number
  f: Flat
  b: TBlock
  tale: TaleData
  phone: boolean
  motion: boolean
  onStudio?: () => void
  onView: (id: ArtworkId) => void
}) {
  const [kind, id = ''] = (b.ex ?? '').split(':')
  const ref = useRef<HTMLDivElement>(null)
  // what is said of it, and what the page stands at (DesignChapter.tsx is the exhibition's too: marked here)
  useLayoutEffect(() => {
    for (const [sel, name] of EX_SAY[kind] ?? []) {
      const el = ref.current?.querySelector<HTMLElement>(sel)
      if (el) el.dataset.say = `${f.say}.${name}`
    }
    const [sel, s] = EX_REST[kind] ?? []
    const el = sel ? ref.current?.querySelector<HTMLElement>(sel) : null
    if (el) {
      el.dataset.rest = String(s)
      el.dataset.stop = 'middle'
    }
  }, [kind, f.say])
  if (kind === 'studio')
    return (
      <div className="ed-ex ed-studio" data-b={i} data-rest={2.6} data-stop="middle">
        <button className="ed-studio-go" data-rv="rise" onClick={onStudio} disabled={!onStudio}>
          <span className="ed-studio-name">Paint in watercolour</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    )
  if (kind === 'opening') return <DesignOpening i={i} say={f.say} />
  if (kind === 'gallery') return <Gallery i={i} phone={phone} motion={motion} onView={onView} />
  const props = { className: `dz-exhibit dz-${kind} is-current`, 'data-movement': b.step, inert: undefined }
  let ex = null
  if (kind === 'brands') ex = <Brands {...props} group={id} />
  else if (kind === 'case') {
    const c = caseOf(id)
    ex = c ? <Case {...props} study={c} /> : null
  } else if (kind === 'disciplines') ex = <Disciplines {...props} />
  else if (kind === 'system') ex = <SystemDemo {...props} />
  else if (kind === 'directory') ex = <Directory {...props} />
  else if (kind === 'gateway') ex = <Gateway {...props} />
  if (!ex) return null
  return (
    <div ref={ref} className={`ed-ex ed-dz is-${kind}`} data-b={i} data-story={tale.id}>
      {ex}
    </div>
  )
}

/** Beyond the Interface opens on his own mock-up (2026-12-11): ART. MUSIC. DESIGN., his figures, his line and NNDESIGN.CO,
 * set in Couture in his gold on black. */
function DesignOpening({ i, say }: { i: number; say: string }) {
  const O = CHAPTER_III.opening
  return (
    <div className="ed-ex ed-dopen" data-b={i}>
      <p className="ed-h6 ed-dopen-crumb" data-rv="rise">
        {O.crumb.join(' / ')}
      </p>
      <p className="ed-dopen-words ed-hd" data-say={`${say}.w`} data-head="">
        {O.words.map((w, j) => (
          <span key={w} className={j === O.words.length - 1 ? 'is-gold' : undefined} data-ink={j === O.words.length - 1 ? '' : undefined}>
            {w}
          </span>
        ))}
      </p>
      <dl className="ed-dopen-stats">
        {O.stats.map((s, j) => (
          <div key={s.label} data-say={`${say}.s${j}`}>
            <dt data-ink="">{s.value}</dt>
            <dd className="ed-lab">{s.label}</dd>
          </div>
        ))}
      </dl>
      <p className="ed-dopen-line" data-say={`${say}.l`}>
        {O.line}
      </p>
      <a className="ed-dopen-link" href={O.link.url} target="_blank" rel="noopener noreferrer" data-rv="rise" data-d="0.4">
        <span className="ed-dopen-site">{O.link.label}</span>
        <span className="ed-lab">
          {O.link.caption} <span aria-hidden="true"><Arrow /></span>
        </span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  )
}

/** Still becoming: the gallery on black (the board's E3), every work printed into the black, nearly whole (only its
 * outer edge his wash), its words beside it and the work whole a tap away. */
function Gallery({ i, phone, motion, onView }: { i: number; phone: boolean; motion: boolean; onView: (id: ArtworkId) => void }) {
  return (
    <div className="ed-ex ed-gal" data-b={i}>
      <h3 className="sr-only">The collection</h3>
      {COLLECTION_IDS.map((id, k) => {
        const a = ARTWORKS[id]
        const r = a.width / a.height
        // the work as large as its place allows: 820 x 560 board pixels on computers, the width on phones
        const [mw, mh] = phone ? [366, 440] : [820, 560]
        const w = Math.min(mw, mh * r)
        const h = w / r
        return (
          <figure key={id} className={`ed-gal-item${k % 2 ? ' is-right' : ''}`} data-rest={3.4} data-stop="middle">
            <div className="ed-gal-work" style={{ width: px(w), height: px(h), ['--mask' as string]: `url(${PRINT.g})` }}>
              <img src={`${ART_BASE}${a.file}`} alt={a.alt} loading="lazy" decoding="async" style={motion ? { opacity: 0 } : undefined} onLoad={(e) => motion && gsap.to(e.currentTarget, { opacity: 1, duration: 1.2, ease: 'power1.inOut' })} />
            </div>
            <figcaption className="ed-gal-col">
              <span className="ed-lab ed-gal-kick">Still becoming</span>
              <span className="ed-gal-d">{a.alt}</span>
              <button className="ed-lab ed-gal-go" onClick={() => onView(id)}>
                View the whole work
              </button>
            </figcaption>
          </figure>
        )
      })}
    </div>
  )
}

/** A work whole, on black, over the page (Escape or Close): a modal dialog in the top layer, above the bar, as the
 * Menu is; focus goes back where it was. A close event that arrives while the dialog is open again is stale (React's
 * strict mode closes and reopens it on mount, and the close event is queued), so it is ignored. */
function Viewer({ id, onClose }: { id: ArtworkId; onClose: () => void }) {
  const a = ARTWORKS[id]
  const ref = useRef<HTMLDialogElement>(null)
  const done = useRef(onClose)
  useLayoutEffect(() => {
    done.current = onClose
  })
  useLayoutEffect(() => {
    const d = ref.current
    if (!d) return
    const back = document.activeElement as HTMLElement | null
    if (!d.open) d.showModal()
    return () => {
      if (d.open) d.close()
      back?.focus?.({ preventScroll: true })
    }
  }, [])
  return (
    <dialog ref={ref} className="ed-viewer" aria-label={a.alt} onClose={() => !ref.current?.open && done.current()}>
      <img src={`${ART_BASE}${a.file}`} alt={a.alt} />
      <button className="ed-lab ed-viewer-close" onClick={() => done.current()}>
        Close
      </button>
    </dialog>
  )
}

export type { CSSProperties }
