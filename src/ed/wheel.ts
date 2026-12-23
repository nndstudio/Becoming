/**
 * The editorial edition's wheel (the approved boards, 2026-12-19): the navigation's sacred geometry drawn in ink on
 * paper, the twelve stories round its ring, a treated work at its heart. One wheel for the whole edition, never
 * rebuilt: on the home page it turns with the visitor's scroll, swipe or drag, and a name lights under the mouse;
 * inside a story it waits at the left edge (desktop) or the foot (phones) and counts the passages. Drawn as SVG in
 * wheel units (geo.ts) and sized in CSS pixels, so its hairlines stay one pixel at any size (`vector-effect:
 * non-scaling-stroke`, ed.css); moved by GSAP, or by the hand, through `pose` and `apply()`, never by React.
 */
import { arcD, coreMarkup, dialMarkup, f, pol, RING, ringMarkup, split, topOffset } from './geo'
import { STORIES } from './stories'
import { faceOf, heart as heartArt, heartKind } from './art'
import type { ChapterId } from '../content/story'

const NS = 'http://www.w3.org/2000/svg'

/** Where the wheel is: its centre in CSS pixels, its scale in CSS pixels per wheel unit, the ring's turn in degrees. */
export interface Pose {
  x: number
  y: number
  s: number
  rot: number
}

/** Which names the ring carries: round the arc (home), out from 3 o'clock (a story, desktop), the one at the top
 * with its neighbours' names along the ring (a story, phones), or none. */
export type NameMode = 'home' | 'index' | 'foot' | 'none'

const NAME_R = 124.5
/** Phones, in a story: the neighbours' names along the ring, and how far apart two lines of one stand. */
const NEAR_R = RING + 4.6
const NEAR_LINE = 4.2
/** The story's name over the ring in a story (phones), and while a finger turns the wheel there (setBig). */
const FOOT_SIZE = 6.9
const BIG_SIZE = 15
const HEART = 104
/** The home ring's names under a pointer (wheel units, nameAt): from just inside the ring and its diamonds to beyond
 * the names. Its outer edge is also as far as the mouse can take hold of the wheel. */
export const NAME_BAND = [RING - 4, 146] as const
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const mod = (a: number) => ((a % 360) + 360) % 360
/** The angle between a and b, 0 to 180. */
const apart = (a: number, b: number) => Math.abs(mod(a - b + 180) - 180)
const n2 = (i: number) => String(i + 1).padStart(2, '0')
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

export class Wheel {
  readonly el: HTMLDivElement
  pose: Pose = { x: 0, y: 0, s: 1, rot: 0 }
  /** 0 … 1: the index names' share against the home names' (they crossfade on entering a story). */
  mix = { index: 0 }
  private phone: boolean
  private core: SVGSVGElement
  private top: SVGSVGElement
  private hearts: HTMLDivElement
  private rotG: SVGGElement
  private homeNames: { top: SVGGElement; foot: SVGGElement }[] = []
  private indexNames: SVGGElement[] = []
  private footNums: SVGGElement[] = []
  private footName: SVGTextElement
  private ticks: SVGGElement
  private over: SVGGElement
  private faceGrad: SVGRadialGradientElement
  private diamonds: SVGRectElement[] = []
  private sub: SVGTextElement
  private B_CORE = 100
  private B_TOP: number
  private lastS = -1
  private mode: NameMode = 'home'
  active = -1
  heartId: ChapterId | null = null
  private passages: { n: number; at: number } | null = null

