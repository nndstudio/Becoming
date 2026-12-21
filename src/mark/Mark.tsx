/**
 * His mark: the logo of the day (the artist, 2026-12-21: "I'd like to use these logo's instead of the other logo's
 * if possible. I think these are higher quality"; "Please tell me we can use these and re animate them"). His two,
 * in turn (turn.ts): 01 his Hexagon and 02 his Star, the letters BNN on a figure of sacred geometry, redrawn from
 * his own pictures in true lines and circles (docs/qa/logos/, approved: "Approve Option 1", "Approve Star"). The
 * four seals before them (2026-12-20) are kept in archive/logos/Four-Sacred-Seals/.
 *
 * Drawn as the files draw it. `drawings.json` is the files read by docs/qa/marks.cjs, with no shape, weight or
 * position changed: the geometry's lines in one weight, cut clear of the letters by the file's own mask, and the
 * letters as filled shapes; the line weights grow and shrink with the mark. Only the colour is the site's:
 * currentColor, so the mark takes each place's ink, in both editions; and where the ground is black, his gold (Gold,
 * below). The view is a square about the drawing's own centre.
 *
 * `detail` is the level of detail for the place: 'Mobile', the boldest, in the top bars and on the chapter cards;
 * 'Tablet' pressed into a work; 'Desktop', every line, for the opening, where it is drawn at about 240 px as it is
 * revealed (Reveal.tsx; the reveal's mockup, approved 2026-12-21), and on the share card (docs/qa/share-card.cjs).
 * Where the logo is small his lines stay and the letters are drawn 1.85 times larger, so BNN reads (the artist,
 * 2026-12-21: "Please retain the logo lines for the mobile version"; "the monogram isn't clear at all on smaller
 * sizes"): Mobile with heavier lines than Tablet, the dots and the finest lines left to Desktop.
 */
import { createElement, useId, type CSSProperties } from 'react'
import DATA from './drawings.json'
import { markToday } from './turn'

export type Detail = 'Mobile' | 'Tablet' | 'Desktop'
export type Shape = ['circle', { cx: number; cy: number; r: number }] | ['polygon', { points: string }] | ['path', { d: string; transform?: string }]
export type Drawing = {
  /** the square shown: x, y and its side, in the drawing's own units */
  view: [number, number, number]
  /** the mask's field: x, y, width, height */
  field: [number, number, number, number]
  /** the shape kept clear round the letters, and how far past it */
  clear: [string, number]
  /** the geometry's line weight */
  line: number
  draw: Shape[]
  letters: ([string] | [string, 'evenodd'])[]
}
type Logo = { name: string } & Record<Detail, Drawing>

export const MARKS = (DATA as unknown as { marks: Logo[] }).marks
/** The logo standing today (from 0): one for the whole page, so every place and layer shows the same. */
export const TODAY = markToday(MARKS.length)

const SVG: CSSProperties = { display: 'block', width: '100%', height: '100%', overflow: 'visible' }

/**
 * His gold (the artist, 2026-12-21: "is there anyway on my logo we can retain the gradients in it?"; the mockup
 * approved: "Gold on black only"). Every copy of the logo carries three gradients, the polished gold of his BNN
 * Metallic pack: the lines' gold, running corner to corner; BNN's, lit from above; and the drop's and the diamonds',
 * each a gem lit from its upper left. They are used only where the place turns them on (`--mk-gold`, reveal.css:
 * where the ground is black); elsewhere every part is painted in the place's ink exactly as before, by the same
 * paint, so the logo on paper is unchanged to the pixel. The switch is a custom property: each copy names its own
 * gradients in its own style attribute (`--mk-l`, `--mk-i`, `--mk-g`: the address and then `var(--mk-gold)`, which
 * a place sets to any colour, the paint's fallback, never seen), so where `--mk-gold` is unset the name is invalid
 * and the part falls back to currentColor. Its addresses stand in style attributes, never in a style sheet, so every
 * engine finds them in the page itself.
 */
