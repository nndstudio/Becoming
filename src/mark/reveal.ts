/**
 * The reveal of his logo by line draw: the plan (the artist, 2026-12-20: "please create new logo animation. Needs to
 * be elegant not glitchy . Use intricate line draw or something that will reveal the logo. Don't want glitchy affect
 * for the logo"; its mockup approved 2026-12-21: "Approve reveal build").
 *
 * His logo is his own drawing (drawings.json, read from his files by docs/qa/marks.cjs) and nothing in it is changed:
 * this only decides in what order, from where and how fast each of his lines is drawn. A point at the centre; every
 * circle swept by a compass, every frame ruled from the axis both ways, every petal grown from its root; the nodes
 * closed in turn; then the letters traced and filled. Pure arithmetic on his drawing, the same as the approved
 * mockup's to the last digit (Reveal.tsx draws it; reveal.css moves it).
 */
import type { Drawing } from './Mark'

export type Pt = [number, number]
/** A piece of his path: a line, a quadratic or a cubic Bézier, from p[0] to its last point. */
export type Seg = { k: 'L' | 'Q' | 'C'; p: Pt[] }
type Sub = { segs: Seg[]; closed: boolean; start: Pt }
/** A circle drawn as a ring: begun at the angle a0, clockwise (dir 1) or the other way (-1). */
export type Ring = { cx: number; cy: number; r: number; a0: number; dir: number; off?: number }
type Kind = 'ring' | 'frame' | 'petal' | 'curve'
/** A stroke of the pen: strokes that share a slot are drawn at once (a frame's two halves, a petal's, a pair). */
export type Stroke = {
  kind: Kind
  i: number
  slot: number
  len: number
  ring?: Ring
  segs?: Seg[]
  transform?: string
  shape?: string
  /** its moment and length, in the plan's own units, then in seconds */
  a: number
  u: number
  d: number
  t: number
}
type Stage = { kind: Kind; items: Stroke[]; t0: number; t1: number }
/** How one place draws it: its length in seconds, the compass's arms, the pen's points of light, and whether the
    figure is first drawn through the letters' place (the opening). `clip` keeps a letter's line by a clip path. */
export type CutSpec = { T: number; arms: boolean; beads: boolean; through: boolean; clip?: boolean }

const TAU = Math.PI * 2
const EPS = 0.02
export const r2 = (v: number) => Math.round(v * 100) / 100
export const r3 = (v: number) => Math.round(v * 1000) / 1000
const pt = (p: Pt) => `${r2(p[0])} ${r2(p[1])}`
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])

// ---------- his paths ------------------------------------------------------------------------------------------------

/** A path's subpaths (his files use M, L, H, V, Q, C and Z only: marks.cjs stops at anything else). */
function subpaths(d: string): Sub[] {
  const t = d.match(/[A-Za-z]|-?\d+(?:\.\d+)?/g) || []
  const out: Sub[] = []
  let i = 0
  let x = 0
  let y = 0
  let cur: Sub | null = null
  const n = () => +t[i++]
  while (i < t.length) {
    let c = t[i++]
    if (!/^[MLHVQCZ]$/.test(c)) throw new Error(`a path uses "${c}"`)
    if (c === 'Z') {
      if (!cur) throw new Error('a path closes before it begins')
      if (dist([x, y], cur.start) > 1e-9) cur.segs.push({ k: 'L', p: [[x, y], [cur.start[0], cur.start[1]]] })
      cur.closed = true
      x = cur.start[0]
      y = cur.start[1]
      continue
    }
    do {
      if (c === 'M') {
        x = n()
        y = n()
        cur = { segs: [], closed: false, start: [x, y] }
        out.push(cur)
        c = 'L' // further pairs after a move are lines
        continue
      }
      if (!cur) throw new Error('a path draws before it moves')
      const from: Pt = [x, y]
      let pts: Pt[]
      if (c === 'L') pts = [[n(), n()]]
      else if (c === 'H') pts = [[n(), y]]
      else if (c === 'V') pts = [[x, n()]]
      else if (c === 'Q') pts = [[n(), n()], [n(), n()]]
      else pts = [[n(), n()], [n(), n()], [n(), n()]]
      cur.segs.push({ k: c === 'Q' || c === 'C' ? c : 'L', p: [from, ...pts] })
      const to = pts[pts.length - 1]
      x = to[0]
      y = to[1]
    } while (i < t.length && !/[A-Za-z]/.test(t[i]))
  }
  return out.filter((s) => s.segs.length)
}

