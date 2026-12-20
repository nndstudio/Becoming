/**
 * His mark: 01 Seed, from his BECOMING NN sacred-geometry logos (the artist's own design and file,
 * src/assets/brand/becoming-nn-seed.svg, sent 2026-12-19; his choice, 2026-12-20: "Ok so I want to use seed logo
 * for now"). B over NN on the Seed of Life, with its cardinal axis and the nodes where it aligns, drawn in
 * currentColor so it takes each place's ink, in both editions.
 *
 * Finer than drawn (the artist, 2026-12-20: "decrease the pixel line weight a bit because it isn't readable at lower
 * resolution"; the board he approved): every line keeps its width on screen whatever the mark's size (non-scaling
 * strokes), BNN at --hair (0.75px unless a place sets its own) and his other lines in his file's own proportion
 * (circles 1.6, axis 1.35 and nodes 1.5 to the letters' 2.6). The view is his drawing's own bounds, padded by 4 of
 * its 512 units. docs/qa/seed-mark.cjs draws the same file for the share pictures.
 */
import type { CSSProperties } from 'react'

const CIRCLES: [number, number][] = [
  [256, 256],
  [256, 144],
  [352.9948, 200],
  [352.9948, 312],
  [256, 368],
  [159.0052, 312],
  [159.0052, 200],
]
const AXIS = 'M 256,20 V 492 M 20,256 H492'
const LETTERS = [
  'M159,172 V340 M159,172 H178 A42,42 0 0 1 178,256 H159 M159,256 H178 A42,42 0 0 1 178,340 H159',
  'M256,340 V172 L353,340 V172',
  'M353,340 V214 L443,330 V256',
]
// the axis's four ends, then the centres of the six outer circles
const NODES: [number, number][] = [[256, 20], [256, 492], [20, 256], [492, 256], ...CIRCLES.slice(1)]

const SVG: CSSProperties = { display: 'block', width: '100%', height: '100%', overflow: 'visible' }
const lines = (ratio: number): CSSProperties => ({ strokeWidth: `calc(var(--hair, 0.75px) * ${ratio})` })
const NS = 'non-scaling-stroke'

export function Seed() {
  return (
    <svg className="seed" viewBox="12.9 12.9 486.2 486.2" style={SVG} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
        <g style={lines(1.6 / 2.6)}>
          {CIRCLES.map(([cx, cy]) => (
            <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={112} vectorEffect={NS} />
          ))}
        </g>
        <g style={lines(1.35 / 2.6)}>
          <path d={AXIS} vectorEffect={NS} />
        </g>
        <g style={lines(1)}>
          {LETTERS.map((d) => (
            <path key={d} d={d} vectorEffect={NS} />
          ))}
        </g>
        <g style={lines(1.5 / 2.6)} fill="currentColor">
          {NODES.map(([cx, cy]) => (
            <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={3.1} vectorEffect={NS} />
          ))}
        </g>
      </g>
    </svg>
  )
}
