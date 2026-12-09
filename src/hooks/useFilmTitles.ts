/**
 * The opening film's title sequence: three cards, timed across the film (or
 * across the title sequence when there is no footage yet). HTML, so it is
 * read by assistive technology and stays sharp at any size.
 */
import { useLayoutEffect, type RefObject } from 'react'
import { gsap } from 'gsap'
import { director, on, setAutoAdvance } from '../director/director'
import { film } from '../film/film'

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
      setAutoAdvance(0, motion ? seconds : 0)
      film.play()
      film.startSequence(seconds)
      tl?.kill()
      tl = gsap.timeline()
      const slot = seconds / cards.length
      cards.forEach((card, i) => {
        const at = i * slot + Math.min(0.8, slot * 0.12)
        const hold = slot * 0.62
        tl!.fromTo(card, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: motion ? 1.1 : 0, ease: 'power3.inOut' }, at)
        tl!.to(card, { clipPath: 'inset(0% 0% 0% 100%)', duration: motion ? 0.9 : 0, ease: 'power3.in' }, at + hold)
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
    return () => {
      alive = false
      offChange()
      tl?.kill()
    }
  }, [root, active, motion, started])
}
