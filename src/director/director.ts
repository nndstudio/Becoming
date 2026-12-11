/**
 * The cinematic director.
 *
 * Owns where the film is: which chapter is on screen, which one we are
 * leaving, and how far the transition between them has progressed. It has no
 * rendering dependency — WebGL scenes read it every frame, the DOM subscribes
 * to its events, the audio engine follows its cues.
 *
 *   from ──(t: 0 → 1)──▶ to        t = 1  ⇒ settled in `to`
 *
 * Transitions are timed, not scrubbed: one gesture asks for the next chapter
 * and the director performs the whole move. Requests that arrive mid-move are
 * queued (only the last one is kept), so the film never stutters or reverses.
 */
import { gsap } from 'gsap'
import { CHAPTERS, type ChapterId } from '../content/story'

export type DirectorEvent = 'change' | 'arrive' | 'beat'
type Listener = (index: number) => void

const LAST = CHAPTERS.length - 1

export const TRANSITION = {
  /** Full cinematic move between two chapters (seconds). */
  duration: 2.6,
  /** Reduced motion: a short dissolve, no camera travel. */
  reduced: 0.55,
}

export const director = {
  /** Chapter on screen, or being travelled to. */
  index: 0,
  from: 0,
  to: 0,
  /** Transition progress 0..1, linear in time; consumers apply their own easing. */
  t: 1,
  /** Movement within the current chapter, and the one the outgoing chapter was in. */
  beat: 0,
  fromBeat: 0,
  busy: false,
  /** Where the transition starts, in viewport UV (0..1, y up). */
  origin: { x: 0.5, y: 0.5 },
  /** Seconds (performance clock) at which the current chapter settled. */
  arrivedAt: 0,
  reduced: false,
  /** The playback control: holds the opening and the paced reading (never navigation). */
  paused: false,
  /** Increments on every state change — a cheap snapshot for React. */
  version: 0,
}

const listeners: Record<DirectorEvent, Set<Listener>> = { change: new Set(), arrive: new Set(), beat: new Set() }
const watchers = new Set<() => void>()

export function on(event: DirectorEvent, fn: Listener) {
  listeners[event].add(fn)
  return () => void listeners[event].delete(fn)
}

/** For useSyncExternalStore. */
export function subscribe(fn: () => void) {
  watchers.add(fn)
  return () => void watchers.delete(fn)
}
export const getVersion = () => director.version

function emit(event: DirectorEvent, index: number) {
  director.version++
  listeners[event].forEach((fn) => fn(index))
  watchers.forEach((fn) => fn())
}

let tween: gsap.core.Tween | null = null
let queued: { index: number; origin?: { x: number; y: number }; beat?: number | 'last' } | null = null
let auto: gsap.core.Tween | null = null
const autoDurations = new Map<number, number>()

export interface GoOptions {
  /** Transition origin in viewport UV (y up). Defaults to the frame centre. */
  origin?: { x: number; y: number }
  /** Jump without a transition (deep links, first load). */
  instant?: boolean
  /** Movement to open the chapter on ('last' when travelling backwards). */
  beat?: number | 'last'
}

export const beatsOf = (index: number) => CHAPTERS[index]?.beats ?? 1

export function go(target: number, opts: GoOptions = {}) {
  const index = Math.max(0, Math.min(LAST, target))
  if (director.busy) {
    queued = index === director.to ? null : { index, origin: opts.origin, beat: opts.beat }
    return
  }
  const beat = opts.beat === 'last' ? beatsOf(index) - 1 : Math.max(0, Math.min(beatsOf(index) - 1, opts.beat ?? 0))
  if (index === director.to && director.t >= 1) {
    setBeat(beat)
    return
  }
  director.fromBeat = director.beat
  director.beat = beat

  auto?.kill()
  auto = null
  director.from = director.to
  director.to = index
  director.index = index
  director.origin = opts.origin ?? { x: 0.5, y: 0.5 }

  if (opts.instant) {
    director.from = index
    director.t = 1
    director.busy = false
    emit('change', index)
    settle()
    return
  }

  director.t = 0
  director.busy = true
  emit('change', index)
  tween?.kill()
  tween = gsap.to(director, {
    t: 1,
    duration: director.reduced ? TRANSITION.reduced : TRANSITION.duration,
    ease: 'none',
    onComplete: settle,
  })
}

