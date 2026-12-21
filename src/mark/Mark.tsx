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
 * currentColor, so the mark takes each place's ink, in both editions. The view is a square about the drawing's own
 * centre.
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
