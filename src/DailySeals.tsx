/**
 * The seal of the day at the heart of the navigation (the artist, 2026-12-12: "have the symbols be part
 * of the navigation - so the start in the middle would be replaced with the actual Solomon signs"; "Use
 * actual Hebrew words in the lettering band"). The gold star at the centre gives way to the day's seal:
 * its figure drawn by its measures, within a band engraved with its verse in Hebrew (seals.ts), a light
 * travelling round the engraving, the band drifting slowly; its English name and reference curve beneath.
 * The faint geometry stays behind it and the chapter's number over it. The days run under the dial: each
 * earlier seal small and finished, today's lit, the days to come an empty ring; hovering, focusing or
 * tapping one shows it at the centre, leaving returns to today's. Reduced motion: drawn whole, still.
 *
 * In the manner of the old engraved seals (concentric rings, a band of lettering, a figure within), with
 * Scripture as their content: wisdom, kingship, order, reverence; never presented as objects of power.
 */
import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { SEALS, sealDay, type Stroke } from './seals'
import { audio } from './audio/engine'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

/** Today's seal and the one shown (today's, or an earlier day's while it is pointed at). */
export function useSeal() {
  const day = useMemo(() => sealDay(), [])
  const n = SEALS.length
  const today = day % n
  const revealed = Math.min(n, day + 1)
  const [view, setView] = useState<number | null>(null)
  return { today, revealed, view, shown: view ?? today, setView }
}
export type SealState = ReturnType<typeof useSeal>

function Figure({ strokes, small, at = 0, fast }: { strokes: Stroke[]; small?: boolean; at?: number; fast?: boolean }) {
  return (
    <g className={`ns-fig${fast ? ' is-fast' : ''}`}>
      {strokes.map((s, i) => {
        const style = { ['--d' as string]: at + i * (fast ? 0.06 : 0.2) }
        if (s.k === 'band')
          return small ? (
            <path key={i} className="ns-line" d={s.d} />
          ) : (
            <g key={i} className="ns-band" style={style}>
              <path className="ns-band-wide" d={s.d} />
              <path className="ns-band-core" d={s.d} />
            </g>
          )
        if (s.k) return <path key={i} className={`ns-${s.k}`} d={s.d} style={style} />
        return <path key={i} className={small ? 'ns-line' : 'ns-line sd'} d={s.d} pathLength={small ? undefined : 1} style={style} />
      })}
    </g>
  )
}

const arc = (r: number, a0: number, a1: number, sweep: 0 | 1) => {
  const p = (a: number) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`
  return `M${p(a0)}A${r} ${r} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} ${sweep} ${p(a1)}`
}

/**
 * The medallion, drawn in the navigation's SVG about its centre. `rIn`/`rOut`: the band's inner and outer
 * edge; the figure stands within `rIn`, the English line under `rOut`.
 */
export function SealMedal({ seal, rIn, rOut, K, phone }: { seal: SealState; rIn: number; rOut: number; K: number; phone: boolean }) {
  const id = useId().replace(/:/g, '')
  const s = SEALS[seal.shown]
  const viewing = seal.view !== null
  const rText = (rIn + rOut) / 2
  const fs = Math.max(phone ? 6 : 8, (rOut - rIn) * 0.6)
  const scale = (rIn - 3 * K) / 42
  // The verse is set on the circle's lower half turned over, so it reads round the ring from the top.
  const ring = `M0 ${-rText + fs * 0.32}A${rText - fs * 0.32} ${rText - fs * 0.32} 0 1 1 0 ${rText - fs * 0.32}A${rText - fs * 0.32} ${rText - fs * 0.32} 0 1 1 0 ${-rText + fs * 0.32}`
  const len = 2 * Math.PI * (rText - fs * 0.32)
  // The English line under the band, upright, centred at the bottom.
  const rEn = rOut + (phone ? 6.5 : Math.max(9, 11 * K))
  const en = arc(rEn, Math.PI + 1.2, Math.PI - 1.2, 0)
  const w = rOut * 1.25
  return (
    <g className={`nav-seal${viewing ? ' is-view' : ''}`}>
      <defs>
        <path id={`${id}-ring`} d={ring} />
        <path id={`${id}-en`} d={en} />
        <radialGradient id={`${id}-ground`}>
          <stop offset="0" stopColor="#0b0a08" stopOpacity="0.9" />
          <stop offset="0.75" stopColor="#0b0a08" stopOpacity="0.62" />
          <stop offset="1" stopColor="#0b0a08" stopOpacity="0.4" />
        </radialGradient>
        {/* The light that travels round the engraving: a wedge, turning. */}
        <mask id={`${id}-shine`} maskUnits="userSpaceOnUse" x={-w} y={-w} width={2 * w} height={2 * w}>
          <path className="ns-wedge" d={`M0 0L${(-Math.sin(0.3) * w).toFixed(2)} ${(-Math.cos(0.3) * w).toFixed(2)}L${(Math.sin(0.3) * w).toFixed(2)} ${(-Math.cos(0.3) * w).toFixed(2)}Z`} fill="#fff" />
        </mask>
      </defs>
      <circle className="ns-ground" r={rOut} fill={`url(#${id}-ground)`} />
      <circle className="ns-ring sd" r={rOut} pathLength="1" style={{ ['--d' as string]: 3.0 }} />
      <circle className="ns-ring sd" r={rIn} pathLength="1" style={{ ['--d' as string]: 3.1 }} />
      <circle className="ns-ring is-hair" r={rOut + 3 * K} />
      <g className="ns-bandring">
        <g className="ns-hebrew" key={`h${seal.shown}`}>
          <text className="ns-heb" style={{ fontSize: `${fs}px` }}>
            <textPath href={`#${id}-ring`} textLength={len * 0.99} lengthAdjust="spacing">
              {`${s.hebrew} · `}
            </textPath>
          </text>
          <g mask={`url(#${id}-shine)`}>
            <text className="ns-heb is-lit" style={{ fontSize: `${fs}px` }}>
              <textPath href={`#${id}-ring`} textLength={len * 0.99} lengthAdjust="spacing">
                {`${s.hebrew} · `}
              </textPath>
            </text>
          </g>
        </g>
      </g>
      <g key={`f${seal.shown}`} className="ns-scaled" transform={`scale(${scale.toFixed(4)})`} style={{ ['--inv' as string]: (1 / scale).toFixed(4) }}>
        <Figure strokes={s.strokes} at={viewing ? 0 : 3.3} fast={viewing} />
      </g>
      <text className="ns-en" key={`e${seal.shown}`} style={{ fontSize: `${phone ? 6.5 : Math.max(8, 9 * K)}px` }}>
        <textPath href={`#${id}-en`} startOffset="50%">
          {`${ROMAN[seal.shown]} · ${s.name} · ${s.ref}`}
        </textPath>
      </text>
    </g>
  )
}

