/**
 * How a treated work arrives in the editorial edition: blooming as one of his clips does (bloom.ts, three.js, loaded
 * only when the first work arrives) where the browser can draw it; otherwise a plain fade. With reduced motion it is
 * simply there.
 */
import { gsap } from 'gsap'

type BloomModule = typeof import('./bloom')
let mod: Promise<BloomModule | null> | null = null
/** Loads the bloom (and three.js) once; null where it cannot load. */
export const loadBloom = () => (mod ??= import('./bloom').catch(() => null))

/** Resolves with null after `ms`: what waits on the network never waits longer than this (a slow or busy connection,
 * or a server that gives each host a few connections and the songs hold them, must never leave a move half made). */
export const wait = (ms: number) => new Promise<null>((done) => window.setTimeout(() => done(null), ms))

/** The visitor's browser is asked to save data. */
export const saving = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData

// Pictures asked for ahead of their moment (ahead): each address once a visit; the latest few held, so the picture
// stays in the page's memory for the <img> that shows it and the bloom's copy of it.
const asked = new Map<string, { done: Promise<void>; now: boolean }>()
const held: HTMLImageElement[] = []
function ask(src: string, now: boolean): Promise<void> {
  const had = asked.get(src)
  if (had && (had.now || !now)) return had.done
  const img = new Image()
  img.decoding = 'async'
  // a story chosen before all else; one the wheel rests on after what the page is showing (asked for again at once
  // when it is chosen: the browser joins the two)
  img.setAttribute('fetchpriority', now ? 'high' : 'low')
  const done = new Promise<void>((settle) => {
    img.onload = img.onerror = () => settle()
  })
  img.src = src
  asked.set(src, { done: had ? Promise.all([had.done, done]).then(() => undefined) : done, now })
  held.push(img)
  if (held.length > 8) held.shift()
  return asked.get(src)!.done
}

/** Asks for a treated work and its arrival map ahead of their moment, never decoding them: at once for a story the
 * visitor has chosen (`now`), quietly for one the wheel rests on or the page carries on into (not when saving data).
 * Resolves when both have come (or failed). */
export function ahead(t: { src: string; arr: string } | null, now = false): Promise<void> {
  if (!t || (!now && saving())) return Promise.resolve()
  return Promise.all([ask(t.src, now), ask(t.arr, now)]).then(() => undefined)
}

export async function arrive(layer: HTMLElement, img: HTMLImageElement, arr: string, motion: boolean, duration = 2.2): Promise<void> {
  if (!motion) {
    img.style.opacity = ''
    return
  }
  img.style.opacity = '0'
  // the bloom once it has loaded; until then (2.5 s at most) the plain fade, and the bloom goes on loading for the next
  const m = await Promise.race([loadBloom(), wait(2500)])
  if (!layer.isConnected) return
  if (m && m.canBloom()) return m.bloom(layer, img, arr, duration)
  await Promise.race([img.decode().catch(() => undefined), wait(2500)])
  await gsap.to(img, { opacity: 1, duration: 0.9, ease: 'power1.inOut', clearProps: 'opacity' })
}

/** A treated work in a new layer of `host` (the old ones fade and go), arriving as above. */
export function layerIn(host: HTMLElement, src: string, arr: string, motion: boolean, alt = '', duration?: number) {
  for (const old of [...host.children] as HTMLElement[]) {
    if (old.classList.contains('is-leaving')) continue
    old.classList.add('is-leaving')
    window.setTimeout(() => old.remove(), 700)
  }
  const layer = document.createElement('div')
  const img = new Image()
  img.alt = alt
  img.decoding = 'async'
  img.src = src
  // its arrival map with it, not when the bloom asks for it
  if (motion) void ask(arr, true)
  layer.append(img)
  host.append(layer)
  void arrive(layer, img, arr, motion, duration)
  return layer
}
