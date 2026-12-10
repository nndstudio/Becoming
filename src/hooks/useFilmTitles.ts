/**
 * The opening's clock: once the visitor has passed the gate, starts the film
 * clock, its music and the auto-advance into the Awakening; the cut list in
 * Intro.tsx reads the clock. Follows the playback control: pausing holds the
 * cuts, the music and the auto-advance alike.
 */
import { useLayoutEffect, type RefObject } from 'react'
import { director, on, setAutoAdvance, subscribe } from '../director/director'
import { film } from '../film/film'
import { audio } from '../audio/engine'

export function useFilmTitles(root: RefObject<HTMLElement | null>, active: boolean, started: boolean) {
  useLayoutEffect(() => {
    const el = root.current
    if (!el || !active || !started) return
    let alive = true

    const run = async () => {
      const seconds = await film.duration()
      if (!alive) return
      setAutoAdvance(0, seconds)
      film.play()
      film.startSequence(seconds)
      film.hold(director.paused)
      audio.restartScene()
    }

    if (director.to === 0) void run()
    const offChange = on('change', (to) => {
      if (to === 0) void run()
      else {
        window.setTimeout(() => director.to !== 0 && film.pause(), 3000)
      }
    })
    const offPause = subscribe(() => {
      film.hold(director.paused)
    })
    return () => {
      alive = false
      offChange()
      offPause()
    }
  }, [root, active, started])
}