const at = (s: Seg, t: number): Pt => {
  const u = 1 - t
  const p = s.p
  if (s.k === 'L') return [u * p[0][0] + t * p[1][0], u * p[0][1] + t * p[1][1]]
  if (s.k === 'Q') return [0, 1].map((k) => u * u * p[0][k] + 2 * u * t * p[1][k] + t * t * p[2][k]) as Pt
  return [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]) as Pt
}
const segLen = (s: Seg) => {
  if (s.k === 'L') return dist(s.p[0], s.p[1])
  let L = 0
  let prev = s.p[0]
  for (let k = 1; k <= 40; k++) {
    const p = at(s, k / 40)
    L += dist(prev, p)
    prev = p
  }
  return L
}
const lenOf = (segs: Seg[]) => segs.reduce((a, s) => a + segLen(s), 0)
const rev = (s: Seg): Seg => ({ k: s.k, p: s.p.slice().reverse() })
const back = (segs: Seg[]) => segs.slice().reverse().map(rev)
const endOf = (segs: Seg[]) => {
  const last = segs[segs.length - 1]
  return last.p[last.p.length - 1]
}
/** A stroke's path, as SVG. */
export const dOf = (segs: Seg[]) => {
  let d = `M${pt(segs[0].p[0])}`
  for (const s of segs) d += s.k === 'L' ? ` L${pt(s.p[1])}` : s.k === 'Q' ? ` Q${pt(s.p[1])} ${pt(s.p[2])}` : ` C${pt(s.p[1])} ${pt(s.p[2])} ${pt(s.p[3])}`
  return d
}

/**
 * A closed outline of straight edges, mirrored about the figure's axis: its two halves, each from the same point on
 * the axis to the other, so two pens rule it at once. The start is its upper crossing, unless only the lower one is
 * a corner (a triangle standing on its point is ruled from that point).
 */
function halvesOf(segs: Seg[], Ox: number): [Seg[], Seg[]] | null {
  if (segs.some((s) => s.k !== 'L')) return null
  const P: { p: Pt; cross: boolean; corner: boolean }[] = []
  for (const s of segs) {
    const ax = s.p[0][0] - Ox
    const bx = s.p[1][0] - Ox
    P.push({ p: s.p[0], cross: Math.abs(ax) < EPS, corner: true })
    if (Math.abs(ax) >= EPS && Math.abs(bx) >= EPS && ax * bx < 0) {
      const t = ax / (ax - bx)
      P.push({ p: [Ox, s.p[0][1] + (s.p[1][1] - s.p[0][1]) * t], cross: true, corner: false })
    }
  }
  const X = P.map((q, k) => (q.cross ? k : -1)).filter((k) => k >= 0)
  if (X.length !== 2) return null
  const top = P[X[0]].p[1] <= P[X[1]].p[1] ? X[0] : X[1]
  const bot = top === X[0] ? X[1] : X[0]
  const [start, end] = P[bot].corner && !P[top].corner ? [bot, top] : [top, bot]
  const n = P.length
  const chain = (step: number): Seg[] => {
    const pts: Pt[] = []
    for (let k = start; ; k = (k + step + n) % n) {
      pts.push(P[k].p)
      if (k === end) break
    }
    return pts.slice(1).map((p, k) => ({ k: 'L', p: [pts[k], p] }))
  }
  const A = chain(1)
  const B = chain(-1)
  const la = lenOf(A)
  const lb = lenOf(B)
  if (Math.abs(la - lb) > 0.005 * (la + lb)) return null
  return [A, B]
}

