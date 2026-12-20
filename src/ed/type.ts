/**
 * Couture in the editorial edition (the approved boards, 2026-12-19): Imbue for the headings, its Black cut (the
 * variable font at weight 900 and optical size 100) fitted to a measure, drawn out of its construction lines; Cormorant
 * Garamond for his words; Space Grotesk for the labels. Everything is measured only once the faces have loaded.
 */

import DIGITS from './digits.json'

const FACES = [
  "400 100px 'Imbue Black'",
  '900 100px Imbue',
  '100 100px Imbue',
  "500 100px 'Cormorant Garamond'",
  "italic 500 100px 'Cormorant Garamond'",
  "italic 600 100px 'Cormorant Garamond'",
  "500 100px 'Space Grotesk'",
  "600 100px 'Space Grotesk'",
]

let ready: Promise<void> | null = null
/** Resolves when Couture's faces have loaded (or failed, or after 3 s: the fallbacks are measured then). */
export const fontsReady = () =>
  (ready ??= Promise.race([
    Promise.all(FACES.map((f) => document.fonts.load(f).catch(() => []))).then(() => undefined),
    new Promise<void>((r) => window.setTimeout(r, 3000)),
  ]))

let ctx: CanvasRenderingContext2D | null = null
const c2d = () => (ctx ??= document.createElement('canvas').getContext('2d')!)

export interface Fitted {
  /** The size in board pixels. */
  size: number
  /** The baseline and the cap line, for a line box of line-height 1 whose top is `top`. */
  base: number
  cap: number
  /** The advance width (the measure it was fitted to). */
  width: number
}

/** A word of capitals in Imbue Black fitted to `width`, its line box (line-height 1) starting at `top`. */
export function fitBlack(text: string, width: number, top: number): Fitted {
  const c = c2d()
  c.font = "400 100px 'Imbue Black', Georgia, serif"
  const m = c.measureText(text)
  const size = (100 * width) / m.width
  const k = size / 100
  const asc = (m.fontBoundingBoxAscent || 95) * k
  const desc = (m.fontBoundingBoxDescent || 25) * k
  const base = top + (size - (asc + desc)) / 2 + asc
  return { size, base, cap: base - m.actualBoundingBoxAscent * k, width }
}

/** Figures in Imbue Black whose capitals are `cap` tall, starting at `top`: the size and the baseline. */
export function capBlack(text: string, cap: number, top: number) {
  const c = c2d()
  c.font = "400 100px 'Imbue Black', Georgia, serif"
  const m = c.measureText(text)
  const size = (100 * cap) / (m.actualBoundingBoxAscent || 70)
  return { size, base: top + cap, width: (m.width * size) / 100 }
}

/** The advance width of `text` in Imbue Black at `size` (board pixels). */
export function blackWidth(text: string, size: number) {
  const c = c2d()
  c.font = "400 100px 'Imbue Black', Georgia, serif"
  return (c.measureText(text).width * size) / 100
}

const f = (n: number) => +n.toFixed(2)

/**
 * The construction of a fitted word, as the boards drew it: its cap line and baseline run across the board (x0 to
 * x1), a compass circle with its point at each end of the word on both lines, and a scale of ticks every 12 px under
 * it (longer every five and ten). Each line is split at the word's centre, so it can be drawn outward from there.
 */
export function construction(o: { cx: number; width: number; cap: number; base: number; x0: number; x1: number; r: number }) {
  const { cx, width, cap, base, x0, x1, r } = o
  const left = cx - width / 2
  const right = cx + width / 2
  const a = left - 26
  const b = right + 26
  let lines = ''
  let circles = ''
  for (const y of [cap, base]) {
    lines += `<line class="cl-l" x1="${f(cx)}" y1="${f(y)}" x2="${f(x0)}" y2="${f(y)}"/><line class="cl-l" x1="${f(cx)}" y1="${f(y)}" x2="${f(x1)}" y2="${f(y)}"/>`
    for (const x of [a, b]) circles += `<circle class="cl-c" cx="${f(x)}" cy="${f(y)}" r="${r}"/><circle class="cl-d is-dot" cx="${f(x)}" cy="${f(y)}" r="1.6"/>`
  }
  let ticks = ''
  for (let x = left, k = 0; x <= right + 0.5; x += 12, k++) {
    const h = k % 10 === 0 ? 9 : k % 5 === 0 ? 6 : 3.5
    ticks += `<line class="cl-t" x1="${f(x)}" y1="${f(base + 9)}" x2="${f(x)}" y2="${f(base + 9 + h)}"/>`
  }
  return `<g class="ed-cl">${lines}${circles}${ticks}</g>`
}

const DG = DIGITS as { upm: number; top: number; digits: Record<string, { adv: number; paths: string[] }> }
const tops = new Map<string, number>()
/** How tall a figure's ink stands above the baseline, in font units (its outline's highest point). */
const topOf = (ch: string) => {
  let t = tops.get(ch)
  if (t === undefined) {
    t = 0
    for (const d of DG.digits[ch]?.paths ?? []) {
      const n = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
      for (let i = 1; i < n.length; i += 2) t = Math.max(t, -n[i])
    }
    tops.set(ch, t || DG.top)
  }
  return t || DG.top
}

export interface Figure {
  /** Where the figure stands: its origin on the baseline, and its scale from font units. */
  x: number
  y: number
  k: number
  /** Its contours, each a path of its own (so each can draw itself: pathLength 1). */
  paths: string[]
}

/**
 * Figures in Imbue Black as outlines that draw themselves (the boards' outlined numbers): each contour of each figure
 * a path in font units, placed by translate(x y) scale(k). The figures' ink is `cap` tall from `top`; `x` is where
 * the text starts (or its middle, or its end), as an SVG text's x would be.
 */
export function outlineFigures(text: string, x: number, top: number, cap: number, anchor: 'start' | 'middle' | 'end' = 'start') {
  const chars = [...text].filter((ch) => DG.digits[ch])
  const k = cap / Math.max(...chars.map(topOf), 1)
  const width = chars.reduce((w, ch) => w + DG.digits[ch].adv * k, 0)
  let at = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2
  const base = top + cap
  const digits: Figure[] = chars.map((ch) => {
    const g = DG.digits[ch]
    const d = { x: f(at), y: f(base), k: +k.toFixed(5), paths: g.paths }
    at += g.adv * k
    return d
  })
  return { digits, width, base }
}
