/**
 * Accessibility, measured live (Chapter III's design system; the artist,
 * 2026-12-11: "include accessibility / wcag / AA / AAA … show that the site
 * passes and add it to this section as proof"). Contrast by the WCAG 2.2
 * formula, and an audit of the page as it stands in the visitor's browser:
 * every check here is computed from the live document or the site's own
 * colours, never asserted. What cannot be measured in a browser is listed
 * apart, as built in and reviewed, never as passed.
 */
import { CHAPTERS } from './content/story'

export type RGB = [number, number, number]
export type Level = 'A' | 'AA' | 'AAA'

/** The design system's panel as it sits over the dark chapter (rgba(8,10,16,.8) over the world). */
export const PANEL: RGB = [10, 12, 18]

export function hex(h: string): RGB {
  const s = h.replace('#', '')
  const f = s.length === 3 ? s.split('').map((c) => c + c).join('') : s
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)]
}
export const toHex = (c: RGB) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()

/** A computed CSS colour as RGB and alpha (rgb(), rgba(), or colour(srgb …)). */
export function parse(css: string): { c: RGB; a: number } | null {
  let m = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/.exec(css)
  if (m) return { c: [+m[1], +m[2], +m[3]], a: m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4] }
  m = /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/.exec(css)
  if (m) return { c: [+m[1] * 255, +m[2] * 255, +m[3] * 255], a: m[4] === undefined ? 1 : +m[4] }
  return null
}
export const over = (top: RGB, a: number, under: RGB): RGB => [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)) as RGB

function lum([r, g, b]: RGB) {
  const ch = (v: number) => {
    const s = v / 255
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
}
/** The WCAG contrast ratio, 1 to 21. */
export function ratio(a: RGB, b: RGB) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
/** What a ratio earns for text (large text: 18pt, or 14pt bold). */
export function grade(r: number, large = false) {
  return { AA: r >= (large ? 3 : 4.5), AAA: r >= (large ? 4.5 : 7) }
}
export const fmt = (r: number) => `${(Math.floor(r * 100) / 100).toFixed(2)}:1`

/** The background behind an element: its own and its ancestors' fills, composited up to `stop`, over `base`. */
export function backgroundOf(el: Element, stop: Element | null, base: RGB = PANEL): RGB {
  const fills: { c: RGB; a: number }[] = []
  for (let e: Element | null = el; e && e !== stop; e = e.parentElement) {
    const p = parse(getComputedStyle(e).backgroundColor)
    if (p && p.a > 0) fills.push(p)
    if (p && p.a >= 1) break
  }
  let c = base
  for (let i = fills.length - 1; i >= 0; i--) c = over(fills[i].c, fills[i].a, c)
  return c
}
/** The text colour an element shows, with its opacity (and its ancestors') applied over its background. */
export function textOf(el: Element, bg: RGB, stop: Element | null): RGB {
  const s = getComputedStyle(el)
  const p = parse(s.color) ?? { c: [255, 255, 255] as RGB, a: 1 }
  let a = p.a
  for (let e: Element | null = el; e && e !== stop; e = e.parentElement) a *= +getComputedStyle(e).opacity
  return over(p.c, a, bg)
}
export function isLargeText(el: Element) {
  const s = getComputedStyle(el)
  const px = parseFloat(s.fontSize)
  return px >= 24 || (px >= 18.66 && +s.fontWeight >= 700)
}

/** The accessible name, as a screen reader would announce it (the common cases). */
export function nameOf(el: Element): string {
  const by = el.getAttribute('aria-labelledby')
  if (by) {
    const t = by
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ')
      .trim()
    if (t) return t
  }
  const label = el.getAttribute('aria-label')?.trim()
  if (label) return label
  if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
    const l = Array.from(el.labels ?? [])
      .map((x) => x.textContent ?? '')
      .join(' ')
      .trim()
    if (l) return l
  }
  if (el instanceof HTMLImageElement) return el.alt
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
  if (text) return text
  const img = el.querySelector('img[alt]') as HTMLImageElement | null
  if (img?.alt) return img.alt
  return el.getAttribute('title')?.trim() ?? ''
}

export type Check = {
  id: string
  sc: string
  title: string
  level: Level
  pass: boolean
  detail: string
  /** Up to five failures, described. */
  misses?: string[]
}

const shown = (el: Element) => {
  if (el.closest('[hidden], [aria-hidden="true"]')) return false
  const s = getComputedStyle(el)
  return s.display !== 'none' && s.visibility !== 'hidden' && el.getClientRects().length > 0
}
const live = (el: Element) => shown(el) && !el.closest('[inert]') && +getComputedStyle(el).opacity > 0.05
const describe = (el: Element) => {
  const n = nameOf(el).slice(0, 40)
  return `${el.tagName.toLowerCase()}${n ? ` “${n}”` : ''}`
}

