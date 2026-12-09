import { useSyncExternalStore } from 'react'

/**
 * Tiny external store for the currently dominant environment. Lets the chapter
 * rail re-render without re-rendering the story sections (whose text nodes
 * GSAP SplitText has taken over).
 */
let active = 0
const listeners = new Set<() => void>()

export function setActiveEnv(index: number) {
  if (index === active) return
  active = index
  listeners.forEach((l) => l())
}

export function useActiveEnv() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => active,
  )
}
