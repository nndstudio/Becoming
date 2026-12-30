/**
 * The gallery's glide (the artist's direction, 2026-12-10: "allow the user to
 * use the mouse to flow through the artwork, glide at ease, without numbers").
 *
 * In Still becoming's second movement the works stand side by side, each
 * filling the screen, and the visitor glides along them: wheel and trackpad,
 * a drag with the mouse, a swipe, the arrow keys. A continuous position (in
 * works) with inertia; when the hand lets go it settles softly on the nearest
 * work. Going back past the first work returns to the closing words.
 *
 * Plain TypeScript (no three.js): read by the scene (gl/scenes/Gallery.tsx)
 * every frame and by the page for the caption.
 */
import { CHAPTER_INDEX, GALLERY } from '../content/story'
import { director, setBeat } from './director'

const N = GALLERY.ids.length
const listeners = new Set<() => void>()

export const glide = {
  /** Where the visitor is heading (works, float). */
  target: 0,
  /** Where the strip is drawn (eased towards target). */
  x: 0,
  /** The work nearest the centre. */
  index: 0,
  dragging: false,
  lastInput: 0,
  /** Set once the visitor has glided (the hint then leaves). */
  used: false,
  /** The direction of the last move (+1 onwards, -1 back). */
  dir: 1,
  /** It glides on by itself (onward), slowly, until the visitor's hand takes it. */
  auto: false,
}

export const glideOwns = () => director.to === CHAPTER_INDEX.becoming && director.beat === 1 && !director.busy

function touched() {
  glide.auto = false
  glide.lastInput = performance.now()
  if (!glide.used) {
    glide.used = true
    emit()
  }
}

/** Move by `d` works (wheel, keys). */
export function nudge(d: number) {
  touched()
  if (d) glide.dir = Math.sign(d)
  glide.target = Math.max(-0.6, Math.min(N - 1 + 0.35, glide.target + d))
  // Back past the first work: the closing words.
  if (glide.target < -0.45) {
    glide.target = 0
    setBeat(0)
  }
}

/** On to the next work by itself, the visitor's hands off it (director/journey.ts). False at the last. */
export function onward() {
  if (glide.index >= N - 1) return false
  glide.auto = true
  glide.dir = 1
  glide.target = glide.index + 1
  return true
}

/** Jump straight to a work (the viewer, deep links). */
export function glideTo(k: number, instant = false) {
  glide.target = Math.max(0, Math.min(N - 1, k))
  if (instant) glide.x = glide.target
  glide.lastInput = 0
}

/** Advance the glide by one frame (called by the scene). */
export function stepGlide(dt: number, reduced: boolean) {
  const idle = !glide.dragging && performance.now() - glide.lastInput > 220
  // Let go: settle on the next work in the direction of travel (a small,
  // deliberate move is enough), like a rail finding its stop.
  if (idle) {
    const t = glide.target
    const raw = glide.dir > 0 ? Math.ceil(t - 0.12) : Math.floor(t + 0.12)
    const stop = Math.max(0, Math.min(N - 1, raw))
    glide.target += (stop - glide.target) * (1 - Math.exp(-dt * 5.5))
  }
  glide.x = reduced ? glide.target : glide.x + (glide.target - glide.x) * (1 - Math.exp(-dt * (glide.auto ? 2.6 : 7)))
  const i = Math.max(0, Math.min(N - 1, Math.round(glide.x)))
  if (i !== glide.index) {
    glide.index = i
    emit()
  }
}

function emit() {
  listeners.forEach((f) => f())
}
export function subscribeGlide(f: () => void) {
  listeners.add(f)
  return () => void listeners.delete(f)
}

/**
 * Drag to glide, with the mouse or a finger, anywhere on the stage (not on
 * controls). A flick carries on with its own speed.
 */
export function bindGlide(root: HTMLElement) {
  let id = -1
  let last = 0
  let lastT = 0
  let vel = 0 // works per second
  const down = (e: PointerEvent) => {
    if (!glideOwns() || e.button > 0) return
    if (e.target instanceof HTMLElement && e.target.closest('button, a, input, dialog, [data-own-keys]')) return
    id = e.pointerId
    glide.dragging = true
    last = axis(e)
    lastT = performance.now()
    vel = 0
    touched()
  }
  const axis = (e: PointerEvent) => (e.pointerType === 'touch' ? e.clientX + e.clientY * 0.6 : e.clientX)
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return
    const a = axis(e)
    const now = performance.now()
    const d = -(a - last) / Math.max(320, window.innerWidth * 0.85)
    const dt = Math.max(1, now - lastT) / 1000
    vel = vel * 0.7 + (d / dt) * 0.3
    last = a
    lastT = now
    nudge(d)
  }
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return
    id = -1
    glide.dragging = false
    nudge(Math.max(-1.6, Math.min(1.6, vel * 0.32)))
  }
  root.addEventListener('pointerdown', down)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)
  return () => {
    root.removeEventListener('pointerdown', down)
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
  }
}

if (import.meta.env.DEV) (window as unknown as { __glide: unknown }).__glide = glide