// ---------- the drawing, as strokes ----------------------------------------------------------------------------------

const stroke = (s: Omit<Stroke, 'a' | 'u' | 'd' | 't' | 'len'> & { len?: number }): Stroke => ({ len: 0, a: 0, u: 0, d: 0, t: 0, ...s })

/** His drawing as the strokes of a pen, in his own order, grouped in stages (runs of one kind). */
function strokesOf(D: Drawing) {
  const Ox = D.view[0] + D.view[2] / 2
  const Oy = D.view[1] + D.view[2] / 2
  const small = D.view[2] * 0.12
  const on = (p: Pt) => Math.abs(p[0] - Ox) < EPS
  const out: Stroke[] = []
  const nodes: { cx: number; cy: number; r: number }[] = []
  let slot = 0
  D.draw.forEach((shape, i) => {
    if (shape[0] === 'circle') {
      const a = shape[1]
      if (a.r <= small) nodes.push({ cx: a.cx, cy: a.cy, r: a.r })
      else {
        const off = dist([a.cx, a.cy], [Ox, Oy])
        // a ring about the centre begins at its top; any other begins at its point nearest the centre
        const a0 = off < EPS ? -Math.PI / 2 : Math.atan2(Oy - a.cy, Ox - a.cx)
        out.push(stroke({ kind: 'ring', i, ring: { cx: a.cx, cy: a.cy, r: a.r, a0, dir: 1, off }, len: TAU * a.r, slot: slot++ }))
      }
      return
    }
    if (shape[0] === 'polygon') {
      const pts = shape[1].points
        .trim()
        .split(/\s+/)
        .map((p) => p.split(',').map(Number) as Pt)
      const segs: Seg[] = pts.map((p, k) => ({ k: 'L', p: [p, pts[(k + 1) % pts.length]] }))
      const halves = halvesOf(segs, Ox)
      if (halves) {
        const s = slot++
        for (const h of halves) out.push(stroke({ kind: 'frame', i, segs: h, slot: s }))
      } else {
        // not mirrored about the axis: one pen, from its highest corner
        let k = 0
        segs.forEach((s, j) => {
          if (s.p[0][1] < segs[k].p[0][1]) k = j
        })
        out.push(stroke({ kind: 'frame', i, segs: segs.slice(k).concat(segs.slice(0, k)), slot: slot++ }))
      }
      return
    }
    const a = shape[1]
    for (const sp of subpaths(a.d)) {
      const t = a.transform
      const segs = sp.segs
      if (sp.closed && segs.length === 2 && segs[0].k !== 'L' && segs[1].k !== 'L') {
        // a petal: both its sides grown from its root to its tip
        const s = slot++
        out.push(stroke({ kind: 'petal', i, shape: a.d, segs: [segs[0]], transform: t, slot: s }))
        out.push(stroke({ kind: 'petal', i, shape: a.d, segs: [rev(segs[1])], transform: t, slot: s }))
        continue
      }
      if (sp.closed) {
        const halves = t ? null : halvesOf(segs, Ox)
        const s = slot++
        if (halves) for (const h of halves) out.push(stroke({ kind: 'frame', i, segs: h, slot: s }))
        else out.push(stroke({ kind: 'frame', i, segs, transform: t, slot: s }))
        continue
      }
      if (!t) {
        const p0 = segs[0].p[0]
        const p1 = endOf(segs)
        // a line through the centre: from the centre out, both ways
        if (segs.length === 1 && segs[0].k === 'L' && dist(at(segs[0], 0.5), [Ox, Oy]) < EPS) {
          const s = slot++
          out.push(stroke({ kind: 'curve', i, segs: [{ k: 'L', p: [[Ox, Oy], p0] }], slot: s }))
          out.push(stroke({ kind: 'curve', i, segs: [{ k: 'L', p: [[Ox, Oy], p1] }], slot: s }))
          continue
        }
        // a curve mirrored about the axis with a joint on it: from the joint out, both ways
        const k = segs.findIndex((s, j) => j < segs.length - 1 && on(s.p[s.p.length - 1]))
        if (k >= 0 && Math.abs(p0[0] + p1[0] - 2 * Ox) < EPS && Math.abs(p0[1] - p1[1]) < EPS) {
          const s = slot++
          out.push(stroke({ kind: 'curve', i, segs: back(segs.slice(0, k + 1)), slot: s }))
          out.push(stroke({ kind: 'curve', i, segs: segs.slice(k + 1), slot: s }))
          continue
        }
        // a line that ends on the axis begins there
        if (on(p1) && !on(p0)) {
          out.push(stroke({ kind: 'curve', i, segs: back(segs), slot: slot++ }))
          continue
        }
      }
      out.push(stroke({ kind: 'curve', i, segs, transform: t, slot: slot++ }))
    }
  })
  for (const s of out) if (s.segs) s.len = lenOf(s.segs)

  // stages: runs of one kind, in his order
  const stages: Stage[] = []
  for (const s of out) {
    const last = stages[stages.length - 1]
    if (last && last.kind === s.kind) last.items.push(s)
    else stages.push({ kind: s.kind, items: [s], t0: 0, t1: 0 })
  }
  for (const st of stages) {
    if (st.kind === 'ring') {
      // rings of one size set evenly round the centre are swept in turn, clockwise from the top; a mirrored pair is
      // swept at once, each away from the axis
      const bySize = new Map<string, Stroke[]>()
      for (const s of st.items) {
        const r = s.ring!
        const k = (r.off ?? 0) < EPS ? `c${s.i}` : `r${Math.round(r.r)}/${Math.round(r.off ?? 0)}`
        if (!bySize.has(k)) bySize.set(k, [])
        bySize.get(k)!.push(s)
      }
      const order: Stroke[] = []
      for (const g of bySize.values()) {
        if (g.length === 2 && Math.abs(g[0].ring!.cx + g[1].ring!.cx - 2 * Ox) < EPS && Math.abs(g[0].ring!.cy - g[1].ring!.cy) < EPS) {
          g[1].slot = g[0].slot
          for (const s of g) if (s.ring!.cx < Ox) s.ring!.dir = -1
        } else if (g.length >= 3) {
          const ang = (s: Stroke) => (Math.atan2(s.ring!.cx - Ox, -(s.ring!.cy - Oy)) + TAU + 1e-6) % TAU
          g.sort((p, q) => ang(p) - ang(q))
        }
        order.push(...g)
      }
      st.items = order
    } else if (st.kind !== 'petal') {
      // two strokes that mirror each other about the axis are ruled at once
      const seen = new Map<string, { s: Stroke; side: number; used: boolean }>()
      for (const s of st.items) {
        if (s.transform) continue
        const segs = s.segs!
        const a0 = segs[0].p[0]
        const b0 = endOf(segs)
        const key = [Math.abs(a0[0] - Ox), a0[1], Math.abs(b0[0] - Ox), b0[1], s.len].map((v) => Math.round(v * 2)).join(' ')
        const mid = at(segs[Math.floor(segs.length / 2)], 0.5)[0] + b0[0] - 2 * Ox
        const side = Math.sign(Math.round(mid))
        const other = seen.get(key)
        if (other && other.side !== side && other.s.slot !== s.slot && !other.used) {
          s.slot = other.s.slot
          other.used = true
        } else if (!other) seen.set(key, { s, side, used: false })
      }
    }
  }
  return { stages, nodes, O: [Ox, Oy] as Pt }
}

