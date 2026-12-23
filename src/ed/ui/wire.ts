/**
 * Beyond the Interface's title (the artist, 2026-12-23: "change airship and use a wire framed UI design that's animated";
 * the mockup: "this is what this story should look like and portray"): three of his own pages, each drawn as a wireframe
 * standing off the page in depth, its machine traced from his picture, filled by a line of light with the finished
 * design, emptied again and redrawn as the next. His NN Design emblem turns beside it as a wire. A canvas in lines, no
 * WebGL. A tap brings the next page; the page leans to the pointer. Without motion one wireframe stands, still.
 */
import EDGES from './edges.json'
import LOGO from './emblem.json'
import { cl, mix, sm, type Emblem, type Pt2 } from './math'
import { PIC } from './pictures'

const E = LOGO as unknown as Emblem
/** One page's whole turn, in seconds. */
const LEN = 8.6

/** A part of a page: x, y, w, h in hundredths of it, its kind (b a box, i a picture, h a headline, c a circle, t<n> n
 *  lines of words) and how far it stands off the page. */
type Part = [number, number, number, number, string, number]
const FRAME: Part = [0, 0, 100, 100, 'b', -46]
const row = (xs: number[], ws: number[], y: number, h: number): Part[] => xs.map((x, i) => [x, y, ws[i], h, 't1', 44])
const LEXUS: Part[] = [
  FRAME, [10.5, 0.8, 9, 5.6, 'i', 30], ...row([30.5, 36.4, 41.6, 48.6, 54.4, 60.6], [3, 2.6, 4.4, 3, 3.4, 1.6], 2.9, 1.4),
  [0, 7.5, 99, 50.5, 'i', 0], [4.2, 21, 0.2, 21, 'b', 50], [5.5, 22.3, 32, 7, 'h', 74], [5.5, 30.6, 34, 7, 'h', 74], [5.5, 39.6, 34.5, 1.7, 't1', 60],
  [5.3, 43.8, 5.2, 2.4, 'b', 104], [11.4, 43.8, 5.4, 2.4, 'b', 104], [2.7, 62.2, 93, 0.2, 'b', 10], [0, 66.5, 99, 33.4, 'i', 0],
  [5.5, 66.8, 38.5, 4.4, 'h', 66], [5.5, 72.8, 49.6, 6.8, 'h', 66], [4.2, 67, 0.2, 32, 'b', 40], [5.5, 82, 13.2, 1.6, 't1', 56], [5.5, 85.2, 49, 13, 't4', 50],
]
const HARLEY: Part[] = [
  FRAME, [0.8, 1.5, 7.8, 9.4, 'c', 60], ...row([10, 19, 31, 40.4, 47.4, 53], [7.4, 10.8, 7.4, 5.4, 3.8, 4.6], 8.4, 1.8),
  [0, 14, 100, 86, 'i', 0], [78.8, 1.6, 15, 2.8, 'b', 52], [1, 23, 24.4, 8.6, 'h', 84], [1, 33.8, 33.6, 10.6, 'h', 84], [1, 49.4, 22, 2, 't1', 66],
  [1, 54, 15.6, 4, 'b', 118], [78.8, 7, 18.4, 4.6, 'b', 52], [0, 13.6, 100, 0.2, 'b', 10], [92, 14.8, 2.4, 4, 'c', 70], [95, 14.8, 2.4, 4, 'c', 70],
  [44, 96, 1.6, 2.4, 'c', 70], [46.2, 96, 1.6, 2.4, 'c', 70], [48.3, 96, 1.6, 2.4, 'c', 70], [50.4, 96, 1.6, 2.4, 'c', 70],
]
const APS: Part[] = [
  FRAME, [2.2, 5.6, 5.6, 4, 'c', 40], ...row([14, 25.8, 32, 43.8, 52.6], [9.6, 4, 9.6, 6.4, 11.4], 7, 1.6),
  [85, 4, 15, 7.4, 'b', 60], [14, 28.5, 71.8, 23, 'b', 0], [14, 15.6, 16.6, 3, 'h', 74], [14, 21.2, 36, 5.6, 'b', 96], [50, 21.2, 35.8, 5.6, 'b', 70],
  [16.4, 30.6, 43.4, 2, 't1', 56], [16.4, 35.6, 11.2, 12, 'i', 104], [27.6, 35.6, 11.2, 12, 'i', 122], [38.8, 35.6, 11.2, 12, 'i', 104],
  [14, 51.8, 71.8, 22.6, 'b', 0], [56.5, 35.6, 11.3, 12, 'i', 122], [67.8, 35.6, 11.3, 12, 'i', 104], [21.8, 59, 11.3, 12, 'i', 122],
  [33.1, 59, 11.3, 12, 'i', 104], [56.5, 59, 11.3, 12, 'i', 122], [67.8, 59, 11.3, 12, 'i', 104],
]
const PAGES: { parts: Part[]; src: string; edges: number[][] | null }[] = [
  { parts: LEXUS, src: PIC.c1, edges: EDGES[0] },
  { parts: HARLEY, src: PIC.c5, edges: EDGES[1] },
  { parts: APS, src: PIC.c7, edges: null },
]
const MOST = Math.max(...PAGES.map((p) => p.parts.length))
for (const p of PAGES) while (p.parts.length < MOST) p.parts.push([50, 50, 0, 0, 'b', 0])

