/**
 * His mark: the logo of the day. Since 2026-12-22 his BNN Monogram Collection: one monogram on five figures of sacred
 * geometry, the Hexagonal seal, the Merkaba, the Seed of life, the Vesica piscis and the Eightfold compass, one a day
 * in turn (turn.ts; the artist: "I'll want to have all of these used on various days of the week"; the mockup
 * approved: "Build five logos"). The logos before them are kept in archive/logos/.
 *
 * `drawings.json` is his files read by docs/qa/marks.cjs: the figures shape for shape, and his letters redrawn cleanly
 * on his own measures (docs/qa/logos/monogram.cjs). Every line's weight grows and shrinks with the mark.
 *
 * `detail` is the level of detail for the place. 'Grand' is for the opening of both editions: his letters in their
 * ring alone, since the sacred geometry round them is Ornament.tsx's (2026-12-23). 'Desktop' is his own drawing, for
 * the share card (docs/qa/share-card.cjs). 'Mobile' is for the top
 * bars, the edition's Menu and the chapter cards, and 'Tablet' for the seal pressed into a work: his lines heavier,
 * his letters 11% larger, his smallest rings and dots left out, so BNN reads where the logo is small (the artist,
 * 2026-12-21: "Please retain the logo lines for the mobile version"; "the monogram isn't clear at all on smaller
 * sizes").
 */
import { createElement, useId, type CSSProperties } from 'react'
import DATA from './drawings.json'
import { markToday } from './turn'

/** His files' levels, and the opening's own. */
type Level = 'Mobile' | 'Tablet' | 'Desktop'
export type Detail = Level | 'Grand'
/** A shape's line: its weight, and its strength where his file draws it fainter. */
export type Line = { w: number; o?: number }
export type Shape = ['circle', { cx: number; cy: number; r: number }, Line] | ['polygon', { points: string }, Line] | ['path', { d: string }, Line]
/** One layer of the letters: twelve rails of one width, each a path and, where it has one, the cut it is kept to. */
export type Rails = { w: number; rails: ([string] | [string, string])[] }
/** His monogram, from the back: the metal's dark edge, the metal, the rails of light on it; then his two stars and the
    drop (each its dark edge and itself), and the drop's highlight. */
export type Letters = {
  edge: Rails
  metal: Rails
  rail: Rails
  /** small joins that the metal and its edge fill: their path and its width */
  joins: [string, number]
  /** the cuts the rails are kept to, by name */
  cuts: Record<string, string>
  gems: [string, string][]
  /** the weight of a gem's rim */
  rim: number
  shine: string
  /** the line his gradients run along across the letters: x1, y1, x2, y2 */
  light: number[]
}
/** One logo at one level: the ring round the letters, the figure's lines (kept outside that ring) and the letters. */
export type Drawing = { ring: Shape; draw: Shape[]; letters: Letters }
type Stops = [number, string][]
type Metal = Record<'frame' | 'edge' | 'metal' | 'rail' | 'gem', Stops>
type Data = {
  view: [number, number, number]
  gold: Metal
  white: Metal
  black: Record<'rail' | 'gem', [number, number][]>
  letters: Record<Level, Letters>
  marks: ({ name: string } & Record<Level, { ring: Shape; draw: Shape[] }>)[]
}
const { view, gold, white: platinum, black, letters: LETTERS, marks } = DATA as unknown as Data

/** The square every logo is shown on: x, y and its side. */
export const VIEW = view
const BOX = `${view[0]} ${view[1]} ${view[2]} ${view[2]}`
export const VIEW_BOX = BOX
const at = (m: Data['marks'][number], detail: Level): Drawing => ({ ...m[detail], letters: LETTERS[detail] })
const grand = (m: Data['marks'][number]): Drawing => ({ ring: [m.Desktop.ring[0], m.Desktop.ring[1], { w: 3.4 }] as Shape, draw: [], letters: LETTERS.Desktop })
export const MARKS = marks.map((m) => ({ name: m.name, Mobile: at(m, 'Mobile'), Tablet: at(m, 'Tablet'), Desktop: at(m, 'Desktop'), Grand: grand(m) }))
/** The logo standing today (from 0): one for the whole page, so every place and layer shows the same. */
export const TODAY = markToday(MARKS.length)

