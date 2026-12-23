/**
 * The sacred geometry round his letters where the logo stands large: the opening of both editions (the artist,
 * 2026-12-23: "take my monogram bnn styling, and add more extremely intricate sacred symbol designs around it"; the
 * mockup approved: "Approve all five"). Each of his five seals has its own, drawn exactly by docs/qa/logos/sacred
 * (seals/<n>.json: up to two thousand lines), and only the day's is fetched.
 *
 * Each has its own animation (the artist, the same day: "let's create very very beautiful animated for each of those as
 * well"; "maybe have sacred symbol behing BNN rotate 3d styling or something super unique"): BNN stands still in front
 * while the geometry turns behind it in space, its parts on axes of their own (POSES), being drawn as it turns, then
 * slows and locks flat into the finished seal. The Merkaba is two true tetrahedra, whose outlines are the star seen
 * along their axis; the Hexagonal seal's Platonic solids turn in their medals; the Flower of Life opens from a dome.
 *
 * It is drawn on a canvas, since a page cannot move two thousand SVG lines at once. Two canvases: what is under way or
 * still turning is drawn on the upper one, afresh each frame, and put down on the lower one once it is whole and
 * still, so no line shows a join. The letters and the ring round them are Reveal.tsx's own.
 */
import { useEffect, useRef } from 'react'
import DATA from './drawings.json'
import { VIEW } from './Mark'

/** Tenths of a unit from the centre: a circle is [x, y, r]; a line its first point, then its steps. */
type Solid = { x: number; y: number; k: number; w: number; v: number[][]; n: number[][]; e: number[][] }
type Seal = { lines: [number, number, string, number[][]][]; fills: [string, number[][]][]; solids: Solid[] }

/** How a part stands at the start, all of it gone by `s` (a part of the drawing's length): its turns about the level,
    the upright and the facing axis (degrees), its plane's distance from the middle, its size, a dome it rises to. */
type Pose = { x?: number; y?: number; z?: number; far?: number; k?: number; dome?: number; s: number }
const EYE = 2600
/** Each seal's own way in, part by part (docs/qa/logos/sacred/designs.py names the parts; '' is the rest). */
const POSES: Record<string, Pose>[] = [
  // Hexagonal seal: the hexagons tumble across each other round the turning lattice
  { '': { y: 360, s: 0.8 }, solid: { y: 360, s: 0.8 }, a: { x: 540, s: 0.74 }, b: { y: -450, x: 90, s: 0.86 } },
  // Merkaba: two tetrahedra spinning against each other
  { '': { x: 360, s: 0.7 }, lotus: { z: 180, k: 0.35, s: 0.78 }, a: { y: 480, far: -212, s: 0.86 }, b: { y: -480, far: 212, s: 0.86 } },
  // Seed of life: the flower opens from a dome; its braid and its crown circle it
  { flower: { x: -70, z: 120, k: 0.45, dome: 420, s: 0.8 }, braid: { x: 360, y: 90, s: 0.84 }, '': { x: 360, y: 90, s: 0.84 }, crown: { y: -360, s: 0.88 } },
  // Vesica piscis: the two almonds turn through each other; the torus rolls; the moons orbit
  { '': { x: 270, z: 90, s: 0.78 }, torus: { x: 270, z: 90, s: 0.78 }, a: { y: 540, s: 0.86 }, b: { x: -540, s: 0.86 }, moon: { x: 80, z: 270, s: 0.9 } },
  // Eightfold compass: the window unfolds; the squares swing on two axes; the ring of symbols circles them
  { rose: { z: 135, k: 0.4, dome: -260, s: 0.76 }, a: { y: 450, s: 0.84 }, b: { x: 450, s: 0.84 }, '': { y: -360, x: 20, s: 0.9 }, braid: { y: -360, x: 20, s: 0.9 }, sign: { y: -360, x: 20, s: 0.9 }, point: { y: -360, x: 20, s: 0.9 } },
]
type Spin = { flat: boolean; at: (x: number, y: number, z?: number) => [number, number] }
/** A part's pose at a moment, as the way to place its points on the screen. */
function spin(P: Pose | undefined, x: number): Spin {
  const u = P ? 1 - Math.min(1, x / P.s) : 0
  if (!P || u <= 0) return { flat: true, at: (a, b) => [a, b] }
  const left = u * u // slows as it comes to rest
  const rad = (Math.PI / 180) * left
  const [cx, sx, cy, sy, cz, sz] = [P.x ?? 0, P.y ?? 0, P.z ?? 0].flatMap((v) => [Math.cos(v * rad), Math.sin(v * rad)])
  const k = 1 + ((P.k ?? 1) - 1) * Math.min(1, left * 1.5)
  const far = (P.far ?? 0) * Math.min(1, u * 3)
  const dome = (P.dome ?? 0) * Math.min(1, left * 1.6)
  return {
    flat: false,
    at: (a, b, c = 0) => {
      c += far
      if (dome) c += dome * Math.cos(Math.min(1, Math.hypot(a, b) / 560) * 1.5708)
      const x1 = (a * cz - b * sz) * k
      const y1 = (a * sz + b * cz) * k
      const y2 = y1 * cx - c * sx
      const z2 = y1 * sx + c * cx
      const x3 = x1 * cy + z2 * sy
      const z3 = z2 * cy - x1 * sy
      const f = EYE / (EYE - z3)
      return [x3 * f, y2 * f]
    },
  }
}
const SEALS = import.meta.glob<{ default: Seal }>('./seals/*.json')

