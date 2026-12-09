import { useLayoutEffect, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { ENVIRONMENTS } from '../content/story'
import { stage } from '../gl/store'
import { setActiveEnv } from './activeEnv'

gsap.registerPlugin(ScrollTrigger, SplitText)

// QA harness (dev only): software-GL browsers run at ~1 fps, where GSAP's lag
// smoothing would stretch the intro for minutes. Real time keeps QA honest.
if (import.meta.env.DEV && (window as unknown as { __QA?: boolean }).__QA) gsap.ticker.lagSmoothing(0)

type Mode = 'gl' | 'editorial'

/**
 * Scroll-driven world tracking. Each chapter's arrival (its top travelling from
 * 80% to 20% of the viewport) advances `stage.world` by one; the WebGL stage
 * turns that float into dissolves, camera moves and palette tides.
 * Runs in every mode so the UI chrome (rail, progress, ink colour) stays in sync.
 */
export function useWorldTracking(root: RefObject<HTMLElement | null>, mode: Mode) {
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      const chapters = gsap.utils.toArray<HTMLElement>('[data-env]', el)
      const arrivals = chapters.slice(1).map((chapter) =>
        ScrollTrigger.create({ trigger: chapter, start: 'top 80%', end: 'top 20%' }),
      )
      const bar = el.querySelector<HTMLElement>('.progress-bar')
      const docEl = document.documentElement
      let lastActive = -1

      const sync = (scroll: number, velocity: number, progress: number) => {
        let world = 0
        for (const st of arrivals) {
          const span = Math.max(1, st.end - st.start)
          world += Math.min(1, Math.max(0, (scroll - st.start) / span))
        }
        stage.world = world
        stage.progress = progress
        stage.velocity = gsap.utils.clamp(-1, 1, velocity / 2600)
        if (bar) bar.style.transform = `scaleX(${progress})`
        const activeIndex = Math.round(world)
        if (activeIndex !== lastActive) {
          lastActive = activeIndex
          setActiveEnv(activeIndex)
          const env = ENVIRONMENTS[activeIndex]
          gsap.to(docEl, { '--ui-ink': env.ink, '--ui-accent': env.accent, duration: 0.8, ease: 'power2.out', overwrite: true })
        }
        stage.invalidate()
      }

      const master = ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => sync(self.scroll(), self.getVelocity(), self.progress),
        onRefresh: (self) => sync(self.scroll(), 0, self.progress),
      })
      sync(master.scroll(), 0, master.progress)
    }, el)
    return () => ctx.revert()
  }, [root, mode])
}

/** Masked line reveal: lines rise out of their own clipping masks. */
function maskedReveal(target: HTMLElement, trigger: Element, opts: { delay?: number; stagger?: number } = {}) {
  SplitText.create(target, {
    type: 'lines',
    mask: 'lines',
    autoSplit: true,
    linesClass: 'split-line',
    onSplit: (self: SplitText) =>
      gsap.from(self.lines, {
        yPercent: 115,
        rotate: 2.5,
        transformOrigin: '0% 100%',
        duration: 1.25,
        delay: opts.delay ?? 0,
        stagger: opts.stagger ?? 0.09,
        ease: 'expo.out',
        scrollTrigger: { trigger, start: 'top 78%', toggleActions: 'play none none reverse' },
      }),
  })
}

/**
 * Typography and section choreography. Disabled entirely when motion is off:
 * content is then simply present, in its final state.
 */