  constructor(host: HTMLElement, phone: boolean, uid = 'w') {
    this.phone = phone
    this.B_TOP = phone ? 150 : 185
    const el = document.createElement('div')
    el.className = `w${phone ? ' is-phone' : ''}`
    el.setAttribute('aria-hidden', 'true')
    this.el = el

    // Under the heart: the core geometry (Seed and Flower of Life, Metatron's cube, the Seal, the golden spiral).
    this.core = this.svg('w-core', this.B_CORE)
    this.core.innerHTML = `<g class="w-geo">${coreMarkup()}</g>`
    el.append(this.core)

    // The heart: the story's treated work (and its bloom), between the geometry and the ring.
    this.hearts = document.createElement('div')
    this.hearts.className = 'w-hearts'
    el.append(this.hearts)

    // Over the heart: the geometry again where a colour work has no face (masked at it), the dial, the ring and its
    // diamonds, the names and the passages.
    const B = this.B_TOP
    const top = this.svg('w-top', B)
    const size = phone ? 6.9 : 5.7
    const arcs = [
      [`${uid}-nm0`, NAME_R, false],
      [`${uid}-nm1`, NAME_R + size * 1.16, false],
      [`${uid}-nf0`, NAME_R + size * 0.72, true],
      [`${uid}-nf1`, NAME_R + size * 1.88, true],
      [`${uid}-nn0`, NEAR_R, false],
      [`${uid}-nn1`, NEAR_R + NEAR_LINE, false],
    ] as const
    top.innerHTML =
      `<defs>${arcs.map(([id, r, foot]) => `<path id="${id}" d="${arcD(r, foot)}"/>`).join('')}` +
      `<radialGradient id="${uid}-fr" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="69"><stop offset="0.48" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>` +
      `<mask id="${uid}-face" maskUnits="userSpaceOnUse" x="${-B}" y="${-B}" width="${2 * B}" height="${2 * B}"><rect x="${-B}" y="${-B}" width="${2 * B}" height="${2 * B}" fill="url(#${uid}-fr)"/></mask></defs>` +
      `<g class="w-over" mask="url(#${uid}-face)">${coreMarkup()}</g>` +
      `<g class="w-dial">${dialMarkup(true, !phone)}</g>` +
      `<g class="w-ring">${ringMarkup(true)}</g>` +
      `<g class="w-rot"></g><g class="w-idx"></g><g class="w-ticks"></g>` +
      `<text class="w-footname" text-anchor="middle" x="0" y="${f(-(RING + 5.8))}"></text>` +
      `<text class="w-sub" x="${f(RING + 6.4)}" y="7.7"></text>`
    this.top = top
    el.append(top)
    this.over = top.querySelector('.w-over') as SVGGElement
    this.faceGrad = top.querySelector('radialGradient') as SVGRadialGradientElement
    this.rotG = top.querySelector('.w-rot') as SVGGElement
    this.ticks = top.querySelector('.w-ticks') as SVGGElement
    this.footName = top.querySelector('.w-footname') as SVGTextElement
    this.sub = top.querySelector('.w-sub') as SVGTextElement
    const idx = top.querySelector('.w-idx') as SVGGElement

    const dia = phone ? 3.2 : 2.4
    STORIES.forEach((st, i) => {
      const name = st.name.toUpperCase()
      const lines = split(name)
      // a diamond on the ring at the story's place
      const d = document.createElementNS(NS, 'rect')
      d.setAttribute('class', 'w-dia')
      d.setAttribute('x', f(-dia / 2) + '')
      d.setAttribute('y', f(-dia / 2) + '')
      d.setAttribute('width', dia + '')
      d.setAttribute('height', dia + '')
      d.setAttribute('transform', `rotate(${i * 30}) translate(0 ${-RING}) rotate(45)`)
      this.rotG.append(d)
      this.diamonds.push(d)

      // home: along the arc, upright on the upper half and along the foot on the lower; its own colours for when it
      // lights under the mouse (setHover)
      const g = document.createElementNS(NS, 'g')
      g.setAttribute('class', 'w-name')
      g.setAttribute('transform', `rotate(${i * 30})`)
      g.style.setProperty('--name-l', st.text)
      const on = (id: string, r: number, foot: boolean, text: string) =>
        `<text><textPath href="#${id}" startOffset="${topOffset(r, foot)}" text-anchor="middle">${esc(text)}</textPath></text>`
      const [tA, tB, fA, fB, nA, nB] = arcs
      const topHtml =
        lines.length === 1 ? on(tA[0], tA[1], false, `${n2(i)}\u2002${lines[0]}`) : on(tB[0], tB[1], false, `${n2(i)}\u2002${lines[0]}`) + on(tA[0], tA[1], false, lines[1])
      const footHtml =
        lines.length === 1 ? on(fA[0], fA[1], true, `${n2(i)}\u2002${lines[0]}`) : on(fA[0], fA[1], true, `${n2(i)}\u2002${lines[0]}`) + on(fB[0], fB[1], true, lines[1])
      g.innerHTML = `<g class="w-top-name">${topHtml}</g><g class="w-foot-name">${footHtml}</g>`
      this.rotG.append(g)
      this.homeNames.push({ top: g.firstChild as SVGGElement, foot: g.lastChild as SVGGElement })

      // a story's index (desktop): out from the ring at 3 o'clock, sized for the story pose (k 3.9)
      const ig = document.createElementNS(NS, 'g')
      ig.setAttribute('class', 'w-iname')
      ig.style.setProperty('--name-t', st.tone)
      const fs = 4.23
      const x = RING + 5.64
      ig.innerHTML =
        lines.length === 1
          ? `<text x="${f(x)}" y="0">${esc(`${n2(i)}\u2002${lines[0]}`)}</text>`
          : `<text x="${f(x)}" y="${f(-fs * 0.56)}">${esc(`${n2(i)}\u2002${lines[0]}`)}</text><text x="${f(x + fs * 1.56)}" y="${f(fs * 0.62)}">${esc(lines[1])}</text>`
      idx.append(ig)
      this.indexNames.push(ig)

      // phones in a story: the neighbours' names on the ring (the artist, 2026-12-23: "switch stories with ease")
      const ng = document.createElementNS(NS, 'g')
      ng.setAttribute('class', `w-fnum${lines.length > 1 ? ' is-two' : ''}`)
      ng.setAttribute('transform', `rotate(${i * 30})`)
      ng.innerHTML =
        lines.length === 1 ? on(nA[0], nA[1], false, `${n2(i)}\u2002${lines[0]}`) : on(nB[0], nB[1], false, `${n2(i)}\u2002${lines[0]}`) + on(nA[0], nA[1], false, lines[1])
      this.rotG.append(ng)
      this.footNums.push(ng)
    })
    host.append(el)
  }