/** Half the ornament's own square, in the logo's units; the letters' square is VIEW. */
const HALF = 664
/** How far the ornament reaches past the logo's box on each side, as a part of that box (reveal.css .rv-orn). */
export const REACH = (2 * HALF - VIEW[2]) / 2 / VIEW[2]

const TAU = Math.PI * 2
type Line = { s: number; part: string; pts: Float32Array; at: Float32Array; len: number; d: number; t: number; lead: boolean; done: boolean }
type Fill = { part: string; pts: Float32Array; r: number; d: number; t: number; done: boolean }
type Drawn = { styles: { w: number; o: number }[]; lines: Line[]; fills: Fill[]; solids: Solid[] }

/** A line's points; a circle's too, from its top round. */
function points(q: number[]): Float32Array {
  if (q.length === 3) {
    const [x, y, r] = q.map((v) => v / 10)
    const n = Math.max(24, Math.ceil(r * 0.9))
    const p = new Float32Array(2 * n + 2)
    for (let i = 0; i <= n; i++) {
      p[2 * i] = x + r * Math.sin((TAU * i) / n)
      p[2 * i + 1] = y - r * Math.cos((TAU * i) / n)
    }
    return p
  }
  const p = new Float32Array(q.length)
  let x = 0
  let y = 0
  for (let i = 0; i < q.length; i += 2) {
    p[i] = (x += q[i]) / 10
    p[i + 1] = (y += q[i + 1]) / 10
  }
  return p
}

