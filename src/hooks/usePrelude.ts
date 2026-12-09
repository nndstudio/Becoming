import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { stage } from '../gl/store'
import { PRELUDE, PRELUDE_ARRIVAL, PRELUDE_PANELS, preludeSecond } from '../gl/prelude'

gsap.registerPlugin(ScrollTrigger, SplitText)

const SKIP_KEYS = new Set(['Escape', 'ArrowDown', 'PageDown', ' ', 'End'])

function timecode(seconds: number) {
  const s = Math.floor(seconds)
  const f = Math.floor((seconds - s) * 24)
  return `00:00:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`
}

/**
 * The cinematic prelude. One GSAP master timeline drives:
 *  - stage.intro (camera flight + pigment condensation in WebGL),
 *  - masked typography cues locked to each artwork's pass,
 *  - letterbox, timecode and the final reveal of the opening composition.
 *
 * Skippable at any time (button, Esc, scroll/keys) — skipping fast-forwards the
 * same timeline so picture and type never desynchronise. Reduced motion: the
 * prelude does not play; the opening is presented in its final state.
 */
export function usePrelude(root: RefObject<HTMLElement | null>, ready: boolean, motion: boolean) {
  const [playing, setPlaying] = useState(motion)
  const skipRef = useRef<() => void>(() => {})

  useLayoutEffect(() => {
    const el = root.current
    if (!el || !ready) return
    const html = document.documentElement
    const reveal = () => {
      html.classList.remove('is-intro')
      el.classList.add('is-revealed')
      setPlaying(false)
    }

    if (!motion) {
      stage.intro = 1
      stage.invalidate()
      reveal()
      return
    }

    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    html.classList.add('is-intro')
    setPlaying(true)

    let tl: gsap.core.Timeline | undefined
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      reveal()
      ScrollTrigger.refresh()
    }

    const ctx = gsap.context(() => {
      const T = preludeSecond
      const tc = el.querySelector<HTMLElement>('.pl-tc')
      tl = gsap.timeline({ onComplete: finish })

      // Curtain opens onto the void; letterbox closes in.
      tl.to('.curtain', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut' }, 0)
      tl.fromTo('.pl-bar', { scaleY: 0 }, { scaleY: 1, duration: 1.4, ease: 'expo.inOut' }, 0.15)
      tl.from('.pl-meta', { opacity: 0, duration: 1 }, 0.8)

      // The flight itself.
      tl.to(
        stage,
        {
          intro: 1,
          duration: PRELUDE.duration,
          ease: 'none',
          onUpdate: () => {
            stage.invalidate()
            if (tc && tl) tc.textContent = timecode(tl.time())
          },
        },
        PRELUDE.lead,
      )

      // Typography cues: characters rise out of masks, then fall away.
      const cue = (selector: string, tin: number, tout: number) => {
        const split = SplitText.create(`${selector} .pl-text`, { type: 'words,chars', mask: 'chars' })
        tl!.set(selector, { autoAlpha: 1 }, tin)
        tl!.from(split.chars, { yPercent: 115, rotate: 8, duration: 1.1, stagger: 0.035, ease: 'expo.out' }, tin)
        tl!.fromTo(
          `${selector} .pl-eyeline`,
          { clipPath: 'inset(0% 100% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.inOut' },
          tin + 0.15,
        )
        tl!.fromTo(`${selector} .pl-rule`, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, tin + 0.2)
        tl!.to(split.chars, { yPercent: -115, duration: 0.6, stagger: 0.018, ease: 'power3.in' }, tout)
        tl!.to(`${selector} .pl-eyeline`, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.6, ease: 'expo.in' }, tout)
        tl!.to(`${selector} .pl-rule`, { scaleX: 0, transformOrigin: '100% 50%', duration: 0.6, ease: 'expo.in' }, tout)
        tl!.set(selector, { autoAlpha: 0 }, tout + 0.9)
      }
      cue('.pl-0', 0.9, 2.7)
      PRELUDE_PANELS.forEach((p, k) => cue(`.pl-${k + 1}`, T(p.at) - 0.8, T(p.at) + 0.85))
      cue('.pl-4', T(0.8) - 0.3, T(PRELUDE_ARRIVAL) - 0.35)

      // Arrival: letterbox retracts, the room dawns, the title is set.
      const arrive = T(PRELUDE_ARRIVAL)
      tl.to('.pl-bar', { scaleY: 0, duration: 1.4, ease: 'expo.inOut' }, arrive - 0.2)
      tl.to('.pl-meta', { opacity: 0, duration: 0.6 }, arrive - 0.2)
      tl.to('.prelude', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.3, ease: 'expo.inOut' }, arrive - 0.1)
      tl.from('.opening-title .mask > span', { yPercent: 118, duration: 1.5, stagger: 0.12, ease: 'expo.out' }, arrive)
      tl.from('.opening .eyeline', { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.2, ease: 'expo.inOut' }, arrive + 0.2)
      tl.from('.opening .intro', { yPercent: 60, opacity: 0, duration: 1.3, ease: 'expo.out' }, arrive + 0.35)
      tl.from('.opening-foot > *', { opacity: 0, y: 18, duration: 1, stagger: 0.08, ease: 'expo.out' }, arrive + 0.6)
      tl.from('.masthead, .rail, .progress', { opacity: 0, duration: 1.2 }, arrive + 0.7)
    }, el)

    const skip = () => {
      if (!tl || finished || tl.progress() > 0.97) return
      tl.tweenTo(tl.duration(), { duration: 1.6, ease: 'power2.inOut', onComplete: finish })
    }
    skipRef.current = skip
    const onKey = (e: KeyboardEvent) => SKIP_KEYS.has(e.key) && skip()
    window.addEventListener('wheel', skip, { passive: true })
    window.addEventListener('touchmove', skip, { passive: true })
    window.addEventListener('keydown', onKey)

    return () => {
      window.removeEventListener('wheel', skip)
      window.removeEventListener('touchmove', skip)
      window.removeEventListener('keydown', onKey)
      // Never rewind the prelude (that would drop the curtain again): finish it.
      tl?.progress(1)
      ctx.kill()
      html.classList.remove('is-intro')
    }
  }, [root, ready, motion])

  const skip = useCallback(() => skipRef.current(), [])
  return { playing: playing && motion, skip }
}