/**
 * How far the innermost point of a letter lies from its outline (its counters count as outline: even-odd), to within
 * `step`. The line that fills a letter grows inward by this much and no more.
 *
 * The same answer as testing every point of the grid against every edge, to the last digit, found quickly (his
 * Hexagon's and Star's letters have thousands of edges, and that took seconds): each row of the grid finds the edges
 * it crosses once, and a point inside looks for its nearest edge in the cells about it, ring by ring, stopping when no
 * farther cell can hold a nearer edge, or as soon as an edge is no farther than the depth already found (it cannot
 * raise it).
 */
function depthOf(subs: Sub[], step: number) {
  const edges: [Pt, Pt][] = []
  for (const sp of subs)
    for (const g of sp.segs) {
      if (g.k === 'L') edges.push([g.p[0], g.p[1]])
      else for (let k = 0; k < 12; k++) edges.push([at(g, k / 12), at(g, (k + 1) / 12)])
    }
  if (!edges.length) return 0
  let X0 = Infinity
  let X1 = -Infinity
  let Y0 = Infinity
  let Y1 = -Infinity
  for (const [a, b] of edges) {
    X0 = Math.min(X0, a[0], b[0])
    X1 = Math.max(X1, a[0], b[0])
    Y0 = Math.min(Y0, a[1], b[1])
    Y1 = Math.max(Y1, a[1], b[1])
  }
  const span = (e: [Pt, Pt], x: number, y: number) => {
    const [a, b] = e
    const vx = b[0] - a[0]
    const vy = b[1] - a[1]
    const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1)))
    return Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy)
  }
  // the edges by cell
  const cs = step * 4
  const nx = Math.max(1, Math.ceil((X1 - X0) / cs))
  const ny = Math.max(1, Math.ceil((Y1 - Y0) / cs))
  const ix = (x: number) => Math.min(nx - 1, Math.max(0, Math.floor((x - X0) / cs)))
  const iy = (y: number) => Math.min(ny - 1, Math.max(0, Math.floor((y - Y0) / cs)))
  const cells: number[][] = Array.from({ length: nx * ny }, () => [])
  edges.forEach(([a, b], e) => {
    for (let j = iy(Math.min(a[1], b[1])); j <= iy(Math.max(a[1], b[1])); j++)
      for (let i = ix(Math.min(a[0], b[0])); i <= ix(Math.max(a[0], b[0])); i++) cells[j * nx + i].push(e)
  })
  // the nearest edge's distance, or any one no greater than `floor`
  const far = (x: number, y: number, floor: number) => {
    const ci = ix(x)
    const cj = iy(y)
    const border = Math.min(x - (X0 + ci * cs), X0 + (ci + 1) * cs - x, y - (Y0 + cj * cs), Y0 + (cj + 1) * cs - y)
    let best = Infinity
    for (let r = 0; r <= Math.max(nx, ny); r++) {
      if (r > 0 && (r - 1) * cs + border >= best) break
      for (let j = cj - r; j <= cj + r; j++) {
        if (j < 0 || j >= ny) continue
        const whole = j === cj - r || j === cj + r
        for (let i = ci - r; i <= ci + r; i += whole ? 1 : 2 * r) {
          if (i < 0 || i >= nx) continue
          for (const e of cells[j * nx + i]) {
            const d = span(edges[e], x, y)
            if (d < best) {
              best = d
              if (best <= floor) return best
            }
          }
        }
      }
    }
    return best
  }
  // the grid's rows, and the edges each one crosses (a[1] > y !== b[1] > y: the lower end at or above it, the upper
  // beyond it)
  const rows: number[] = []
  for (let y = Y0 + step / 2; y < Y1; y += step) rows.push(y)
  const first = (v: number) => {
    let lo = 0
    let hi = rows.length
    while (lo < hi) {
      const m = (lo + hi) >> 1
      if (rows[m] < v) lo = m + 1
      else hi = m
    }
    return lo
  }
  const crossing: number[][] = rows.map(() => [])
  edges.forEach(([a, b], e) => {
    const lo = Math.min(a[1], b[1])
    const hi = Math.max(a[1], b[1])
    for (let r = first(lo); r < rows.length && rows[r] < hi; r++) crossing[r].push(e)
  })
  let depth = 0
  for (let r = 0; r < rows.length; r++) {
    const y = rows[r]
    // where this row crosses the outline: a point is inside when an odd number of crossings lie beyond it
    const xc: number[] = []
    for (const e of crossing[r]) {
      const [a, b] = edges[e]
      xc.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
    }
    xc.sort((p, q) => p - q)
    let k = 0
    for (let x = X0 + step / 2; x < X1; x += step) {
      while (k < xc.length && xc[k] <= x) k++
      if ((xc.length - k) % 2 === 1) depth = Math.max(depth, far(x, y, depth))
    }
  }
  return depth
}