/** Where things stand in the title's box, in its own units (Tale.tsx gives the box: 900 × 600, on phones 390 × 250). */
const WIDE = { w: 900, page: 700, x: 435, y: 300, D: 1500, off: 0.62, logo: [802, 452, 176], over: [70, 20, 90, 20], line: 1.15, trace: 1, wire: 1.1 }
const TALL = { w: 390, page: 312, x: 195, y: 117, D: 886, off: 0.34, logo: [330, 199, 82], over: [30, 64, 30, 16], line: 1, trace: 0.75, wire: 0.9 }

export interface Wire {
  /** The drawing begins. */
  start: () => void
  end: () => void
  /** For the checks: page `n` at second `t` of its turn. */
  at: (n: number, t: number) => void
}

export function wire(host: HTMLElement, phone: boolean, motion: boolean): Wire {
  const L = phone ? TALL : WIDE
  const root = document.createElement('div')
  root.className = 'ed-ui-title'
  const pages = PAGES.map((p) => {
    const im = new Image()
    im.alt = ''
    im.decoding = 'async'
    im.src = p.src
    root.append(im)
    return im
  })
  const cv = document.createElement('canvas')
  root.append(cv)
  host.replaceChildren(root)
  const g = cv.getContext('2d')!

  let k = 1
  let q = 1
  const ph = L.page * 0.625
  const [ol, ot, or, ob] = L.over
  const size = () => {
    k = host.clientWidth / L.w || 1
    const h = host.clientHeight / k
    q = k * Math.min(2, devicePixelRatio)
    cv.width = Math.round((L.w + ol + or) * q)
    cv.height = Math.round((h + ot + ob) * q)
    Object.assign(cv.style, { left: `${-ol * k}px`, top: `${-ot * k}px`, width: `${(L.w + ol + or) * k}px`, height: `${(h + ot + ob) * k}px` })
    for (const im of pages) Object.assign(im.style, { left: `${(L.x - L.page / 2) * k}px`, top: `${(L.y - ph / 2) * k}px`, width: `${L.page * k}px`, height: `${ph * k}px` })
  }

  let t = 0
  let clock = 0
  let spin = 0
  let kick = 0
  let cur = 0
  let prev = -1
  // the page leans to the pointer
  let [tx, ty, ax, ay] = [0, 0, 0, 0]
  let [sx, cx, sy, cy] = [0, 1, 0, 1]
  let fill = 0
  let drawnLogo = 0

  const P = (px: number, py: number, z: number): Pt2 => {
    const x = (px / 100 - 0.5) * L.page
    const y = (py / 100 - 0.5) * ph
    const X = x * cy + z * sy
    const Z1 = -x * sy + z * cy
    const Y = y * cx - Z1 * sx
    const Z = y * sx + Z1 * cx
    const f = L.D / (L.D - Z)
    return [L.x + X * f, L.y + Y * f]
  }
  /** A line drawn as far as `d` along its length. */
  const line = (pts: Pt2[], d: number) => {
    if (d <= 0) return
    g.beginPath()
    if (d >= 1) {
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))
      return g.stroke()
    }
    const ls = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]))
    let left = ls.reduce((a, b) => a + b, 0) * d
    g.moveTo(pts[0][0], pts[0][1])
    for (let i = 0; i < ls.length && left > 0; i++) {
      const f = Math.min(1, left / (ls[i] || 1))
      g.lineTo(mix(pts[i][0], pts[i + 1][0], f), mix(pts[i][1], pts[i + 1][1], f))
      left -= ls[i]
    }
    g.stroke()
  }
  const faint = (a: number, f: () => void) => {
    const was = g.globalAlpha
    g.globalAlpha = was * a
    f()
    g.globalAlpha = was
  }
  const part = (kind: string, x: number, y: number, w: number, h: number, z: number, d: number) => {
    if (w < 0.02 && h < 0.02) return
    if (kind === 'c') return line(Array.from({ length: 29 }, (_, i) => P(x + w / 2 + (Math.cos((i / 28) * 2 * Math.PI) * w) / 2, y + h / 2 + (Math.sin((i / 28) * 2 * Math.PI) * h) / 2, z)), d)
    if (kind[0] === 't') {
      const n = +kind[1]
      for (let i = 0; i < n; i++) line([P(x, y + (h * (i + 0.5)) / n, z), P(x + w * (i === n - 1 && n > 1 ? 0.55 : 1), y + (h * (i + 0.5)) / n, z)], d * 1.6 - i * 0.15)
      return
    }
    line([P(x, y, z), P(x + w, y, z), P(x + w, y + h, z), P(x, y + h, z), P(x, y, z)], d)
    if (kind === 'i')
      faint(0.42, () => {
        line([P(x, y, z), P(x + w, y + h, z)], d * 1.8 - 0.8)
        line([P(x + w, y, z), P(x, y + h, z)], d * 1.8 - 0.8)
      })
    if (kind === 'h')
      faint(0.6, () => {
        for (let i = 1; i < 7; i++) line([P(x + (w * i) / 7, y + h, z), P(x + (w * (i - 0.45)) / 7, y, z)], d * 2 - 1)
      })
  }
  /** His emblem as a wire: its outlines before and behind, joined. Over a filled page a dark line lies under it. */
  const emblem = (a: number) => {
    const [x, y, s] = L.logo
    const C = Math.cos(a)
    const S = Math.sin(a)
    const at = (p: Pt2, dz: number): Pt2 => {
      const u = ((p[0] - E.w / 2) / E.h) * s
      const v = ((p[1] - E.h / 2) / E.h) * s
      const f = L.D / (L.D - (-u * S + dz * C) - 60)
      return [x + (u * C + dz * S) * f, y + v * f]
    }
    const ring = (dz: number) => {
      for (const c of E.c) line([...c.p, c.p[0]].map((p) => at(p, dz)), drawnLogo)
    }
    if (fill > 0.02 && drawnLogo >= 1) {
      g.lineWidth = L.wire * 3.6
      g.strokeStyle = '#07090c'
      g.globalAlpha = 0.8 * fill
      ring(s * 0.05)
    }
    g.lineWidth = L.wire
    g.strokeStyle = '#fff'
    g.globalAlpha = 0.4
    ring(-s * 0.05)
    g.globalAlpha = 1
    ring(s * 0.05)
    g.globalAlpha = 0.45
    for (const c of E.c) {
      const step = Math.max(1, Math.round(c.p.length / 14))
      for (let i = 0; i < c.p.length; i += step) line([at(c.p[i], -s * 0.05), at(c.p[i], s * 0.05)], drawnLogo * 3 - 2)
    }
  }
  const traced = (edges: number[][] | null, d: number, alpha: number, open: number) => {
    if (!edges || d <= 0 || alpha <= 0.01) return
    g.lineWidth = L.trace
    g.strokeStyle = '#f3e9cd'
    g.globalAlpha = alpha * 0.8
    edges.forEach((l, i) => {
      const pts: Pt2[] = []
      for (let j = 0; j < l.length; j += 2) pts.push(P(l[j] / 10, l[j + 1] / 6.25, 26 * open * L.off))
      line(pts, d * 1.7 - (i / edges.length) * 0.7)
    })
  }

  const draw = () => {
    fill = pages[cur].complete && pages[cur].naturalWidth ? sm((t - 3.1) / 1.5) * (1 - sm((t - LEN + 1.3) / 1.1)) : 0
    const flat = sm((t - 2.5) / 1.3) * (1 - sm((t - LEN + 1) / 1))
    const open = 1 - flat
    const ry = (motion ? mix(-0.42, -0.14, flat) + Math.sin(clock * 0.42) * 0.1 * open + Math.sin(clock * 0.3) * 0.05 : -0.36) + ax * 0.28
    const rx = mix(0.3, 0.08, flat) + Math.cos(clock * 0.36) * 0.05 * open - ay * 0.2
    sy = Math.sin(ry)
    cy = Math.cos(ry)
    sx = Math.sin(-rx)
    cx = Math.cos(rx)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, cv.width, cv.height)
    g.setTransform(q, 0, 0, q, ol * q, ot * q)
    g.lineJoin = 'round'
    const out = t > LEN - 1.4
    pages.forEach((im, i) => {
      const on = i === cur && fill > 0.001
      im.style.opacity = on ? '1' : '0'
      if (!on) return
      im.style.transform = `perspective(${L.D * k}px) rotateX(${rx}rad) rotateY(${ry}rad)`
      im.style.clipPath = out ? `inset(0 0 0 ${(1 - fill) * 100}%)` : `inset(0 ${(1 - fill) * 100}% 0 0)`
    })
    const dim = 1 - fill * 0.94
    const was = prev < 0 ? null : PAGES[prev].parts
    PAGES[cur].parts.forEach((b, i) => {
      const a = was ? was[i] : b
      const m = was ? sm((t - i * 0.028) / 1.15) : 1
      const d = was ? 1 : sm((t - 0.15 - i * 0.05) / 1.1)
      const v = (j: 0 | 1 | 2 | 3) => mix(a[j], b[j], m)
      const z = mix(a[5], b[5], m) * open * L.off
      g.lineWidth = (i ? 1 : 1.2) * L.line
      g.strokeStyle = b[4] === 'h' || (b[4] === 'b' && b[5] > 90) ? '#fff' : '#d3bd87'
      const al = (i ? 0.86 : 0.95) * dim
      if (a[4] !== b[4] && m < 1) {
        g.globalAlpha = al * (1 - m)
        part(a[4], v(0), v(1), v(2), v(3), z, 1)
      }
      g.globalAlpha = a[4] === b[4] ? al : al * m
      part(b[4], v(0), v(1), v(2), v(3), z, d)
    })
    if (prev >= 0) traced(PAGES[prev].edges, 1, 1 - sm(t / 0.7), open)
    traced(PAGES[cur].edges, sm((t - 0.7) / 1.9), dim, open)
    if (fill > 0.002 && fill < 0.998) {
      const x = (out ? 1 - fill : fill) * 100
      g.lineWidth = 1.6
      g.strokeStyle = '#fff'
      g.globalAlpha = 0.95
      line([P(x, -3, 0), P(x, 103, 0)], 1)
    }
    drawnLogo = motion && prev < 0 ? Math.max(drawnLogo, sm((clock - 0.5) / 2.2)) : 1
    emblem(motion ? spin - 0.4 * Math.sin(2 * spin) : -0.35)
    g.globalAlpha = 1
  }

  let raf = 0
  let last = 0
  let on = false
  let seen = true
  const step = (dt: number) => {
    t += dt
    clock += dt
    kick *= Math.exp(-dt * 1.9)
    spin += (0.55 + kick) * dt
    ax += (tx - ax) * Math.min(1, dt * 4)
    ay += (ty - ay) * Math.min(1, dt * 4)
    if (t > LEN) {
      t = 0
      prev = cur
      cur = (cur + 1) % PAGES.length
    }
  }
  const tick = (now: number) => {
    raf = 0
    if (!on || !seen) return
    step(Math.min(0.05, (now - last) / 1000))
    last = now
    draw()
    raf = requestAnimationFrame(tick)
  }
  const go = () => {
    if (!on || raf) return
    if (!motion) return draw()
    if (!seen) return
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    go()
  })
  io.observe(host)
  const ro = new ResizeObserver(() => {
    size()
    if (on) draw()
  })
  ro.observe(host)

  const next = () => {
    if (!on) return
    if (!motion) {
      cur = (cur + 1) % PAGES.length
      return draw()
    }
    kick = 5
    t = Math.max(t, LEN - 0.9)
  }
  const lean = (e: PointerEvent) => {
    const r = host.getBoundingClientRect()
    tx = cl((e.clientX - r.left) / r.width, 0, 1) * 2 - 1
    ty = cl((e.clientY - r.top) / r.height, 0, 1) * 2 - 1
  }
  const rest = () => void (tx = ty = 0)
  host.addEventListener('click', next)
  host.addEventListener('pointermove', lean, { passive: true })
  host.addEventListener('pointerleave', rest)
  host.addEventListener('pointercancel', rest)
  size()
  if (!motion) t = 3

  return {
    start: () => {
      on = true
      go()
    },
    at: (n, s) => {
      on = false
      cur = n
      prev = -1
      t = s
      clock = 9
      drawnLogo = 1
      draw()
    },
    end: () => {
      on = false
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      host.removeEventListener('click', next)
      host.removeEventListener('pointermove', lean)
      host.removeEventListener('pointerleave', rest)
      host.removeEventListener('pointercancel', rest)
      root.remove()
    },
  }
}
