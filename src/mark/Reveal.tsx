/**
 * His logo, revealed by line draw (the artist, 2026-12-20: "please create new logo animation. Needs to be elegant not
 * glitchy . Use intricate line draw or something that will reveal the logo. Don't want glitchy affect for the logo";
 * the mockup approved 2026-12-21: "Approve reveal build"). Drawn by compass and rule: a point of light at the centre,
 * every circle swept by a compass, every frame ruled from the axis both ways, the nodes closed in turn; then the rails
 * of his letters drawn, their metal grown round them, and his stars and the drop come in (his five seals, since
 * 2026-12-22). At the end his logo stands exactly as Mark.tsx draws it.
 *
 * A holder (`.rv`) stacks the logo whole and still under the same logo being drawn; the plan is reveal.ts, the motion
 * reveal.css. `play` counts the drawings: 0 while the place waits (the logo unseen), then each new number draws it
 * afresh from its first line. Without motion (reduced motion, or the visitor's switch) the logo simply stands.
 * Children are further layers over it (a place's travelling light), which reveal.css starts once it is drawn.
 */
import { createElement, useId, type CSSProperties, type ReactElement, type ReactNode } from 'react'
import { Glow, Cuts, Finish, MARKS, Mark, TODAY, VIEW, VIEW_BOX, cut as cutTo, finish, paints, type Detail, type Drawing, type Shape } from './Mark'
import { NIGHT } from './turn'
import { dOf, plan, r2, r3, ringBead, ringVars, type CutSpec, type Plan, type Ring } from './reveal'
import { Ornament } from './Ornament'
import './reveal.css'

export type Cut = 'hero' | 'seal' | 'bar' | 'card'
/** The approved mockup's cuts: how long each place's drawing takes, in seconds, and what it shows. */
export const CUTS: Record<Cut, CutSpec> = {
  /** the opening: the compass's arms, the pen's points of light, the figure first drawn through the letters' place;
      longer since 2026-12-23, so the geometry has time to turn behind the letters (Ornament.tsx) */
  hero: { T: 5.6, arms: true, beads: true, through: true },
  /** pressed into a work */
  seal: { T: 2.4, arms: false, beads: true, through: false },
  /** both editions' top bars */
  bar: { T: 1.9, arms: false, beads: false, through: false },
  /** the chapter cards */
  card: { T: 1.3, arms: false, beads: false, through: false },
}

/** Where custom properties can be registered, the fade of a whole group runs on one (reveal.css), and the compass's
    arms turn (--rv-a); elsewhere (Safari before 16.4, Firefox before 128) a ring is drawn by its pen alone, as the
    seal's are, rather than by an arm that cannot turn. */
const PROP = typeof window !== 'undefined' && 'CSSPropertyRule' in window

/** Each drawing's plan, once a page for each length. */
const plans = new WeakMap<Drawing, Map<number, Plan>>()
function planOf(D: Drawing, cut: CutSpec) {
  let byT = plans.get(D)
  if (!byT) plans.set(D, (byT = new Map()))
  let P = byT.get(cut.T)
  if (!P) byT.set(cut.T, (P = plan(D, cut)))
  return P
}

/** Makes a place's plan ahead, while the page is idle, so its drawing starts without a pause (the planner takes some
    milliseconds the first time for a drawing). */
export function warm(detail: Detail, cut: Cut, which = TODAY) {
  planOf(MARKS[which][detail], CUTS[cut])
}

/** A part's moments as custom properties (--d, --t, …), in seconds as plain numbers. */
const vars = (o: Record<string, number | string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`--${k}`, String(v)])) as CSSProperties
const round = (ring: Ring) => ({ cx: ring.cx, cy: ring.cy, r: ring.r })

/** His logo being drawn: one SVG, every motion a CSS animation from `.is-run` (reveal.css). Each part is painted as
    Mark.tsx paints it, in the same order, so it ends on the still logo. */