  private svg(cls: string, B: number) {
    const s = document.createElementNS(NS, 'svg')
    s.setAttribute('class', cls)
    s.setAttribute('viewBox', `${-B} ${-B} ${2 * B} ${2 * B}`)
    return s
  }

  /** Which names show, and how the ring is dressed (the dial's degrees only on the home page on computers). */
  setMode(mode: NameMode) {
    this.mode = mode
    this.el.dataset.mode = mode
    this.apply(true)
  }

  setActive(i: number) {
    if (i === this.active) return
    const prev = this.active
    this.active = i
    const st = STORIES[i]
    this.el.style.setProperty('--tone', st.tone)
    this.el.style.setProperty('--tone-text-l', st.text)
    this.el.style.setProperty('--tone-text-d', st.dark)
    // the name in the night (the end's cream copy): its own colour where that reads on the night, else its light one
    this.el.style.setProperty('--tone-night', onNight(st.tone) >= 4.5 ? st.tone : st.dark)
    this.diamonds.forEach((d, k) => d.classList.toggle('is-on', k === i))
    this.homeNames.forEach((n, k) => (n.top.parentNode as SVGGElement).classList.toggle('is-on', k === i))
    this.indexNames.forEach((n, k) => n.classList.toggle('is-on', k === i))
    this.footNums.forEach((n, k) => n.classList.toggle('is-on', k === i))
    // the index names grow from the active story's size (they are drawn at 21 px for it, 16.5 for the rest)
    this.footName.textContent = `${st.n}\u2002${st.name.toUpperCase()}`
    this.sizeFoot()
    if (prev < 0) this.apply(true)
  }

  /** Phones, in a story: the name over the ring grows while a finger turns the wheel (Edition.tsx), as large as the
   * screen's width lets it. */
  setBig(on: boolean) {
    this.big = on
    this.sizeFoot()
  }
  private big = false
  private sizeFoot() {
    if (!this.phone) return
    let size = FOOT_SIZE
    if (this.big) {
      // its width at the size it has at rest, whatever size it has now
      const now = parseFloat(getComputedStyle(this.footName).fontSize) || FOOT_SIZE
      const w = (this.footName.getBBox().width / now) * FOOT_SIZE
      size = Math.max(FOOT_SIZE, Math.min(BIG_SIZE, w ? (FOOT_SIZE * 0.9 * innerWidth) / (w * this.pose.s) : FOOT_SIZE))
    }
    this.footName.style.fontSize = size === FOOT_SIZE ? '' : `${f(size)}px`
    this.footName.setAttribute('y', f(-(RING + 5.8 + ((size - FOOT_SIZE) / (BIG_SIZE - FOOT_SIZE)) * 2.7)) + '')
  }