function settle() {
  director.busy = false
  director.from = director.to
  director.arrivedAt = performance.now() / 1000
  emit('arrive', director.to)
  if (queued) {
    const q = queued
    queued = null
    if (q.index !== director.to) {
      go(q.index, { origin: q.origin, beat: q.beat })
      return
    }
  }
  const seconds = autoDurations.get(director.to)
  if (seconds && seconds > 0) {
    auto = gsap.delayedCall(seconds, advance)
    if (director.paused) auto.pause()
  }
}

/** Hold or resume what plays by itself: the opening, auto-advance, paced reading. */
export function setPaused(paused: boolean) {
  if (director.paused === paused) return
  director.paused = paused
  if (paused) auto?.pause()
  else auto?.resume()
  director.version++
  watchers.forEach((fn) => fn())
}

/** Move to another movement of the current chapter: a camera move inside one scene. */
export function setBeat(beat: number) {
  const b = Math.max(0, Math.min(beatsOf(director.to) - 1, beat))
  if (b === director.beat || director.busy) return
  director.fromBeat = director.beat
  director.beat = b
  director.arrivedAt = performance.now() / 1000
  emit('beat', b)
}

/** One step forward: the next movement, or the next chapter. */
export function next(opts?: GoOptions) {
  if (!director.busy && director.beat < beatsOf(director.to) - 1) return setBeat(director.beat + 1)
  go(director.to + 1, opts)
}
/** One step back: the previous movement, or the previous chapter at its last movement. */
export function prev(opts?: GoOptions) {
  if (!director.busy && director.beat > 0) return setBeat(director.beat - 1)
  go(director.to - 1, { ...opts, beat: 'last' })
}
/**
 * What happens when a chapter's auto-advance falls due (the opening's end):
 * a handler that returns true has taken it (the navigator, Navigator.tsx);
 * otherwise the film moves on to the next chapter.
 */
let autoHandler: ((index: number) => boolean) | null = null
export function onAutoAdvance(fn: (index: number) => boolean) {
  autoHandler = fn
  return () => {
    if (autoHandler === fn) autoHandler = null
  }
}
function advance() {
  auto = null
  if (autoHandler?.(director.to)) return
  if (director.to === CHAPTERS.length - 1) return
  next()
}

export const goTo = (id: ChapterId, opts?: GoOptions) => go(CHAPTERS.findIndex((c) => c.id === id), opts)

/**
 * A chapter that advances on its own after `seconds` once settled (the
 * opening film). Pass 0 to remove. Re-arms immediately if we are there now.
 */
export function setAutoAdvance(index: number, seconds: number) {
  autoDurations.set(index, seconds)
  if (director.to === index && !director.busy) {
    auto?.kill()
    auto = seconds > 0 ? gsap.delayedCall(seconds, advance) : null
    if (director.paused) auto?.pause()
  }
}

/** Seconds since the current chapter settled (0 while travelling). */
export function dwell() {
  return director.busy ? 0 : performance.now() / 1000 - director.arrivedAt
}

/**
 * Where a scene stands in the film, for its own camera and layers.
 * enter: 0 → 1 while arriving (1 when settled), exit: 0 → 1 while leaving.
 */
export function phaseOf(index: number) {
  const { from, to, t } = director
  if (index === to) return { live: true, enter: from === to ? 1 : t, exit: 0, beat: director.beat }
  if (index === from && t < 1) return { live: true, enter: 1, exit: t, beat: director.fromBeat }
  return { live: false, enter: 1, exit: 0, beat: 0 }
}

/**
 * DEV / QA only: hold the director at a point inside a transition, without
 * touching GSAP's global timeline. `release()` finishes the move normally.
 */
function pose(from: number, to: number, t: number, origin = { x: 0.5, y: 0.5 }) {
  tween?.kill()
  auto?.kill()
  queued = null
  director.from = from
  director.to = director.index = to
  director.origin = origin
  director.t = t
  director.busy = t < 1
  emit('change', to)
}
function release() {
  if (!director.busy) return
  tween?.kill()
  tween = gsap.to(director, { t: 1, duration: (1 - director.t) * TRANSITION.duration, ease: 'none', onComplete: settle })
}

if (import.meta.env.DEV) {
  ;(window as unknown as { __director: unknown }).__director = { director, go, next, prev, setBeat, setPaused, pose, release, gsap }
}