function Drawn({ D, cut, id, flat, white, glow }: { D: Drawing; cut: CutSpec; id: string; flat: boolean; white: boolean; glow: boolean }) {
  const P = planOf(D, cut)
  const L = D.letters
  const paint = paints(id, flat)
  const lines: Shape[] = [D.ring, ...D.draw]
  let n = 0
  const el = (tag: string, props: Record<string, unknown>, time?: Record<string, number | string>, kids?: ReactNode[]): ReactElement =>
    createElement(tag, { key: n++, ...props, ...(time ? { style: { ...(props.style as CSSProperties), ...vars(time) } } : {}) }, ...(kids ?? []))
  /** his own weight for a shape's line */
  const pen = (i: number) => ({ strokeWidth: lines[i][2].w, strokeOpacity: lines[i][2].o })

  const under: ReactElement[] = [] // construction: the centre and the compass, beneath the lines
  const geoA: ReactElement[] = [] // the figure, outside the ring round the letters
  const geoB: ReactElement[] = [] // and through it, in the opening
  const ring: ReactElement[] = []
  const beads: ReactElement[] = []
  const core = Math.max(Math.min(...lines.map((s) => s[2].w)) * 1.7, VIEW[2] * 0.008)
  const bead = (d: string, time: Record<string, number>) => {
    if (!cut.beads) return
    beads.push(el('path', { className: 'rv-b rv-halo', d, pathLength: 1, strokeWidth: r2(core * 3) }, time))
    beads.push(el('path', { className: 'rv-b rv-core', d, pathLength: 1, strokeWidth: r2(core) }, time))
  }
  const beadOn = (r: Ring, time: Record<string, number>) => {
    if (!cut.beads) return
    const v = { ...ringBead(r), ...time }
    beads.push(el('circle', { className: 'rv-b rv-bo rv-halo', strokeWidth: r2(core * 3), ...round(r) }, v))
    beads.push(el('circle', { className: 'rv-b rv-bo rv-core', strokeWidth: r2(core), ...round(r) }, v))
  }

  // the point everything is drawn from
  if (cut.beads)
    under.push(
      el('g', { className: 'rv-pt' }, undefined, [
        el('circle', { className: 'rv-halo', cx: P.O[0], cy: P.O[1], r: r2(core * 2.2) }),
        el('circle', { className: 'rv-core', cx: P.O[0], cy: P.O[1], r: r2(core * 0.75) }),
      ]),
    )

  for (const s of P.strokes) {
    const time = { d: s.d, t: s.t }
    const d = s.ring ? '' : dOf(s.segs!)
    const line = () => (s.ring ? el('circle', { className: 'rv-o', ...pen(s.i), ...round(s.ring) }, { ...ringVars(s.ring), ...time }) : el('path', { className: 'rv-s', ...pen(s.i), d, pathLength: 1 }, time))
    ;(s.i ? geoA : ring).push(line())
    if (cut.through && s.i) geoB.push(line())
    if (s.ring && cut.arms) {
      // the compass: an arm from the ring's centre to the pen, turning in step with the line. The unseen circle gives
      // the arm's box its centre, so it turns about the ring's own (the site's way, Intro.tsx).
      const { cx, cy, r, a0, dir } = s.ring
      const tip = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)]
      under.push(
        el('g', { className: 'rv-arm' }, { turn: `${dir > 0 ? 360 : -360}deg`, ...time }, [
          el('circle', { cx, cy, r: r2(r + core * 3), fill: 'none', stroke: 'none' }),
          el('line', { className: 'rv-rod', x1: cx, y1: cy, x2: r2(tip[0]), y2: r2(tip[1]) }),
          el('circle', { className: 'rv-pivot', cx, cy, r: r2(core * 0.55) }),
          el('circle', { className: 'rv-halo', cx: r2(tip[0]), cy: r2(tip[1]), r: r2(core * 1.5) }),
          el('circle', { className: 'rv-core', cx: r2(tip[0]), cy: r2(tip[1]), r: r2(core * 0.5) }),
        ]),
      )
    } else if (s.ring) beadOn(s.ring, time)
    else bead(d, time)
  }
  // the nodes, and a spark as each one closes
  for (const dot of P.dots) {
    const time = { d: dot.d, t: dot.t }
    geoA.push(el('circle', { className: 'rv-o', ...pen(dot.i), ...round(dot.ring) }, { ...ringVars(dot.ring), ...time }))
    if (cut.beads && dot.first) beads.push(el('circle', { className: 'rv-spark', cx: dot.ring.cx, cy: dot.ring.cy, r: r2(core * 0.9) }, time))
  }

  // the letters, in his own layers. Each rail is drawn along its length, its metal beneath it as a line of the same
  // width; then the metal grows out to its own width, and its dark edge with it from beneath.
  const w0 = L.rail.w
  const layer = (name: 'edge' | 'metal' | 'rail') => {
    const kids = L[name].rails.map(([d, c], i) => {
      const { d: at, t, fd, ft } = P.rails[i]
      if (name === 'rail') bead(d, { d: at, t })
      const time = { d: at, t, fd, ft, w0 }
      return el('path', { className: name === 'rail' ? 'rv-s' : name === 'metal' ? 'rv-s rv-metal' : 'rv-edge', d, clipPath: cutTo(id, c), pathLength: name === 'edge' ? undefined : 1 }, time)
    })
    const last = P.rails[P.rails.length - 1]
    if (name !== 'rail') kids.push(el('path', { className: 'rv-edge', d: L.joins[0], strokeWidth: L.joins[1] }, { fd: last.fd, ft: last.ft, w0: 0 }))
    return el('g', { strokeWidth: L[name].w, style: { stroke: paint[name] } }, undefined, kids)
  }
  const letters = flat ? [layer('rail')] : [layer('edge'), layer('metal'), layer('rail')]
  // then his stars and the drop, each outlined as it fills, and the drop's highlight with it
  L.gems.forEach(([edge, gem], i) => {
    const time = P.gems[i]
    if (!flat) letters.push(el('path', { className: 'rv-gem', d: edge, style: { fill: paint.edge } }, time))
    letters.push(el('path', { className: 'rv-gem', d: gem, strokeWidth: flat ? undefined : L.rim, style: { fill: paint.gem, stroke: paint.metal } }, time))
  })
  if (!flat) letters.push(el('path', { className: 'rv-gem', d: L.shine, fillOpacity: 0.68, style: { fill: paint.shine } }, P.gems[P.gems.length - 1]))

  const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  return (
    <svg className="bnn-draw" viewBox={VIEW_BOX} style={flat ? undefined : finish(id)} aria-hidden="true">
      <defs>
        {!flat && <Finish id={id} letters={L} white={white} />}
        <Cuts id={id} D={D} />
        {cut.through && (
          // the lines inside the ring, drawn whole at first, which give way as the letters come (neither mask moves)
          <mask id={`${id}in`} maskUnits="userSpaceOnUse" x={0} y={0} width={1000} height={1000}>
            <circle {...(D.ring[1] as { cx: number; cy: number; r: number })} fill="#fff" />
          </mask>
        )}
      </defs>
      <g className="rv-con">{under}</g>
      {cut.through && (
        <g className="rv-geo rv-in" mask={`url(#${id}in)`} {...line} style={{ ...vars({ d: P.clear[0], t: r3(P.clear[1] - P.clear[0]) }), stroke: paint.line }}>
          {geoB}
        </g>
      )}
      <g className="rv-geo" {...line} style={{ stroke: paint.line }}>
        <g mask={`url(#${id}out)`}>{geoA}</g>
        {ring}
      </g>
      {/* the light behind BNN comes up as the letters fill */}
      {glow && <Glow id={id} className="rv-gem" style={vars({ d: r3(P.rails[0].fd), t: r3(cut.T - P.rails[0].fd) })} />}
      <g className="rv-letters" fill="none" strokeMiterlimit={6}>
        {letters}
      </g>
      <g className="rv-beads" fill="none" strokeLinecap="round">
        {beads}
      </g>
    </svg>
  )
}