/**
 * Audit the page as it is now. `focusRing` is the colour of the design
 * system's focus indicator, measured from its stylesheet.
 */
export function audit(focusRing: RGB): Check[] {
  const doc = document
  const checks: Check[] = []
  const add = (c: Check) => checks.push(c)

  // 1.1.1 Non-text content: every image has a text alternative (alt="" marks a decorative one).
  const imgs = Array.from(doc.querySelectorAll('img'))
  const noAlt = imgs.filter((i) => !i.hasAttribute('alt'))
  const roleImg = Array.from(doc.querySelectorAll('[role="img"]')).filter((e) => !nameOf(e))
  add({ id: 'alt', sc: '1.1.1', title: 'Non-text content', level: 'A', pass: !noAlt.length && !roleImg.length, detail: `${imgs.length - noAlt.length} of ${imgs.length} images have a text alternative`, misses: [...noAlt, ...roleImg].slice(0, 5).map(describe) })

  // 1.3.1 / 4.1.2 Every form field has a name.
  const fields = Array.from(doc.querySelectorAll('input:not([type=hidden]), select, textarea'))
  const unnamed = fields.filter((f) => !nameOf(f))
  add({ id: 'labels', sc: '1.3.1', title: 'Info and relationships: labelled fields', level: 'A', pass: !unnamed.length, detail: `${fields.length - unnamed.length} of ${fields.length} form fields are labelled`, misses: unnamed.slice(0, 5).map(describe) })

  // 1.4.3 / 1.4.6 Contrast: each chapter's text on its own ground; the system's text on its panel.
  const pairs: { what: string; r: number; large: boolean }[] = CHAPTERS.map((c) => ({ what: `${c.nav}: text on ground`, r: ratio(hex(c.palette.ink), hex(c.palette.bg)), large: false }))
  const sys = doc.querySelector('.dz-sys')
  if (sys) {
    const texts = Array.from(sys.querySelectorAll('button, label, code, p, span, a, h4, dd, dt, li'))
      .filter((e) => live(e) && Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim()) && !(e as HTMLButtonElement).disabled && !e.closest(':disabled, .is-inactive, [data-exempt]'))
      .slice(0, 160)
    for (const t of texts) {
      const bg = backgroundOf(t, sys)
      pairs.push({ what: `System: ${describe(t)}`, r: ratio(textOf(t, bg, sys), bg), large: isLargeText(t) })
    }
  }
  const aa = pairs.filter((p) => !grade(p.r, p.large).AA)
  const aaa = pairs.filter((p) => !grade(p.r, p.large).AAA)
  const low = Math.min(...pairs.map((p) => p.r))
  add({ id: 'contrast', sc: '1.4.3', title: 'Contrast (minimum)', level: 'AA', pass: !aa.length, detail: `${pairs.length - aa.length} of ${pairs.length} text pairs at 4.5:1 or more (large text 3:1)`, misses: aa.slice(0, 5).map((p) => `${p.what}: ${fmt(p.r)}`) })
  add({ id: 'contrast-aaa', sc: '1.4.6', title: 'Contrast (enhanced)', level: 'AAA', pass: !aaa.length, detail: `${pairs.length - aaa.length} of ${pairs.length} text pairs at 7:1 or more (large text 4.5:1); lowest ${fmt(low)}`, misses: aaa.slice(0, 5).map((p) => `${p.what}: ${fmt(p.r)}`) })

  // 1.4.11 Non-text contrast: the focus indicator and each chapter's accent against its ground.
  const ui = [{ what: 'Focus indicator on the panel', r: ratio(focusRing, PANEL) }, ...CHAPTERS.map((c) => ({ what: `${c.nav}: accent on ground`, r: ratio(hex(c.palette.accent), hex(c.palette.bg)) }))]
  const uiMiss = ui.filter((u) => u.r < 3)
  add({ id: 'nontext', sc: '1.4.11', title: 'Non-text contrast', level: 'AA', pass: !uiMiss.length, detail: `${ui.length - uiMiss.length} of ${ui.length} indicators at 3:1 or more`, misses: uiMiss.slice(0, 5).map((u) => `${u.what}: ${fmt(u.r)}`) })

  // 1.4.10 Reflow: nothing scrolls sideways at this width.
  const wide = doc.documentElement.scrollWidth - innerWidth
  add({ id: 'reflow', sc: '1.4.10', title: 'Reflow', level: 'AA', pass: wide <= 1, detail: `No sideways scrolling at ${innerWidth} CSS px wide${wide > 1 ? ` (overflows by ${wide}px)` : ''}` })

  // 2.1.1 Keyboard: custom controls are reachable by Tab.
  const custom = Array.from(doc.querySelectorAll('[role="button"], [role="tab"], [role="switch"], [role="link"], [role="checkbox"], [role="slider"]')).filter((e) => !/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(e.tagName))
  const unreachable = custom.filter((e) => !e.hasAttribute('tabindex'))
  add({ id: 'keyboard', sc: '2.1.1', title: 'Keyboard', level: 'A', pass: !unreachable.length, detail: `Every control is a native button, link or field${custom.length ? `, or has a tab stop (${custom.length - unreachable.length} of ${custom.length})` : ''}`, misses: unreachable.slice(0, 5).map(describe) })

  // 2.4.2 Page titled; 3.1.1 Language of page.
  add({ id: 'title', sc: '2.4.2', title: 'Page titled', level: 'A', pass: !!doc.title.trim(), detail: `“${doc.title}”` })
  add({ id: 'lang', sc: '3.1.1', title: 'Language of page', level: 'A', pass: !!doc.documentElement.lang, detail: `lang="${doc.documentElement.lang}"` })

  // 2.4.4 Link purpose; 4.1.2 Name, role, value: every link and button has a name; tabs and switches report their state.
  const links = Array.from(doc.querySelectorAll('a[href]'))
  const blind = links.filter((a) => !nameOf(a))
  add({ id: 'links', sc: '2.4.4', title: 'Link purpose', level: 'A', pass: !blind.length, detail: `${links.length - blind.length} of ${links.length} links have a name`, misses: blind.slice(0, 5).map(describe) })
  const newTab = links.filter((a) => a.getAttribute('target') === '_blank')
  const silent = newTab.filter((a) => !/new tab/i.test(nameOf(a)))
  add({ id: 'newtab', sc: '3.2.5', title: 'Change on request: new tabs announced', level: 'AAA', pass: !silent.length, detail: `${newTab.length - silent.length} of ${newTab.length} links that open a new tab say so`, misses: silent.slice(0, 5).map(describe) })
  const controls = Array.from(doc.querySelectorAll('button, [role="tab"], [role="switch"], input[type="checkbox"], input[type="range"]'))
  const nameless = controls.filter((b) => !nameOf(b))
  const stateless = Array.from(doc.querySelectorAll('[role="tab"]')).filter((t) => !t.hasAttribute('aria-selected'))
  add({ id: 'nrv', sc: '4.1.2', title: 'Name, role, value', level: 'A', pass: !nameless.length && !stateless.length, detail: `${controls.length - nameless.length} of ${controls.length} controls have a name; every tab reports whether it is selected`, misses: [...nameless, ...stateless].slice(0, 5).map(describe) })

  // 2.5.8 / 2.5.5 Target size: the controls on screen now (links inside sentences are exempt).
  const targets = Array.from(doc.querySelectorAll('button, a[href], input, select, [role="tab"], [role="switch"], label.dz-switch'))
    .filter((e) => live(e) && !(e as HTMLButtonElement).disabled && !e.closest('.dz-switch input') && !(e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.parentElement?.tagName === 'P'))
    .filter((e) => !(e instanceof HTMLInputElement && (e.type === 'checkbox' || e.type === 'radio') && e.closest('label')))
    .map((e) => ({ e, r: e.getBoundingClientRect() }))
    .filter(({ r }) => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth)
  const small = targets.filter(({ r }) => Math.min(r.width, r.height) < 24 - 0.5)
  const big = targets.filter(({ r }) => Math.min(r.width, r.height) >= 44 - 0.5)
  add({ id: 'target', sc: '2.5.8', title: 'Target size (minimum)', level: 'AA', pass: !small.length, detail: `${targets.length - small.length} of ${targets.length} controls on screen are at least 24 × 24 px`, misses: small.slice(0, 5).map(({ e, r }) => `${describe(e)}: ${Math.round(r.width)} × ${Math.round(r.height)}`) })
  add({ id: 'target-aaa', sc: '2.5.5', title: 'Target size (enhanced)', level: 'AAA', pass: big.length === targets.length, detail: `${big.length} of ${targets.length} controls on screen are at least 44 × 44 px`, misses: targets.filter((t) => !big.includes(t)).slice(0, 5).map(({ e, r }) => `${describe(e)}: ${Math.round(r.width)} × ${Math.round(r.height)}`) })

  return checks
}

/** Built in, by design, and reviewed by hand: what a browser cannot measure. Never counted as passed checks. */
export const REVIEWED = [
  { sc: '2.3.3', level: 'AAA', text: 'Animation from interactions: the site follows the system’s reduced-motion setting, and Motion off in the Menu stills it' },
  { sc: '2.3.1', level: 'A', text: 'Three flashes: the opening’s windows light one after another on the song’s beat, with a single white flash at the end' },
  { sc: '2.2.2', level: 'A', text: 'Pause, stop, hide: Pause the story and Motion off in the Menu; the opening can be skipped' },
  { sc: '2.1.1', level: 'A', text: 'Keyboard: arrows and Page keys move through the story; the gallery glides with the arrow keys' },
  { sc: '1.1.1', level: 'A', text: 'Every chapter is also an accessible document, and an editorial edition works without WebGL' },
] as const