const SVG: CSSProperties = { display: 'block', width: '100%', height: '100%', overflow: 'visible' }

/**
 * His gold and his black (the artist, 2026-12-21: "Gold on black only"). Every copy of the logo carries the gradients
 * of both his finishes, read from his files, and is painted in his gold where the place turns it on (`--mk-gold`,
 * reveal.css: where the ground is black), else in the place's ink with his black finish's light on the letters: his
 * greys as white laid thinly over the ink. The switch is a custom property: each copy names its own gradients in its
 * own style attribute (`--mk-line` and so on: the address and then `var(--mk-gold)`, which a place sets to any colour,
 * the paint's fallback, never seen), so where `--mk-gold` is unset the name is invalid and the part takes its ink.
 * The addresses stand in style attributes, never in a style sheet, so every engine finds them in the page itself.
 *
 * `white`: his white finish in the gold's place (both top bars; the opening by night, turn.ts NIGHT).
 */
export function Finish({ id, letters, white = false }: { id: string; letters: Letters; white?: boolean }) {
  const metal = white ? platinum : gold
  const [x1, y1, x2, y2] = letters.light
  const line = { gradientUnits: 'userSpaceOnUse', x1, y1, x2, y2 } as const
  const gem = { cx: 0.34, cy: 0.23, r: 0.82 }
  const stops = (list: Stops) => list.map(([offset, colour]) => <stop key={offset} offset={offset} stopColor={colour} />)
  const light = (list: [number, number][]) => list.map(([offset, o]) => <stop key={offset} offset={offset} stopColor="#fff" stopOpacity={o} />)
  return (
    <>
      <linearGradient id={`${id}line`} gradientUnits="userSpaceOnUse" x1={60} y1={60} x2={940} y2={940}>
        {stops(metal.frame)}
      </linearGradient>
      <linearGradient id={`${id}edge`} {...line}>{stops(metal.edge)}</linearGradient>
      <linearGradient id={`${id}metal`} {...line}>{stops(metal.metal)}</linearGradient>
      <linearGradient id={`${id}rail`} {...line}>{stops(metal.rail)}</linearGradient>
      <linearGradient id={`${id}shine`}>{stops([[0, white ? '#ffffff' : '#fff3d2']])}</linearGradient>
      <radialGradient id={`${id}gem`} {...gem}>{stops(metal.gem)}</radialGradient>
      <linearGradient id={`${id}rail-ink`} {...line}>{light(black.rail)}</linearGradient>
      <radialGradient id={`${id}gem-ink`} {...gem}>{light(black.gem)}</radialGradient>
    </>
  )
}
/** A warm light behind BNN, in his gold, over the figure and under the letters: his black logo on the edition's paper
    (the artist, 2026-12-23: "we'll need to have a glow behind the bNN so it stands out more"; from two lights on a
    mockup, "Gold light"). A plain gradient, no filter, so every engine draws the same light. It shows only where the
    logo is black: `--mk-glow` (ed.css). */
const GLOW: [number, string, number][] = [[0, '#fff2cd', 1], [0.4, '#ffeebf', 0.97], [0.58, '#ffe5a9', 0.86], [0.68, '#ffdd97', 0.55], [0.84, '#ffe1a2', 0.17], [1, '#ffe9b8', 0]]
export function Glow({ id, className, style }: { id: string; className?: string; style?: CSSProperties }) {
  return (
    <>
      <radialGradient id={`${id}glow`}>
        {GLOW.map(([offset, colour, o]) => (
          <stop key={offset} offset={offset} stopColor={colour} stopOpacity={o} />
        ))}
      </radialGradient>
      <circle className={className} cx={500} cy={500} r={430} style={{ ...style, fill: `url(#${id}glow)`, display: 'var(--mk-glow, none)' }} />
    </>
  )
}
type Part = 'line' | 'edge' | 'metal' | 'rail' | 'gem' | 'shine'
/** A copy's names for its gold, for its <svg>'s style. */
export const finish = (id: string) =>
  Object.fromEntries((['line', 'edge', 'metal', 'rail', 'gem', 'shine'] as Part[]).map((k) => [`--mk-${k}`, `url(#${id}${k}) var(--mk-gold)`])) as CSSProperties