/** The width of the line that fills each of his letters at a level: the slow part of a plan, so worked out once a
    page for each drawing, whatever its cut. */
const depthCache = new WeakMap<Drawing, number[]>()
function depthsOf(D: Drawing) {
  let fw = depthCache.get(D)
  if (!fw) {
    const step = D.view[2] / 240
    fw = D.letters.map(([d]) => r2(2 * (depthOf(subpaths(d), step) + step) * 1.04))
    depthCache.set(D, fw)
  }
  return fw
}

// ---------- its timing -----------------------------------------------------------------------------------------------

// how long a stroke of each kind takes beside the others, and how far into one the next begins
const PACE: Record<Kind, { u: number; st: number }> = {
  ring: { u: 1.25, st: 0.36 },
  frame: { u: 0.95, st: 0.34 },
  petal: { u: 0.8, st: 0.22 },
  curve: { u: 0.7, st: 0.26 },
}
// how far through one stage the next begins
const LAP = 0.6
/** The moments of the whole drawing, as parts of its length T. */
const BEATS = {
  geo: [0.035, 0.74], // the geometry
  nodes: [0.58, 0.88], // its nodes, closed in turn
  clear: [0.47, 0.74], // the lines under the letters give way
  trace: [0.46, 0.26, 0.07], // the letters: the first begins, how long one is traced, the next one's lag
  flood: 0.16, // and how long one fills
}