/** Every line with its moment `d` and its length `t`, as parts of the whole drawing. */
function plan(seal: Seal): Drawn {
  const place = (p: Float32Array) => {
    let x = 0
    let y = 0
    let r = 0
    for (let i = 0; i < p.length; i += 2) {
      x += p[i]
      y += p[i + 1]
      r += Math.hypot(p[i], p[i + 1])
    }
    return { out: Math.min(1, Math.max(0, ((2 * r) / p.length - 290) / 340)), turn: ((Math.atan2(x, -y) + TAU) % TAU) / TAU }
  }
  const lines: Line[] = []
  seal.lines.forEach(([w, , part, list], s) => {
    for (const q of list) {
      const pts = points(q)
      const at = new Float32Array(pts.length / 2)
      for (let i = 1; i < at.length; i++) at[i] = at[i - 1] + Math.hypot(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1])
      const len = at[at.length - 1]
      const { out, turn } = place(pts)
      const lead = w >= 1.9
      const long = Math.min(1, len / (lead ? 900 : 700))
      // what runs round the seal (its braid, moons and symbols) is drawn clockwise; the rest from the letters outwards
      const round = ROUND.has(part)
      const d = round ? 0.08 + 0.38 * turn : lead ? 0.03 + 0.14 * out : 0.07 + 0.24 * out + 0.06 * turn
      lines.push({ s, part, pts, at, len, lead, done: false, d, t: lead ? 0.14 + 0.2 * long : 0.08 + 0.14 * Math.sqrt(long) })
    }
  })
  const fills = seal.fills.flatMap(([part, list]) =>
    list.map((q): Fill => {
      const pts = points(q)
      const { out, turn } = place(pts)
      return { part, pts, r: q.length === 3 ? q[2] / 10 : 0, d: ROUND.has(part) ? 0.12 + 0.38 * turn : 0.14 + 0.24 * out + 0.08 * turn, t: 0.07, done: false }
    }),
  )
  return { styles: seal.lines.map(([w, o]) => ({ w, o })), lines, fills, solids: seal.solids }
}
const ROUND = new Set(['braid', 'moon', 'sign', 'crown', 'point'])

const ease = (x: number) => x * x * (3 - 2 * x)
type Pen = CanvasRenderingContext2D
/** Adds a line to the pen's path, up to `part` of its length, placed by its part's pose; gives where the pen stands. */
function trace(c: Pen, l: Line, part: number, { at, flat }: Spin): [number, number] {
  const p = l.pts
  const n = p.length
  const first = at(p[0], p[1])
  c.moveTo(first[0], first[1])
  const go = flat ? (i: number) => c.lineTo(p[i], p[i + 1]) : (i: number) => c.lineTo(...at(p[i], p[i + 1]))
  if (part >= 1) {
    const closed = Math.abs(p[0] - p[n - 2]) + Math.abs(p[1] - p[n - 1]) < 0.01
    for (let i = 2; i < (closed ? n - 2 : n); i += 2) go(i)
    if (closed) c.closePath()
    return first
  }
  const to = l.len * part
  let i = 1
  for (; i < l.at.length - 1 && l.at[i] < to; i++) go(2 * i)
  const k = (to - l.at[i - 1]) / (l.at[i] - l.at[i - 1] || 1)
  const tip = at(p[2 * i - 2] + (p[2 * i] - p[2 * i - 2]) * k, p[2 * i - 1] + (p[2 * i + 1] - p[2 * i - 1]) * k)
  c.lineTo(tip[0], tip[1])
  return tip
}
function lay(c: Pen, f: Fill, part: number, { at }: Spin) {
  const p = f.pts
  const n = p.length
  // a dot grows from its middle; any other shape comes up as light does
  const mx = f.r ? p[0] : 0
  const my = f.r ? p[1] + f.r : 0
  const k = f.r ? part : 1
  c.beginPath()
  for (let i = 0; i < n; i += 2) c.lineTo(...at(mx + (p[i] - mx) * k, my + (p[i + 1] - my) * k))
  c.globalAlpha = f.r ? 1 : part
  c.fill()
  c.globalAlpha = 1
}
/** A Platonic solid in its medal, turned about its upright axis by `a`: its near edges, then its far ones, fainter. */
function solid(c: Pen, S: Solid, a: number, alpha: number, { at }: Spin) {
  const ca = Math.cos(a)
  const sa = Math.sin(a)
  const v = S.v.map(([x, y, z]) => at(S.x + S.k * (x * ca + z * sa), S.y + S.k * y, S.k * (z * ca - x * sa)))
  const near = S.n.map(([x, , z]) => z * ca - x * sa > 1e-6)
  for (const front of [false, true]) {
    c.beginPath()
    for (const [i, j, ...faces] of S.e)
      if (faces.some((f) => near[f]) === front) {
        c.moveTo(...v[i])
        c.lineTo(...v[j])
      }
    c.lineWidth = front ? S.w : S.w * 0.45
    c.globalAlpha = (front ? 1 : 0.6) * alpha
    c.stroke()
  }
  c.globalAlpha = 1
}
const FLAT: Spin = spin(undefined, 1)

