/**
 * The wheel of the editorial edition, in wheel units (the navigation's own figures: the compass opens 22, the story
 * ring sits at 112). The approved boards drew it with these measures (desktop and phone, 2026-12-19); here every
 * part is markup drawn once at one unit to the pixel and scaled by its layer, its hairlines kept to one pixel by
 * `vector-effect: non-scaling-stroke` (ed.css).
 */
import { sealWeave } from '../solomon'

export const f = (n: number) => +n.toFixed(2)
/** A point at radius r and angle deg (0 at the top, clockwise). */
export const pol = (r: number, deg: number): [number, number] => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r]

const S = 22
export const RING = 112

const circle = (x: number, y: number, r: number, op: number) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" stroke-opacity="${op}"/>`

/** The heart of the wheel: the Seed and Flower of Life, Metatron's cube, the Seal of Solomon and the golden spiral. */
export function coreMarkup(parts: { seed?: boolean; flower?: boolean; metatron?: boolean; seal?: boolean; spiral?: boolean } = {}) {
  const P = { seed: true, flower: true, metatron: true, seal: true, spiral: true, ...parts }
  const out: string[] = []
  const s = S
  if (P.seed) {
    out.push('<g class="w-seed">', circle(0, 0, s, 0.9))
    for (let i = 0; i < 6; i++) out.push(circle(Math.cos((i * Math.PI) / 3) * s, Math.sin((i * Math.PI) / 3) * s, s, 0.75))
    out.push('</g>')
  }
  if (P.flower) {
    for (let i = 0; i < 6; i++) {
      out.push(circle(Math.cos((i * Math.PI) / 3) * 2 * s, Math.sin((i * Math.PI) / 3) * 2 * s, s, 0.38))
      out.push(circle(Math.cos((i * Math.PI) / 3 + Math.PI / 6) * s * Math.sqrt(3), Math.sin((i * Math.PI) / 3 + Math.PI / 6) * s * Math.sqrt(3), s, 0.38))
    }
    out.push(circle(0, 0, 3 * s, 0.85))
    out.push(circle(0, 0, 3 * s + 3, 0.4))
  }
  if (P.metatron) {
    const pts: [number, number][] = [[0, 0]]
    for (let i = 0; i < 6; i++) pts.push(pol(s, i * 60))
    for (let i = 0; i < 6; i++) pts.push(pol(2 * s, i * 60))
    const d: string[] = []
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) d.push(`M${f(pts[i][0])} ${f(pts[i][1])}L${f(pts[j][0])} ${f(pts[j][1])}`)
    out.push(`<path d="${d.join('')}" stroke-opacity="0.5"/>`)
    for (const [x, y] of pts) out.push(circle(x, y, s / 2, 0.3))
  }
  if (P.seal) {
    const w = sealWeave(2 * s + 2, 4)
    out.push(circle(0, 0, 2 * s + 6, 0.9))
    out.push(circle(0, 0, 2 * s + 8.5, 0.42))
    // The two triangles as bands: a line each side of the ground between, interlaced over and under.
    for (const p of [w.a, w.b, w.over]) out.push(`<path class="w-band" d="${p}"/><path class="w-gap" d="${p}"/>`)
  }
  if (P.spiral) {
    const phi = (1 + Math.sqrt(5)) / 2
    const sp: string[] = []
    for (let i = 0; i <= 720; i++) {
      const t = (i / 720) * 9 * (Math.PI / 2)
      const r = 1.1 * Math.pow(phi, t / (Math.PI / 2))
      if (r > 84) break
      sp.push(`${i ? 'L' : 'M'}${f(Math.cos(t - Math.PI / 2) * r)} ${f(Math.sin(t - Math.PI / 2) * r)}`)
    }
    out.push(`<path class="w-spiral" d="${sp.join('')}" stroke-opacity="0.55"/>`)
  }
  return out.join('')
}

/** The dial: a tick for every degree, longer every ten and thirty, its two rings, and the degrees every thirty. With
 * `top` false (phones) the tick at 0° is a degree's like its neighbours: a phone shows no degrees under the long ticks,
 * and that one stood alone in the middle of the wheel, under the chosen story's diamond, as a stray hairline (the
 * artist, 2026-12-20, on his iPhone: "a hairline in the navigation in the middle that seems out of place"). */