/** The days, under the dial: real buttons. */
export function SealDays({ seal, style }: { seal: SealState; style?: CSSProperties }) {
  const { today, revealed, shown, setView } = seal
  // Where the readout below would meet the row (a short phone, a chapter's name on two lines), the row
  // steps aside; the seal at the centre stays. Measured before paint, again when the readout changes.
  const box = useRef<HTMLDivElement>(null)
  const [hidden, setHidden] = useState(false)
  useLayoutEffect(() => {
    const el = box.current
    const lock = el?.closest('.nav-hud')?.querySelector('.nav-lockword')
    const panel = el?.closest('.nav-hud')?.querySelector('.nav-panel')
    if (!el || !lock || !panel) return
    const measure = () => setHidden(el.getBoundingClientRect().bottom > lock.getBoundingClientRect().top - 10 && el.getBoundingClientRect().right > lock.getBoundingClientRect().left)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(panel)
    return () => ro.disconnect()
  }, [style?.top])
  return (
    <div ref={box} className={`nav-days${hidden ? ' is-hidden' : ''}`} style={style}>
      <ol aria-label="Seals of Solomon, one revealed each day">
        {SEALS.map((x, k) =>
          k < revealed ? (
            <li key={k}>
              <button
                className={`ns-daybtn${k === today ? ' is-today' : ''}${k === shown ? ' is-shown' : ''}`}
                aria-label={`${k === today ? 'Seal of the day' : `Day ${k + 1}`}: ${x.name}, ${x.ref}. ${x.verse}`}
                aria-pressed={k === shown}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'mouse') return
                  setView(k)
                  audio.navNote(k, 0.45)
                }}
                onPointerLeave={(e) => e.pointerType === 'mouse' && setView(null)}
                onFocus={() => setView(k)}
                onBlur={() => setView(null)}
                onClick={() => setView(k)}
              >
                <svg viewBox="-60 -60 120 120" aria-hidden="true">
                  <circle className="ns-mini-ring" r="56" />
                  <Figure strokes={x.strokes} small />
                </svg>
              </button>
            </li>
          ) : (
            <li key={k} className="ns-future">
              <span className="sr-only">Day {k + 1}: still to be revealed</span>
              <svg viewBox="-60 -60 120 120" aria-hidden="true">
                <circle className="ns-mini-ring" r="56" />
                <text y="14">{ROMAN[k]}</text>
              </svg>
            </li>
          ),
        )}
      </ol>
    </div>
  )
}