export function Ornament({ which, play, motion, T, white, light }: { which: number; play: number; motion: boolean; T: number; white: boolean; light: boolean }) {
  const box = useRef<HTMLSpanElement>(null)
  const lit = useRef(light)
  lit.current = light

  useEffect(() => {
    if (motion && !play) return // it waits, unseen, for its moment
    const el = box.current!
    const [base, live, glow] = [...el.querySelectorAll('canvas')]
    const start = performance.now()
    let raf = 0
    let over = false
    let drawn: Drawn | null = null
    /** The finest line, in the seal's units: about two thirds of a screen pixel, so the engraving holds where it is small. */
    let thin = 0
    const metal = (white ? DATA.white : DATA.gold).frame as [number, string][]

    /** A canvas at the screen's own pixels, its middle the logo's centre, its pen in his metal. */
    const pen = (cv: HTMLCanvasElement, colour?: string): Pen | null => {
      const px = Math.min(1700, Math.round(el.clientWidth * Math.min(3, devicePixelRatio || 1)))
      cv.width = cv.height = px
      const c = cv.getContext('2d')
      if (!c || !px) return null
      thin = (0.66 * 2 * HALF) / px
      c.setTransform(px / (2 * HALF), 0, 0, px / (2 * HALF), px / 2, px / 2)
      const g = c.createLinearGradient(-HALF * 0.8, -HALF * 0.8, HALF * 0.8, HALF * 0.8)
      for (const [at, stop] of metal) g.addColorStop(at, stop)
      c.strokeStyle = c.fillStyle = colour ?? g
      c.lineCap = c.lineJoin = 'round'
      return c
    }
    /** The lines of each weight in one stroke, so where faint lines cross they are no brighter. */
    const strokes = (c: Pen, some: Line[], part: (l: Line) => number, pose: (part: string) => Spin, tip?: (x: number, y: number) => void) => {
      drawn!.styles.forEach(({ w, o }, s) => {
        let any = false
        for (const l of some) {
          if (l.s !== s) continue
          if (!any) c.beginPath()
          any = true
          const k = part(l)
          const [x, y] = trace(c, l, k, pose(l.part))
          if (tip && k < 1 && l.lead && l.len > 60) tip(x, y)
        }
        if (!any) return
        c.lineWidth = Math.max(w * 1.1, thin)
        c.globalAlpha = o
        c.stroke()
      })
      c.globalAlpha = 1
    }
    const whole = (cv: HTMLCanvasElement, colour?: string) => {
      const c = pen(cv, colour)
      if (!c) return
      strokes(c, drawn!.lines, () => 1, () => FLAT)
      for (const f of drawn!.fills) lay(c, f, 1, FLAT)
    }

    const draw = () => {
      const B = pen(base)
      const L = pen(live)
      if (!B || !L) return
      // a seal that comes late from the network is still drawn, in the time that is left
      const from = performance.now()
      const span = Math.max(3, T - (from - start) / 1000 - 0.05) * 1000
      const core = white ? '#fff' : '#fff7e3'
      const halo = white ? 'rgb(201 214 234 / .28)' : 'rgb(255 197 106 / .28)'
      const metalInk = L.fillStyle
      const poses = POSES[which]
      // the solids turn a little longer than the seal they stand in
      const SOLID = 0.93
      const frame = () => {
        const x = (performance.now() - from) / span
        const now: Record<string, Spin> = {}
        const pose = (part: string) => (now[part] ??= spin(poses[part], x))
        const ended: Line[] = []
        const under: Line[] = []
        for (const l of drawn!.lines) {
          if (l.done || x < l.d) continue
          if (l.part === 'solid' && x < SOLID) continue
          if (x >= l.d + l.t && pose(l.part).flat) {
            l.done = true
            ended.push(l)
          } else under.push(l)
        }
        if (ended.length) strokes(B, ended, () => 1, () => FLAT)
        L.clearRect(-HALF, -HALF, 2 * HALF, 2 * HALF)
        const tips: [number, number][] = []
        strokes(L, under, (l) => (x >= l.d + l.t ? 1 : Math.max(0.001, ease((x - l.d) / l.t))), pose, (a, b) => tips.push([a, b]))
        for (const f of drawn!.fills) {
          if (f.done || x < f.d) continue
          const k = Math.min(1, (x - f.d) / f.t)
          f.done = k >= 1 && pose(f.part).flat
          lay(f.done ? B : L, f, ease(k), pose(f.part))
        }
        if (x < SOLID)
          drawn!.solids.forEach((S, i) => {
            const u = 1 - x / SOLID
            solid(L, S, (i % 2 ? -1 : 1) * 14 * u * u, Math.min(1, Math.max(0, (x - 0.16 - i * 0.03) / 0.12)), pose('solid'))
          })
        // the Merkaba in space: each triangle is the foot of a tetrahedron, whose other edges fade as it comes to rest
        if (which === 1)
          for (const [part, s] of [['a', 0], ['b', 1]] as const) {
            const u = 1 - x / poses[part].s
            if (u <= 0) continue
            const { at } = pose(part)
            const tip = at(0, 0, (s ? -1 : 1) * 848)
            L.beginPath()
            for (let i = 0; i < 3; i++) {
              const t = (TAU * (2 * i + s)) / 6
              const foot = at(600 * Math.sin(t), -600 * Math.cos(t))
              const grow = ease(Math.min(1, Math.max(0, (x - 0.08) / 0.16)))
              L.moveTo(...foot)
              L.lineTo(foot[0] + (tip[0] - foot[0]) * grow, foot[1] + (tip[1] - foot[1]) * grow)
            }
            L.lineWidth = 2.8
            L.globalAlpha = Math.min(1, u * 2.4)
            L.stroke()
            L.globalAlpha = 1
          }
        for (const [r, ink] of [[11, halo], [3.6, core]] as const) {
          L.fillStyle = ink
          for (const [a, b] of tips) {
            L.beginPath()
            L.arc(a, b, r, 0, TAU)
            L.fill()
          }
        }
        L.fillStyle = metalInk
        if (x < 1) raf = requestAnimationFrame(frame)
        else {
          live.width = live.height = 0
          // the light that travels round it while the page is late (reveal.css .rv-orn-light)
          if (lit.current) whole(glow, white ? '#e8f0ff' : '#ffd98a')
        }
      }
      raf = requestAnimationFrame(frame)
    }

    const again = () => {
      cancelAnimationFrame(raf)
      live.width = live.height = 0
      if (drawn) whole(base)
    }
    void SEALS[`./seals/${which + 1}.json`]()
      .then((m) => {
        if (over) return
        drawn = plan(m.default)
        if (motion) draw()
        else whole(base)
        addEventListener('resize', again)
      })
      .catch(() => {}) // not reached: his letters stand in their ring
    return () => {
      over = true
      cancelAnimationFrame(raf)
      removeEventListener('resize', again)
      // the pixels go at once (a phone holds a canvas's memory until it is cleared)
      for (const cv of [base, live, glow]) cv.width = cv.height = 0
    }
  }, [which, play, motion, T, white])

  return (
    <span ref={box} className="rv-orn" style={{ inset: `${-REACH * 100}%` }}>
      <canvas width={0} height={0} />
      <canvas width={0} height={0} />
      <canvas width={0} height={0} className={light && motion && play ? 'rv-orn-light is-on' : 'rv-orn-light'} />
    </span>
  )
}