export type Dot = { ring: Ring; d: number; t: number; first: boolean }
export type Letter = { d: string; rule?: 'evenodd'; subs: { d: string; len: number }[]; fw: number; td: number; tt: number; fd: number; ft: number }
export type Plan = { T: number; O: Pt; strokes: Stroke[]; dots: Dot[]; letters: Letter[]; clear: number[] }

/** The plan of one drawing: every stroke with its moment `d` and its length `t`, in seconds. */
export function plan(D: Drawing, cut: CutSpec): Plan {
  const T = cut.T
  const B = BEATS
  const { stages, nodes, O } = strokesOf(D)
  // the geometry: each stage begins when the one before is part drawn
  let t0 = 0
  let end = 0
  for (const st of stages) {
    const pace = PACE[st.kind]
    const groups = new Map<string, Map<number, Stroke[]>>() // petals of one shape turn as one cascade; all else is one group
    for (const s of st.items) {
      const g = st.kind === 'petal' ? s.shape! : ''
      if (!groups.has(g)) groups.set(g, new Map())
      const slots = groups.get(g)!
      if (!slots.has(s.slot)) slots.set(s.slot, [])
      slots.get(s.slot)!.push(s)
    }
    const longest = Math.max(...st.items.map((s) => s.len))
    let g0 = t0
    let stageEnd = t0
    for (const slots of groups.values()) {
      let j = 0
      let last = g0
      for (const slot of slots.values()) {
        const a = g0 + j * pace.st * pace.u
        for (const s of slot) {
          s.a = a
          s.u = pace.u * (0.6 + 0.4 * (s.len / longest))
          last = Math.max(last, a + s.u)
        }
        j++
      }
      stageEnd = Math.max(stageEnd, last)
      g0 += (last - g0) * 0.4
    }
    end = Math.max(end, stageEnd)
    st.t0 = t0
    st.t1 = stageEnd
    t0 += (stageEnd - t0) * LAP
  }
  const [g0, g1] = B.geo
  const unit = ((g1 - g0) * T) / end
  const strokes: Stroke[] = []
  for (const st of stages)
    for (const s of st.items) {
      s.d = r3(g0 * T + s.a * unit)
      s.t = r3(s.u * unit)
      strokes.push(s)
    }

  // the nodes, clockwise from the top, the circles of one node from the inner out
  const at0 = new Map<string, { cx: number; cy: number; r: number }[]>()
  for (const n of nodes) {
    const k = `${Math.round(n.cx)} ${Math.round(n.cy)}`
    if (!at0.has(k)) at0.set(k, [])
    at0.get(k)!.push(n)
  }
  const groups = [...at0.values()]
  const ang = (g: { cx: number; cy: number }[]) => (Math.atan2(g[0].cx - O[0], -(g[0].cy - O[1])) + TAU + 1e-6) % TAU
  groups.sort((p, q) => ang(p) - ang(q))
  const [n0, n1] = B.nodes
  const nt = 0.13 * T
  const lag = 0.035 * T
  const most = Math.max(1, ...groups.map((g) => g.length))
  const room = (n1 - n0) * T - nt - lag * (most - 1)
  const dots: Dot[] = []
  groups.forEach((g, j) => {
    g.sort((p, q) => p.r - q.r)
    const start = n0 * T + (groups.length > 1 ? (room * j) / (groups.length - 1) : 0)
    g.forEach((n, k) => {
      // begins at its point farthest from the centre
      const a0 = Math.atan2(n.cy - O[1], n.cx - O[0])
      dots.push({ ring: { cx: n.cx, cy: n.cy, r: n.r, a0, dir: 1 }, d: r3(start + k * lag), t: r3(nt), first: k === 0 })
    })
  })

  // the letters: each outline traced, then filled from its edge inward; the last one filled by the drawing's end (with
  // more than three letters the lag between them shortens, else the last fill was cut off where the still logo takes
  // the drawing's place: his Hexagon's fifth at an eighth of its fill)
  const [l0, lt, lag0] = B.trace
  const ll = Math.min(lag0, (1 - l0 - lt + 0.02 - B.flood) / Math.max(1, D.letters.length - 1))
  const depths = depthsOf(D)
  const letters = D.letters.map(([d, rule], i): Letter => {
    const sps = subpaths(d)
    const subs = sps.map((sp) => ({ d: dOf(sp.segs) + (sp.closed ? ' Z' : ''), len: lenOf(sp.segs) }))
    // the line that fills it is centred on the outline, so it reaches half its weight inward
    const fw = depths[i]
    const td = (l0 + i * ll) * T
    const tt = lt * T
    const fd = td + tt - 0.02 * T
    const ft = B.flood * T
    return { d, rule, subs, fw, td: r3(td), tt: r3(tt), fd: r3(fd), ft: r3(ft) }
  })
  return { T, O, strokes, dots, letters, clear: B.clear.map((v) => r3(v * T)) }
}

