/**
 * The one piece of help text (the artist, 2026-12-10: "add some help text …
 * so the user knows to scroll through the stories … without ruining the
 * experience"). A single quiet line above the progress string, "Scroll to
 * continue" ("Swipe up" on touch screens), with a slow tick travelling down.
 * It waits for a few seconds of stillness before it speaks, leaves at the
 * first gesture, and stops appearing once the visitor has moved through the
 * story on their own three times (remembered in this browser only).
 */
import { useEffect, useState } from 'react'

const KEY = 'becoming.moved'
const LEARNED = 3
const WAIT = 4500 // ms of stillness on a page before the hint appears

const moved = () => {
  try {
    return Number(localStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
}

export function ScrollHint({ active, where }: { active: boolean; where: string }) {
  const [learned, setLearned] = useState(() => moved() >= LEARNED)
  const [shown, setShown] = useState(false)
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

  // Every deliberate gesture through the story counts toward knowing the way.
  useEffect(() => {
    if (learned) return
    let last = 0
    const count = (e: Event) => {
      if (e instanceof KeyboardEvent && !['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return
      setShown(false)
      const now = performance.now()
      if (now - last < 900) return // one gesture, however many events
      last = now
      const n = moved() + 1
      try {
        localStorage.setItem(KEY, String(n))
      } catch {
        /* private mode: the hint simply keeps offering itself */
      }
      if (n >= LEARNED) setLearned(true)
    }
    const kinds = ['wheel', 'touchmove', 'keydown'] as const
    kinds.forEach((k) => window.addEventListener(k, count, { passive: true }))
    return () => kinds.forEach((k) => window.removeEventListener(k, count))
  }, [learned])

  // Speak only after a moment of stillness on each new page.
  useEffect(() => {
    setShown(false)
    if (!active || learned) return
    const id = window.setTimeout(() => setShown(true), WAIT)
    return () => window.clearTimeout(id)
  }, [active, learned, where])

  if (learned) return null
  return (
    <p className={`scroll-hint${shown && active ? ' is-shown' : ''}`} aria-hidden={!(shown && active)}>
      <span className="scroll-hint-line" aria-hidden="true" />
      {touch ? 'Swipe up to continue' : 'Scroll to continue'}
    </p>
  )
}