  /**
   * Where story i's name stands beside a story, for a target the visitor can tap or click over it (Edition.tsx, the
   * picks): the wheel's centre and the name's turn about it, and the target's box in the name's own frame (CSS pixels),
   * from the ring (its diamond) to the end of the name, at least 44 px high. Computers: the names out from 3 o'clock
   * (the story's and its neighbours'). Phones: the story's name over the ring's top, from the ring up, so nothing is
   * tapped in the screen's last 70 board pixels (the phone board); and its neighbours' names along the ring, from the
   * diamond out (2026-12-23). Null where the name is not shown.
   */
  nameBox(i: number): { x: number; y: number; rot: number; l: number; t: number; w: number; h: number } | null {
    const { x, y, s, rot } = this.pose
    if (this.mode === 'index') {
      const A = mod(i * 30 + rot)
      if (this.mix.index < 0.99 || apart(A, 90) > 40) return null
      const b = this.indexNames[i].getBBox()
      if (!b.width) return null
      const l = (RING - 3) * s
      const r = (b.x + b.width) * s + 10
      const h = Math.max(44, b.height * s + 16)
      const cy = (b.y + b.height / 2) * s
      return { x, y, rot: A - 90, l, t: cy - h / 2, w: r - l, h }
    }
    if (this.mode === 'foot' && i === this.active) {
      const b = this.footName.getBBox()
      if (!b.width) return null
      const w = b.width * s + 32
      const bottom = -RING * s
      const top = Math.min(b.y * s - 8, bottom - 44)
      return { x, y, rot: 0, l: -w / 2, t: top, w, h: bottom - top }
    }
    if (this.mode === 'foot') {
      const A = mod(i * 30 + rot)
      if (apart(A, 0) > 34) return null
      const b = this.footNums[i].getBBox()
      if (!b.width) return null
      const w = Math.max(64, b.width * s + 20)
      const top = b.y * s - 10
      const bottom = Math.max(top + 44, -(RING - 5) * s)
      return { x, y, rot: A, l: -w / 2, t: top, w, h: bottom - top }
    }
    return null
  }

  /** A point on the screen (CSS pixels) as the wheel sees it: its distance from the centre in wheel units, and its
   * angle in degrees (0 at the top, clockwise). */
  polar(x: number, y: number) {
    const dx = x - this.pose.x
    const dy = y - this.pose.y
    return { r: Math.hypot(dx, dy) / this.pose.s, a: mod((Math.atan2(dx, -dy) * 180) / Math.PI) }
  }

  /** The story whose name on the home ring is under the screen point (x, y), or -1. Each name holds its twelfth of the
   * ring, from just inside the ring to beyond the name (NAME_BAND), so every point of the band belongs to a story; only
   * where the name is shown (phones: near the top). */
  nameAt(x: number, y: number) {
    if (this.mode !== 'home' || this.mix.index > 0.01) return -1
    const { r, a } = this.polar(x, y)
    if (r < NAME_BAND[0] || r > NAME_BAND[1]) return -1
    const i = ((Math.round((a - this.pose.rot) / 30) % 12) + 12) % 12
    if (this.phone && apart(i * 30 + this.pose.rot, 0) > 40) return -1
    return i
  }

  /** Story i's name lit in its own colour under the mouse (-1: none), as the chosen story's is: on the home ring, and
   * beside a story on computers (ed.css .is-hover). */
  setHover(i: number) {
    if (i === this.hover) return
    if (this.hover >= 0) this.lit(this.hover, false)
    this.hover = i
    if (i >= 0) this.lit(i, true)
  }
  private hover = -1
  private lit(i: number, on: boolean) {
    ;(this.homeNames[i].top.parentNode as SVGGElement).classList.toggle('is-hover', on)
    this.indexNames[i].classList.toggle('is-hover', on)
  }

