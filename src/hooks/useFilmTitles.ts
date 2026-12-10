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
      if (import.meta.env.DEV) (window as unknown as { __filmTitles?: gsap.core.Timeline }).__filmTitles = tl
      cards.forEach((card) => {
        const from = Number(card.dataset.from)
        const to = Number(card.dataset.to)
        const last = to >= seconds
        if (last) {
          // The title emerges from light: it opens from its centre, white-hot
          // and haloed, then cools and tightens into the identity.
          tl!.fromTo(
            card,
            { clipPath: 'inset(-20% 50% -20% 50%)', color: '#fffaf0', textShadow: '0 0 48px rgba(255, 238, 205, 0.95)', letterSpacing: '0.04em' },
            { clipPath: 'inset(-20% -2% -20% -2%)', duration: motion ? 1.4 : 0.01, ease: 'expo.out' },
            from + 0.6,
          )
          tl!.to(card, { color: '#eee9dc', textShadow: '0 0 0px rgba(255, 238, 205, 0)', letterSpacing: '-0.035em', duration: motion ? 2.6 : 0.01, ease: 'power2.out' }, from + 0.8)
        } else tl!.fromTo(card, { clipPath: 'inset(-25% 100% -25% -4%)' }, { clipPath: 'inset(-25% -8% -25% -4%)', duration: motion ? 1.1 : 0.01, ease: 'power3.inOut' }, from + 0.6)
        if (!last) tl!.to(card, { clipPath: 'inset(-25% -8% -25% 100%)', duration: motion ? 0.9 : 0.01, ease: 'power3.in' }, to - 1.2)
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
