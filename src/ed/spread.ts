/**
 * The way between stories (the approved boards' B2 and D2, 2026-12-19: "The next story's colour or night spreads across
 * the paper along your wash"): the next story's colour, or its night with the tooth of his dark paper, spreads over the
 * whole screen from a point (the story's name in the Menu, Next at a story's end) as one of his clips blooms (bloom.ts,
 * through arrive.ts), then the story opens under it and comes out of it.
 *
 * The map is made once by docs/qa/ed-treat.py (cover): his clip 2 blooming from its drop at the centre of twice the
 * screen each way, broken along his wash 2. Here the screen's part of it is cut round the point and levelled, so the
 * spread starts at the point and covers the whole screen at its end, wherever the point is.
 */
import { gsap } from 'gsap'
import { COVER_ARR, GROUND_NIGHT, groundPaper, rise, type RiseKey } from './art'
import { arrive } from './arrive'

export type Pt = { x: number; y: number }

const maps: Partial<Record<'d' | 'p', HTMLImageElement>> = {}
/** The maps and the night's ground, loaded ahead (once). */
export function preloadSpread() {
  for (const L of ['d', 'p'] as const) {
    if (maps[L]) continue
    const im = new Image()
    im.decoding = 'async'
    im.src = COVER_ARR[L]
    maps[L] = im
  }
  new Image().src = GROUND_NIGHT
  new Image().src = groundPaper()
}

/** The spread's map for a w x h screen starting at `at`: the screen's part of the map, round the point, levelled. */
function mapFrom(L: 'd' | 'p', at: Pt, w: number, h: number): string | null {
  const m = maps[L]
  if (!m?.complete || !m.naturalWidth) return null
  const mw = m.naturalWidth
  const mh = m.naturalHeight
  const kx = mw / (2 * w)
  const ky = mh / (2 * h)
  const cw = Math.max(8, Math.round(w * kx))
  const ch = Math.max(8, Math.round(h * ky))
  const c = document.createElement('canvas')
  c.width = cw
  c.height = ch
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) return null
  const px = Math.min(Math.max(at.x, 0), w)
  const py = Math.min(Math.max(at.y, 0), h)
  g.drawImage(m, px * kx - mw / 2, py * ky - mh / 2)
  const d = g.getImageData(0, 0, cw, ch)
  const v = d.data
  let lo = 255
  let hi = 0
  for (let i = 0; i < v.length; i += 4) {
    if (v[i] < lo) lo = v[i]
    if (v[i] > hi) hi = v[i]
  }
  const k = (0.985 * 255) / Math.max(1, hi - lo)
  for (let i = 0; i < v.length; i += 4) {
    const t = (v[i] - lo) * k
    v[i] = v[i + 1] = v[i + 2] = t
    v[i + 3] = 255
  }
  g.putImageData(d, 0, 0)
  return c.toDataURL('image/png')
}

/** One colour as a picture (the bloom draws pictures). */
function swatch(colour: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 4
  const g = c.getContext('2d')
  if (!g) return ''
  g.fillStyle = colour
  g.fillRect(0, 0, 4, 4)
  return c.toDataURL('image/png')
}

/** What spreads for rise `key`: its colour (the rise's own foot, so the page and the spread meet without a seam), and
 * whether it is the night (his dark paper). */
export const spreadOf = (key: RiseKey) => ({ colour: rise(key, 'd').foot, night: key === 'night' })

/**
 * Spreads the colour (or the night) over `host`, a fixed layer over the screen, from `at`; resolves once it covers the
 * screen. With `at` null it stands at once (the page has already carried on into it, or the Menu's spread covered the
 * screen); with `fade`, it comes in quickly (Back and Forward). Reduced motion: at once.
 */
export function spreadIn(host: HTMLElement, key: RiseKey, at: Pt | null, motion: boolean, phone: boolean, fade = false, duration = 1.5): Promise<void> {
  const { colour, night } = spreadOf(key)
  gsap.killTweensOf(host)
  host.replaceChildren()
  host.style.background = ''
  // his paper blooms over a dark story as the sheet itself; once the page has carried on into its flat tone (`at` null),
  // it stays that tone, and the sheet comes up as the story opens
  const sheet = key === 'dawn' && !!(at || fade)
  host.classList.toggle('is-night', night)
  host.classList.toggle('is-sheet', sheet)
  gsap.set(host, { autoAlpha: 1 })
  const layer = document.createElement('div')
  const img = new Image()
  img.alt = ''
  img.decoding = 'async'
  img.src = night ? GROUND_NIGHT : sheet ? groundPaper() : swatch(colour)
  layer.append(img)
  host.append(layer)
  const solid = () => {
    host.style.background = colour
  }
  if (!motion || (!at && !fade)) {
    solid()
    return Promise.resolve()
  }
  const fadeIn = (d: number) =>
    new Promise<void>((done) => {
      gsap.fromTo(host, { autoAlpha: 0 }, { autoAlpha: 1, duration: d, ease: 'power1.inOut', onComplete: () => (solid(), done()) })
    })
  // quickly, the next story's colour over the page
  if (!at) return fadeIn(0.4)
  const arr = mapFrom(phone ? 'p' : 'd', at, host.offsetWidth || innerWidth, host.offsetHeight || innerHeight)
  if (!arr) return fadeIn(0.6)
  return arrive(layer, img, arr, true, duration).then(solid)
}

/** The story opening out of it: the layer lifts and is cleared. */
export function spreadOut(host: HTMLElement, motion: boolean, done?: () => void) {
  const clear = () => {
    host.replaceChildren()
    host.style.background = ''
    host.classList.remove('is-night', 'is-sheet')
    done?.()
  }
  gsap.killTweensOf(host)
  if (!motion) {
    gsap.set(host, { autoAlpha: 0 })
    return clear()
  }
  gsap.to(host, { autoAlpha: 0, duration: 1.0, delay: 0.3, ease: 'power1.inOut', onComplete: clear })
}
