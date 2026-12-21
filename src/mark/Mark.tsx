/**
 * His mark: the logo of the day, from his own files (the artist, 2026-12-20: "BECOMING NN - Four Sacred Seals",
 * "this for both versions"; "use all 4 logo versions and have logo change every 3 days"; "I'll be creating more
 * evolved design for the logo next week but let's use these for now"). The letters BNN on a figure of sacred
 * geometry: Vesica Trinity, Seed of Life, Crystalline Octagon, Rose Window, in turn (turn.ts).
 *
 * Drawn as he drew it. `drawings.json` is his files read by docs/qa/marks.cjs, with no shape, weight or position
 * changed: the geometry's lines in his one weight, cut clear of the letters by his own mask, and the letters as
 * filled shapes; his line weights grow and shrink with the mark. Only the colour is the site's: currentColor, so
 * the mark takes each place's ink, in both editions. The view is a square about the drawing's own centre.
 *
 * `detail` is his level of detail for the place, as on the board he approved: 'Mobile', the boldest, in the top
 * bars and on the chapter cards; 'Tablet' pressed into a work; 'Desktop', the finest, for the opening, where it is
 * drawn at about 240 px as it is revealed (Reveal.tsx; the reveal's mockup, approved 2026-12-21), and on the share
 * card (docs/qa/share-card.cjs). His pack's own note gives the levels by size, of his whole 724 unit canvas: Desktop
 * 160 px or larger, Tablet around 100 to 159, Mobile 64 to 99. The site's view is 604 to 625 of those units, so a
 * mark s px wide equals his file at about 1.16 to 1.2 s. The seal's Tablet is therefore under his Tablet range below
 * about 84 px (52 px on phones): the board's choice, changed only at his word.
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

/** `letters={false}` draws his geometry alone: the opening's travelling light passes over the line work only. */
export function Mark({ detail = 'Mobile', which = TODAY, letters: lettered = true }: { detail?: Detail; which?: number; letters?: boolean }) {
  // his mask, once for each copy on the page (several stand at once: a layer for the mark, one for its light)
  const mask = `mk${useId().replace(/[^A-Za-z0-9]/g, '')}`
  const { view, field, clear, line, draw, letters } = MARKS[which][detail]
  const [x, y, width, height] = field
  return (
    <svg className="bnn" data-mark={which + 1} viewBox={`${view[0]} ${view[1]} ${view[2]} ${view[2]}`} style={SVG} aria-hidden="true">
      <mask id={mask} maskUnits="userSpaceOnUse" x={x} y={y} width={width} height={height}>
        <rect x={x} y={y} width={width} height={height} fill="#fff" />
        <path d={clear[0]} fill="#000" stroke="#000" strokeWidth={clear[1]} strokeLinejoin="round" />
      </mask>
      <g mask={`url(#${mask})`} fill="none" stroke="currentColor" strokeWidth={line} strokeLinecap="round" strokeLinejoin="round">
        {draw.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
      </g>
      {lettered && (
        <g fill="currentColor">
          {letters.map(([d, rule], i) => (
            <path key={i} d={d} fillRule={rule} />
          ))}
        </g>
      )}
    </svg>
  )
}