  /** The label under the active name in a story (desktop): its section, "01 · The Foundation". */
  setSub(text: string) {
    // a long section name stands on two lines, clear of the words beside it
    const [one, two] = text.split('\n')
    this.sub.textContent = one
    if (two) {
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'tspan')
      t.setAttribute('x', this.sub.getAttribute('x') ?? '0')
      t.setAttribute('dy', '1.35em')
      t.textContent = two
      this.sub.append(t)
    }
    this.sub.setAttribute('y', split(STORIES[Math.max(0, this.active)].name.toUpperCase()).length > 1 ? '11.3' : '7.7')
  }

  /** The passages of the section being read, as ticks by the active story; the one being read in its colour. */
  setPassages(p: { n: number; at: number } | null) {
    const same = p && this.passages && p.n === this.passages.n
    this.passages = p
    if (!p) {
      this.ticks.replaceChildren()
      return
    }
    if (!same) {
      const foot = this.mode === 'foot'
      const [r1, r2] = foot ? [RING - 2.7, RING - 7.3] : [RING - 2.3, RING - 5.64]
      const base = foot ? 0 : 90
      let html = ''
      for (let k = 0; k < p.n; k++) {
        const a = base + (k - (p.n - 1) / 2) * 3.2
        const [x1, y1] = pol(r1, a)
        const [x2, y2] = pol(r2, a)
        html += `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}"/>`
      }
      this.ticks.innerHTML = html
    }
    ;[...this.ticks.children].forEach((t, k) => t.classList.toggle('is-on', k === p.at))
  }

  /** The story's work at the heart: the old one fades, the new one arrives (bloom.ts when it can, else a fade). */
  setHeart(id: ChapterId | null, arrive: (layer: HTMLDivElement, img: HTMLImageElement, arr: string) => Promise<void> | void) {
    if (id === this.heartId) return
    this.heartId = id
    for (const old of [...this.hearts.children] as HTMLElement[]) {
      old.classList.add('is-leaving')
      window.setTimeout(() => old.remove(), 420)
    }
    const face = id ? faceOf(id) : null
    const colour = !!id && heartKind(id) !== 'lines'
    this.el.classList.toggle('has-colour', colour && !!face)
    if (face) {
      this.faceGrad.setAttribute('cx', String(face[0]))
      this.faceGrad.setAttribute('cy', String(face[1]))
    }
    if (!id) return
    const big = 2 * HEART * this.pose.s * Math.min(2, devicePixelRatio || 1) > 900
    const art = heartArt(id, big)
    const layer = document.createElement('div')
    layer.className = 'w-heart'
    const img = new Image()
    img.alt = ''
    img.decoding = 'async'
    img.src = art.src
    layer.append(img)
    this.hearts.append(layer)
    this.over.style.display = colour && face ? '' : 'none'
    void arrive(layer, img, art.arr)
  }

  /** Puts the wheel where `pose` says; `force` redraws the names' fades even when nothing moved. */
  apply(force = false) {
    const { x, y, s, rot } = this.pose
    this.el.style.transform = `translate(${f(x)}px, ${f(y)}px)`
    if (s !== this.lastS) {
      this.lastS = s
      const size = (B: number, node: Element) => {
        const px = 2 * B * s
        ;(node as SVGSVGElement).style.width = (node as SVGSVGElement).style.height = `${f(px)}px`
        ;(node as SVGSVGElement).style.left = (node as SVGSVGElement).style.top = `${f(-px / 2)}px`
      }
      size(this.B_CORE, this.core)
      size(this.B_TOP, this.top)
      const h = 2 * HEART * s
      this.hearts.style.width = this.hearts.style.height = `${f(h)}px`
      this.hearts.style.left = this.hearts.style.top = `${f(-h / 2)}px`
    } else if (!force && rot === this.lastRot) return
    this.lastRot = rot
    this.rotG.setAttribute('transform', `rotate(${f(rot)})`)
    const ix = this.mix.index
    const mode = this.mode
    for (let i = 0; i < 12; i++) {
      const A = mod(i * 30 + rot)
      // home: a name sits on the foot between 100° and 260°, its upright copy going out over five degrees before the
      // foot's comes in over the next five, so the two are never seen over each other (2026-12-22: held there by the
      // hand, both stood at half, unreadable; they crossfaded over ten degrees before); phones show the names near the
      // top only (±40°)
      const top = 1 - smooth(95, 100, A) * (1 - smooth(260, 265, A))
      const foot = smooth(100, 105, A) * (1 - smooth(255, 260, A))
      const near = this.phone ? 1 - smooth(34, 44, apart(A, 0)) : 1
      // the home names are gone before the index names come (no two sets of names crossing as the wheel slides)
      const home = mode === 'home' || mode === 'index' ? (1 - smooth(0, 0.4, ix)) * near : 0
      const n = this.homeNames[i]
      n.top.style.opacity = f(home * top) + ''
      n.foot.style.opacity = f(home * foot) + ''
      // a story (desktop): the names within 50° of 3 o'clock, radial
      const g = this.indexNames[i]
      const on = mode === 'index' ? smooth(0.55, 1, ix) * (1 - smooth(40, 50, apart(A, 90))) : 0
      g.style.opacity = f(on) + ''
      if (on > 0.001) g.setAttribute('transform', `rotate(${f(A - 90)})`)
      // a story (phones): the neighbours' names within 35° of the top, the active one's name above them; one coming up
      // to the top is gone before it would stand under that name (the wheel turning)
      const fn = mode === 'foot' && i !== this.active ? smooth(14, 24, apart(A, 0)) * (1 - smooth(32, 40, apart(A, 0))) : 0
      this.footNums[i].style.opacity = f(fn) + ''
    }
  }
  private lastRot = NaN

  destroy() {
    this.el.remove()
  }
}

/** Contrast of a colour on the night (#080a0b), as WCAG measures it. */
function onNight(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) / (0.0031 + 0.05)
}