// ---------- rings ----------------------------------------------------------------------------------------------------

/**
 * A ring is drawn on his own circle, never on a path made to look like it: a browser renders a circle begun at
 * another point, or built of arcs, a fraction of a pixel differently (measured in Chromium, even for his circle turned
 * by 30 degrees), and the ring would shimmer as the still logo took its place. His circle begins at three o'clock and
 * runs clockwise; a dash pattern as long as the circle wraps round that point, so the line can begin anywhere: the
 * dash grows from nothing to the whole circle (da0 to da1) while the pattern's offset places its start (o0 to o1; it
 * moves only when the line is drawn the other way round). All offsets are positive.
 */
export const ringVars = ({ r, a0, dir }: Ring) => {
  const C = TAU * r
  const s = (((a0 % TAU) + TAU) % TAU) / TAU
  const o0 = (1 - s) * C
  return { da0: `0 ${r3(C)}`, da1: `${r3(C)} 0`, o0: r3(o0), o1: r3(dir > 0 ? o0 : o0 + C) }
}
/** The pen's point of light on a ring: one short dash that goes once round. */
export const ringBead = ({ r, a0, dir }: Ring) => {
  const C = TAU * r
  const P = C + 0.01
  const s = (((a0 % TAU) + TAU) % TAU) / TAU
  return { da: `0.01 ${r3(C)}`, o0: r3(dir > 0 ? 2 * P - s * C : P - s * C), o1: r3(dir > 0 ? P - s * C : 2 * P - s * C) }
}