export function dialMarkup(degrees = true, top = true) {
  const t: string[] = []
  for (let d = 0; d < 360; d++) {
    const r1 = d === 0 && !top ? 95.4 : d % 30 === 0 ? 92.5 : d % 10 === 0 ? 94 : 95.4
    const [x1, y1] = pol(r1, d)
    const [x2, y2] = pol(97, d)
    t.push(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`)
  }
  let s = `<path class="w-tick" d="${t.join('')}" stroke-opacity="0.78"/>${circle(0, 0, 97, 0.95)}${circle(0, 0, 99.5, 0.45)}`
  if (degrees)
    for (let i = 0; i < 12; i++) {
      const [x, y] = pol(87.5, i * 30)
      s += `<text class="w-deg" x="${f(x)}" y="${f(y)}">${i * 30}</text>`
    }
  return s
}

/** The story ring and its ticks (every two degrees, none at a story). */
export function ringMarkup(ticks = true) {
  let s = circle(0, 0, RING, 0.9)
  if (ticks) {
    const t: string[] = []
    for (let d = 0; d < 360; d += 2) {
      if (d % 30 === 0) continue
      const [x1, y1] = pol(RING, d)
      const [x2, y2] = pol(RING + 1.4, d)
      t.push(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`)
    }
    s += `<path class="w-tick" d="${t.join('')}" stroke-opacity="0.5"/>`
  }
  return s
}

/** A circle for text to run along. The top path starts at the foot and runs clockwise, so a name centred anywhere
 * on the upper half never straddles its start; the foot path starts at 270° and runs the other way. */
export const arcD = (r: number, foot = false) =>
  foot ? `M${f(-r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(-r)} 0` : `M0 ${f(r)}A${f(r)} ${f(r)} 0 1 1 0 ${f(-r)}A${f(r)} ${f(r)} 0 1 1 0 ${f(r)}`

/** Where text centred at the top (0°) of an arc of radius r starts, as a startOffset. */
export const topOffset = (r: number, foot = false) => f((foot ? 270 / 360 : 180 / 360) * 2 * Math.PI * r)

/** A long name set in two lines along the arc. */
export function split(s: string) {
  if (s.length <= 16) return [s]
  const w = s.split(' ')
  let best = [s]
  let d = 1e9
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(' ')
    const b = w.slice(i).join(' ')
    if (Math.abs(a.length - b.length) < d) {
      d = Math.abs(a.length - b.length)
      best = [a, b]
    }
  }
  return best
}

/** The engraved seal (FaithSeal's figure) at radius R: rings, a dial of ticks, the verse round its band, a compass
 * within. Returns the markup and the band's text settings (the band's path is drawn by the caller, with its own id). */
export function sealMarkup(R: number, text: string, lang: 'he' | 'grc') {
  const u = R / 98.5
  const rText = 83 * u
  const circ = 2 * Math.PI * (rText - 2.6 * u)
  const em = lang === 'he' ? 0.56 : 0.7
  let fs = 8.2 * u
  const cap = circ / (fs * em)
  const unit = `${text} · `
  const times = unit.length < cap * 0.55 ? Math.floor(cap / unit.length) : 1
  const set = unit.repeat(times)
  if (set.length > cap) fs = circ / (set.length * em)
  const r = rText - fs * 0.32
  const ring = `M0 ${f(-r)}A${f(r)} ${f(r)} 0 1 1 0 ${f(r)}A${f(r)} ${f(r)} 0 1 1 0 ${f(-r)}`
  const ticks: string[] = []
  for (let d = 0; d < 360; d += 3) {
    const [x1, y1] = pol(95 * u, d)
    const [x2, y2] = pol((d % 30 === 0 ? 89 : 92) * u, d)
    ticks.push(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`)
  }
  const compass = Array.from({ length: 12 }, (_, i) => {
    const [x1, y1] = pol(22 * u, i * 30)
    const [x2, y2] = pol(72 * u, i * 30)
    return `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`
  }).join('')
  const outer =
    `<circle r="${f(98.5 * u)}" stroke-opacity="0.5"/><path d="${ticks.join('')}" stroke-opacity="0.7"/>` +
    `<circle r="${f(95.5 * u)}" stroke-opacity="0.95"/><circle r="${f(89 * u)}" stroke-opacity="0.9"/>` +
    `<circle r="${f(76.5 * u)}" stroke-opacity="0.9"/><circle r="${f(73.5 * u)}" stroke-opacity="0.4"/>`
  const inner = `<path d="${compass}" stroke-opacity="0.35"/><circle r="${f(47 * u)}" stroke-opacity="0.35"/><circle r="${f(22 * u)}" stroke-opacity="0.35"/>`
  return { outer, inner, ring, set, fs: f(fs), length: f(circ * 0.99) }
}