const LINE: [number, string][] = [[0, '#c49646'], [0.2, '#f4dba4'], [0.36, '#b1853b'], [0.55, '#e8c57a'], [0.74, '#b88e48'], [0.88, '#cfac5c'], [1, '#b48232']]
const INK: [number, string][] = [[0, '#fff4d6'], [0.35, '#eed098'], [0.7, '#cfaa6d'], [1, '#b1853b']]
const GEM: [number, string][] = [[0, '#fff4d6'], [0.35, '#e8c57a'], [0.75, '#b1853b'], [1, '#8b591d']]
const stops = (list: [number, string][]) => list.map(([offset, colour]) => <stop key={offset} offset={offset} stopColor={colour} />)

/** The three gradients, inside a copy's own <defs> (`id`: the copy's own prefix). */
export function Gold({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}gl`} gradientUnits="userSpaceOnUse" x1={120} y1={60} x2={904} y2={964}>
        {stops(LINE)}
      </linearGradient>
      <linearGradient id={`${id}gi`} gradientUnits="userSpaceOnUse" x1={512} y1={330} x2={512} y2={700}>
        {stops(INK)}
      </linearGradient>
      <radialGradient id={`${id}gg`} cx={0.38} cy={0.32} r={0.8}>
        {stops(GEM)}
      </radialGradient>
    </>
  )
}
/** A copy's names for its gradients, for its <svg>'s style. */
export const golds = (id: string) =>
  ({ '--mk-l': `url(#${id}gl) var(--mk-gold)`, '--mk-i': `url(#${id}gi) var(--mk-gold)`, '--mk-g': `url(#${id}gg) var(--mk-gold)` }) as CSSProperties
/** A light ink (#rrggbb): the place's words stand on a dark ground, and its logo is in his gold (the artist: "Gold on
    black only"); on a light ground the logo keeps the ink. */
export const lightInk = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) > 128
}
/** The paint of his lines, and of each of his letters: BNN in its own gold, the drop and the two diamonds as gems,
    the dots (his Hexagon's Desktop level) as the lines. */
export const LINE_PAINT = 'var(--mk-l, currentColor)'
export const letterPaint = (i: number) => (i === 0 ? 'var(--mk-i, currentColor)' : i <= 3 ? 'var(--mk-g, currentColor)' : LINE_PAINT)

/** `letters={false}` draws his geometry alone: the opening's travelling light passes over the line work only. */
export function Mark({ detail = 'Mobile', which = TODAY, letters: lettered = true }: { detail?: Detail; which?: number; letters?: boolean }) {
  // his mask, once for each copy on the page (several stand at once: a layer for the mark, one for its light)
  const mask = `mk${useId().replace(/[^A-Za-z0-9]/g, '')}`
  const { view, field, clear, line, draw, letters } = MARKS[which][detail]
  const [x, y, width, height] = field
  return (
    <svg className="bnn" data-mark={which + 1} viewBox={`${view[0]} ${view[1]} ${view[2]} ${view[2]}`} style={{ ...SVG, ...golds(mask) }} aria-hidden="true">
      <defs>
        <Gold id={mask} />
      </defs>
      <mask id={mask} maskUnits="userSpaceOnUse" x={x} y={y} width={width} height={height}>
        <rect x={x} y={y} width={width} height={height} fill="#fff" />
        <path d={clear[0]} fill="#000" stroke="#000" strokeWidth={clear[1]} strokeLinejoin="round" />
      </mask>
      <g mask={`url(#${mask})`} fill="none" stroke="currentColor" strokeWidth={line} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: LINE_PAINT }}>
        {draw.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
      </g>
      {lettered && (
        <g fill="currentColor">
          {letters.map(([d, rule], i) => (
            <path key={i} d={d} fillRule={rule} style={{ fill: letterPaint(i) }} />
          ))}
        </g>
      )}
    </svg>
  )
}