export function Reveal({
  detail,
  cut,
  play,
  motion,
  which = TODAY,
  className,
  theme,
  settle = false,
  light = true,
  beads = true,
  glow = false,
  children,
}: {
  /** his level of detail for the place (Mark.tsx) */
  detail: Detail
  cut: Cut
  /** 0 while the place waits; each new number draws the logo afresh */
  play: number
  motion: boolean
  which?: number
  className?: string
  /** its ink: 'ex' (the opening, in light), 'imprint' and 'shadow' (the seal); else the place's own colour */
  theme?: string
  /** the opening's bloom and travelling light */
  settle?: boolean
  /** with settle: false takes the travelling light away (the opening's, once the curtain lifts before it rises) */
  light?: boolean
  /** the pen's points of light, where the cut has them (the seal's shadow has none) */
  beads?: boolean
  /** the gold light behind his black letters (Mark.tsx, Glow) */
  glow?: boolean
  children?: ReactNode
}) {
  const id = `rv${useId().replace(/[^A-Za-z0-9]/g, '')}`
  const spec = CUTS[cut]
  const run = motion && play > 0
  // pressed into a work, the logo is one colour (Mark.tsx, `flat`)
  const flat = theme === 'imprint' || theme === 'shadow'
  // his white in his gold's place: both top bars always, the opening by night
  const white = cut === 'bar' || (theme === 'ex' && NIGHT)
  const cls = ['rv', className, run ? 'is-run' : motion ? 'is-wait' : '', PROP ? 'rv-prop' : ''].filter(Boolean).join(' ')
  return (
    <span className={cls} data-theme={theme} data-white={white || undefined} style={{ ['--T' as string]: spec.T }} aria-hidden="true">
      {/* the opening's sacred geometry, behind his letters */}
      {detail === 'Grand' && <Ornament which={which} play={play} motion={motion} T={spec.T} white={white} light={settle && light} />}
      {/* Each drawing is new elements (the key), so every part starts from its first moment. */}
      <span key={`s${play}`} className="rv-still">
        <Mark detail={detail} which={which} flat={flat} white={white} glow={glow} />
      </span>
      {run && (
        <span key={`a${play}`} className="rv-anim">
          <Drawn D={MARKS[which][detail]} cut={{ ...spec, arms: spec.arms && PROP, beads: spec.beads && beads }} id={`${id}p${play}`} flat={flat} white={white} glow={glow} />
        </span>
      )}
      {run && settle && (
        <span key={`b${play}`} className="rv-bloom">
          <Mark detail={detail} which={which} white={white} />
        </span>
      )}
      {children}
    </span>
  )
}