export function useSectionChoreography(root: RefObject<HTMLElement | null>, mode: Mode, motion: boolean) {
  useLayoutEffect(() => {
    const el = root.current
    if (!el || !motion) return
    const ctx = gsap.context(() => {
      // Masked reveals for every chapter heading and body line.
      gsap.utils.toArray<HTMLElement>('[data-reveal]', el).forEach((node) => {
        const chapter = node.closest('[data-env]') ?? node
        maskedReveal(node, node.closest('.scene-copy') ?? chapter, {
          delay: Number(node.dataset.reveal || 0),
        })
      })

      // Eyelines: letter-spaced labels type themselves in.
      gsap.utils.toArray<HTMLElement>('.chapter:not(.opening) .eyeline', el).forEach((node) => {
        SplitText.create(node, {
          type: 'chars',
          autoSplit: true,
          onSplit: (self: SplitText) =>
            gsap.from(self.chars, {
              opacity: 0,
              duration: 0.05,
              stagger: 0.022,
              ease: 'none',
              scrollTrigger: { trigger: node, start: 'top 85%', toggleActions: 'play none none reverse' },
            }),
        })
      })

      // Prologue: the statement fills word by word as you read it.
      const statement = el.querySelector<HTMLElement>('.interlude h2')
      if (statement) {
        SplitText.create(statement, {
          type: 'words',
          autoSplit: true,
          onSplit: (self: SplitText) =>
            gsap.fromTo(
              self.words,
              { opacity: 0.12, filter: 'blur(6px)' },
              {
                opacity: 1,
                filter: 'blur(0px)',
                stagger: 0.5,
                ease: 'none',
                scrollTrigger: { trigger: statement, start: 'top 80%', end: 'bottom 35%', scrub: 0.6 },
              },
            ),
        })
      }

      // Opening title drifts apart and recedes as the story begins.
      gsap.to('.opening-title .mask', {
        yPercent: (i: number) => -30 - i * 25,
        xPercent: (i: number) => i * 6,
        ease: 'none',
        scrollTrigger: { trigger: '.opening', start: 'top top', end: 'bottom top', scrub: true },
      })
      gsap.to('.opening-copy .intro, .opening-foot', {
        opacity: 0,
        y: -40,
        ease: 'none',
        scrollTrigger: { trigger: '.opening', start: '20% top', end: '70% top', scrub: true },
      })

      // Art chapters: copy and numeral drift at different depths.
      gsap.utils.toArray<HTMLElement>('.art-scene', el).forEach((scene) => {
        const copy = scene.querySelector('.scene-copy')
        const numeral = scene.querySelector('.scene-numeral')
        gsap.fromTo(copy, { y: 70 }, { y: -70, ease: 'none', scrollTrigger: { trigger: scene, start: 'top bottom', end: 'bottom top', scrub: true } })
        gsap.fromTo(
          numeral,
          { yPercent: 40, opacity: 0 },
          {
            yPercent: -40,
            opacity: 1,
            ease: 'none',
            scrollTrigger: { trigger: scene, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        )
        // Copy exits upward through a mask as the next world arrives.
        gsap.to(copy, {
          clipPath: 'inset(0% 0% 100% 0%)',
          ease: 'power1.in',
          scrollTrigger: { trigger: scene, start: 'bottom 70%', end: 'bottom 25%', scrub: true },
        })
      })

      // Editorial edition: keep Phase 01's scroll-linked image motion.
      if (mode === 'editorial') {
        gsap.utils.toArray<HTMLElement>('.art-figure img', el).forEach((img) => {
          gsap.fromTo(
            img,
            { scale: 1.12, yPercent: -4 },
            { scale: 1, yPercent: 4, ease: 'none', scrollTrigger: { trigger: img.closest('[data-env]'), start: 'top bottom', end: 'bottom top', scrub: 1 } },
          )
        })
      }

      // Outro: the closing line assembles character by character.
      const outro = el.querySelector<HTMLElement>('.outro h2')
      if (outro) {
        SplitText.create(outro, {
          type: 'chars',
          mask: 'chars',
          autoSplit: true,
          onSplit: (self: SplitText) =>
            gsap.from(self.chars, {
              yPercent: 120,
              duration: 1.1,
              stagger: { each: 0.04, from: 'center' },
              ease: 'expo.out',
              scrollTrigger: { trigger: outro, start: 'top 80%', toggleActions: 'play none none reverse' },
            }),
        })
      }
    }, el)
    return () => ctx.revert()
  }, [root, mode, motion])
}
