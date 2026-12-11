/**
 * Gestures → director requests. One deliberate gesture moves the film one
 * chapter; inertia from trackpads and momentum wheels is absorbed so a single
 * flick never skips several chapters.
 */
import { CHAPTERS } from '../content/story'
import { beatsOf, director, go, next, on, prev } from './director'
import { glideOwns, nudge } from './glide'

const WHEEL_THRESHOLD = 60 // accumulated pixels before a wheel gesture counts
const QUIET_AFTER_MOVE = 650 // ms of ignored wheel input after a transition ends
const MOMENTUM_GAP = 320 // ms: wheel events closer than this still belong to the last gesture
const SWIPE = 48
/**
 * Seconds a chapter's words are held after they arrive, against the wheel
 * and swipes only (keys and buttons are deliberate and always move). The
 * artist, 2026-12-11, of I believe: "the words … disappear way to fast.
 * they need to linger longer": a flick of a trackpad no longer carries the
 * visitor past them before they have finished rising.
 */
const LINGER: Partial<Record<string, number>> = { believe: 4.5 }

/** While true (the navigator is open), gestures and keys do not move the film. */
export const inputHold = { on: false }

function isInteractive(el: EventTarget | null) {
  return el instanceof HTMLElement && !!el.closest('input, textarea, select, iframe, [contenteditable], [data-own-keys]')
}

export function bindInput(root: HTMLElement, opts: { onUserGesture?: () => void } = {}) {
  let acc = 0
  let lastWheel = 0
  let quietUntil = 0
  const gesture = () => opts.onUserGesture?.()

  const settled = () => {
    const hold = (LINGER[CHAPTERS[director.to]?.id] ?? 0) * (director.reduced ? 0.5 : 1) * 1000
    quietUntil = performance.now() + Math.max(QUIET_AFTER_MOVE, hold)
    acc = 0
    const id = hashOf(director.to, director.beat)
    if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id)
  }
  // A deep link lands without an arrival: its words linger too.
  quietUntil = performance.now() + (LINGER[CHAPTERS[director.to]?.id] ?? 0) * 1000
  const offArrive = on('arrive', settled)
  const offBeat = on('beat', settled)

  const onWheel = (e: WheelEvent) => {
    if (inputHold.on || isInteractive(e.target)) return
    e.preventDefault()
    const now = performance.now()
    // The gallery glides with the wheel, continuously (director/glide.ts).
    if (glideOwns() && now >= quietUntil) {
      const px = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 16 : 1)
      nudge(Math.max(-0.5, Math.min(0.5, px / 900)))
      gesture()
      return
    }
    if (director.busy || now < quietUntil) {
      // Momentum still decaying from the last gesture: keep absorbing it.
      quietUntil = Math.max(quietUntil, now + MOMENTUM_GAP)
      acc = 0
      return
    }
    if (now - lastWheel > 260) acc = 0
    lastWheel = now
    acc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX
    if (Math.abs(acc) >= WHEEL_THRESHOLD) {
      gesture()
      if (acc > 0) next()
      else prev()
      acc = 0
    }
  }

  let touchY = 0
  let touchX = 0
  let touching = false
  const onTouchStart = (e: TouchEvent) => {
    if (e.touches.length !== 1) return
    touching = true
    touchY = e.touches[0].clientY
    touchX = e.touches[0].clientX
  }
  const onTouchEnd = (e: TouchEvent) => {
    if (!touching) return
    touching = false
    if (inputHold.on) return
    // A panel that scrolls on its own (the design system) keeps its swipes.
    const own = (e.target as Element | null)?.closest?.('[data-own-scroll]')
    if (own && own.scrollHeight > own.clientHeight + 2) return
    if (glideOwns()) return // the gallery's own drag (glide.ts)
    if (performance.now() < quietUntil) return // the words are still lingering
    const t = e.changedTouches[0]
    const dy = touchY - t.clientY
    const dx = touchX - t.clientX
    // Vertical swipes navigate; horizontal drags belong to the chapter.
    if (Math.abs(dy) < SWIPE || Math.abs(dy) < Math.abs(dx) * 1.2) return
    gesture()
    if (dy > 0) next()
    else prev()
  }

  const onKey = (e: KeyboardEvent) => {
    if (inputHold.on || e.altKey || e.ctrlKey || e.metaKey || isInteractive(e.target)) return
    const onButton = e.target instanceof HTMLElement && !!e.target.closest('button, a')
    if (glideOwns() && ['ArrowDown', 'ArrowRight', 'PageDown', 'ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) {
      nudge(['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) ? 1 : -1)
      gesture()
      e.preventDefault()
      return
    }
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
      case 'PageDown':
        next()
        break
      case ' ':
        if (onButton) return
        if (e.shiftKey) prev()
        else next()
        break
      case 'ArrowUp':
      case 'ArrowLeft':
      case 'PageUp':
        prev()
        break
      case 'Home':
        go(0)
        break
      case 'End':
        go(CHAPTERS.length - 1)
        break
      default:
        if (/^[1-9]$/.test(e.key) && +e.key <= CHAPTERS.length) go(+e.key - 1)
        else return
    }
    gesture()
    e.preventDefault()
  }

  const onHash = () => {
    const target = initialChapter()
    if (target && (target.index !== director.to || target.beat !== director.beat)) go(target.index, { beat: target.beat })
  }

  root.addEventListener('wheel', onWheel, { passive: false })
  root.addEventListener('touchstart', onTouchStart, { passive: true })
  root.addEventListener('touchend', onTouchEnd, { passive: true })
  window.addEventListener('keydown', onKey)
  window.addEventListener('hashchange', onHash)
  return () => {
    offArrive()
    offBeat()
    root.removeEventListener('wheel', onWheel)
    root.removeEventListener('touchstart', onTouchStart)
    root.removeEventListener('touchend', onTouchEnd)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('hashchange', onHash)
  }
}

/** URL fragment for a chapter and movement: #listen, #beginning-3. */
export function hashOf(index: number, beat: number) {
  const id = CHAPTERS[index].id
  return beatsOf(index) > 1 ? `${id}-${beat + 1}` : id
}

/** Chapter (and movement) requested by the URL, if any. */
export function initialChapter() {
  // #gallery: straight to the first bay of the collection.
  if (location.hash === '#gallery') return { index: CHAPTERS.findIndex((c) => c.id === 'becoming'), beat: 1 }
  const m = /^([a-z]+)(?:-(\d+))?$/.exec(location.hash.slice(1))
  if (!m) return null
  const index = CHAPTERS.findIndex((c) => c.id === m[1])
  if (index < 0) return null
  return { index, beat: m[2] ? Math.max(0, Math.min(beatsOf(index) - 1, +m[2] - 1)) : 0 }
}