/** Each part's paint. `flat`: the whole logo in the place's one colour. */
export const paints = (id: string, flat: boolean): Record<Part, string> =>
  flat
    ? { line: 'currentColor', edge: 'none', metal: 'none', rail: 'currentColor', gem: 'currentColor', shine: 'none' }
    : {
        line: 'var(--mk-line, currentColor)',
        edge: 'var(--mk-edge, currentColor)',
        metal: 'var(--mk-metal, currentColor)',
        rail: `var(--mk-rail, url(#${id}rail-ink))`,
        gem: `var(--mk-gem, url(#${id}gem-ink))`,
        shine: 'var(--mk-shine, rgb(255 255 255 / 0.43))',
      }
/** A light ink (#rrggbb): the place's words stand on a dark ground, and its logo is in his gold (the artist: "Gold on
    black only"); on a light ground the logo keeps the ink. */
export const lightInk = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) > 128
}

/** The rails' cuts, and the mask that keeps the figure's lines outside the ring round the letters. */
export function Cuts({ id, D }: { id: string; D: Drawing }) {
  const c = D.ring[1] as { cx: number; cy: number; r: number }
  return (
    <>
      {Object.entries(D.letters.cuts).map(([name, d]) => (
        <clipPath key={name} id={`${id}${name}`}>
          <path d={d} clipRule="evenodd" />
        </clipPath>
      ))}
      <mask id={`${id}out`} maskUnits="userSpaceOnUse" x={0} y={0} width={1000} height={1000}>
        <rect width={1000} height={1000} fill="#fff" />
        <circle {...c} fill="#000" />
      </mask>
    </>
  )
}
export const cut = (id: string, name?: string) => (name ? `url(#${id}${name})` : undefined)

/**
 * `flat` draws it in one colour, the place's: the figure, the rails and the gems, without the metal round them, so BNN
 * still reads. It is for the seal pressed into a work and for the lights that travel round the logo.
 * `letters={false}` draws the figure alone: the opening's travelling light passes over the line work only.
 */
export function Mark({ detail = 'Mobile', which = TODAY, letters: lettered = true, flat = false, white = false, glow = false }: { detail?: Detail; which?: number; letters?: boolean; flat?: boolean; white?: boolean; glow?: boolean }) {
  // its own names, once for each copy on the page (several stand at once: a layer for the mark, one for its light)
  const id = `mk${useId().replace(/[^A-Za-z0-9]/g, '')}`
  const D = MARKS[which][detail]
  const L = D.letters
  const P = paints(id, flat)
  const shape = ([tag, attrs, line]: Shape, key?: number) => createElement(tag, { key, ...attrs, strokeWidth: line.w, strokeOpacity: line.o })
  const layer = (name: 'edge' | 'metal' | 'rail') => (
    <g strokeWidth={L[name].w} style={{ stroke: P[name] }}>
      {L[name].rails.map(([d, c], i) => (
        <path key={i} d={d} clipPath={cut(id, c)} />
      ))}
      {name !== 'rail' && <path d={L.joins[0]} strokeWidth={L.joins[1]} />}
    </g>
  )
  return (
    <svg className="bnn" data-mark={which + 1} viewBox={BOX} style={flat ? SVG : { ...SVG, ...finish(id) }} aria-hidden="true">
      <defs>
        {!flat && <Finish id={id} letters={L} white={white} />}
        <Cuts id={id} D={D} />
      </defs>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: P.line }}>
        <g mask={`url(#${id}out)`}>{D.draw.map(shape)}</g>
        {shape(D.ring)}
      </g>
      {glow && <Glow id={id} />}
      {lettered && (
        <g fill="none" strokeMiterlimit={6}>
          {!flat && layer('edge')}
          {!flat && layer('metal')}
          {layer('rail')}
          {L.gems.map(([edge, gem], i) => (
            <g key={i}>
              {!flat && <path d={edge} style={{ fill: P.edge }} />}
              <path d={gem} strokeWidth={flat ? undefined : L.rim} style={{ fill: P.gem, stroke: P.metal }} />
            </g>
          ))}
          {!flat && <path d={L.shine} fillOpacity={0.68} style={{ fill: P.shine }} />}
        </g>
      )}
    </svg>
  )
}
