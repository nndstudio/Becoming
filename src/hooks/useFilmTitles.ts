/**
 * The opening's typography: one card per movement that has one (content/
 * manifest.ts OPENING), timed on the film clock. HTML, so it is read by
 * assistive technology and stays sharp at any size. Follows the playback
 * control: pausing holds the cards, the pictures and the auto-advance alike.
 */
import { useLayoutEffect, type RefObject } from 'react'
import { gsap } from 'gsap'
import { director, on, setAutoAdvance, subscribe } from '../director/director'
import { film } from '../film/film'
import { audio } from '../audio/engine'

export function useFilmTitles(root: RefObject<HTMLElement | null>, active: boolean, motion: boolean, started: boolean) {
  useLayoutEffect(() => {
    const el = root.current
    if (!el || !active || !started) return
    let tl: gsap.core.Timeline | null = null
    let alive = true

    const run = async () => {
      const seconds = await film.duration()
      if (!alive) return
      const cards = Array.from(el.querySelectorAll<HTMLElement>('.film-card'))
      setAutoAdvance(0, seconds)
      film.play()
      film.startSequence(seconds)
      film.hold(director.paused)
      audio.restartScene()
      tl?.kill()
      tl = gsap.timeline({ paused: director.paused })
      cards.forEach((card) => {
        const from = Number(card.dataset.from)
        const to = Number(card.dataset.to)
        const last = to >= seconds
        tl!.fromTo(card, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: motion ? (last ? 1.6 : 1.1) : 0.01, ease: 'power3.inOut' }, from + 0.6)
        if (!last) tl!.to(card, { clipPath: 'inset(0% 0% 0% 100%)', duration: motion ? 0.9 : 0.01, ease: 'power3.in' }, to - 1.2)
      })
    }

    if (director.to === 0) void run()
    const offChange = on('change', (to) => {
      if (to === 0) void run()
      else {
        tl?.kill()
        window.setTimeout(() => director.to !== 0 && film.pause(), 3000)
      }
    })
    const offPause = subscribe(() => {
      film.hold(director.paused)
      if (tl) tl.paused(director.paused)
    })
    return () => {
      alive = false
      offChange()
      offPause()
      tl?.kill()
    }
  }, [root, active, motion, started])
}
