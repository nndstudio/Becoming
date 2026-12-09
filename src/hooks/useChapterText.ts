/**
 * Typography choreography, driven by the director (never by scroll).
 * Leaving a chapter, its lines are drawn up out of their masks; arriving, the
 * new chapter's lines rise into theirs once the transition has passed its
 * midpoint. Small text is revealed with a directional wipe, not a fade.
 */
import { useLayoutEffect, type RefObject } from 'react'
import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { director, on, TRANSITION } from '../director/director'

gsap.registerPlugin(SplitText)

const HIDDEN_WIPE = 'inset(0% 100% 0% 0%)'
const SHOWN_WIPE = 'inset(0% 0% 0% 0%)'

export function useChapterText(root: RefObject<HTMLElement | null>, active: boolean, motion: boolean) {
  useLayoutEffect(() => {
    const el = root.current
    if (!el || !active) return
    const ctx = gsap.context(() => {
      const sections = Array.from(el.querySelectorAll<HTMLElement>('[data-chapter]'))
      interface Parts {
        lines: Element[]
        wipes: Element[]
      }
      const collect = (root: Element, exclude: boolean): Parts => {
        const inside = (n: Element) => exclude && !!n.closest('[data-movement]')
        const lines: Element[] = []
        root.querySelectorAll<HTMLElement>('[data-split]').forEach((node) => {
          if (inside(node)) return
          lines.push(...SplitText.create(node, { type: 'lines', mask: 'lines', linesClass: 'line' }).lines)
        })
        const wipes = Array.from(root.querySelectorAll('[data-wipe]')).filter((n) => !inside(n))
        return { lines, wipes }
      }
      // Chapter-level text, and each movement's text, as separate groups.
      const chapterParts = sections.map((s) => collect(s, true))
      const movementParts = sections.map((s) => Array.from(s.querySelectorAll('[data-movement]')).map((m) => collect(m, false)))
      const parts = (i: number, beat: number): Parts => {
        const c = chapterParts[i] ?? { lines: [], wipes: [] }
        const m = movementParts[i]?.[beat]
        return m ? { lines: [...c.lines, ...m.lines], wipes: [...c.wipes, ...m.wipes] } : c
      }
      const set = (g: Parts, y: number, clip: string) => {
        if (g.lines.length) gsap.set(g.lines, { yPercent: y })
        if (g.wipes.length) gsap.set(g.wipes, { clipPath: clip })
      }
      const hideAll = (i: number) => {
        set(chapterParts[i], 115, HIDDEN_WIPE)
        movementParts[i]?.forEach((m) => set(m, 115, HIDDEN_WIPE))
      }
      const reveal = (g: Parts, delay: number) => {
        if (!motion) return set(g, 0, SHOWN_WIPE)
        if (g.lines.length) gsap.fromTo(g.lines, { yPercent: 115 }, { yPercent: 0, duration: 1.15, stagger: 0.075, ease: 'power4.out', delay, overwrite: true })
        if (g.wipes.length)
          gsap.fromTo(
            g.wipes,
            { clipPath: HIDDEN_WIPE },
            { clipPath: SHOWN_WIPE, duration: 0.9, stagger: 0.12, ease: 'power3.inOut', delay: delay + 0.35, overwrite: true },
          )
      }
      const conceal = (g: Parts) => {
        if (!motion) return set(g, 115, HIDDEN_WIPE)
        if (g.lines.length) gsap.to(g.lines, { yPercent: -115, duration: 0.6, stagger: 0.03, ease: 'power3.in', overwrite: true })
        if (g.wipes.length) gsap.to(g.wipes, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.5, ease: 'power3.in', overwrite: true })
      }
      const show = (i: number, delay: number) => reveal(parts(i, director.beat), delay)
      const leave = (i: number, beat: number) => conceal(parts(i, beat))
      sections.forEach((_, i) => hideAll(i))
      show(director.to, 0.2)

      const offChange = on('change', (to) => {
        if (director.from !== to) leave(director.from, director.fromBeat)
        else hideAll(to)
        show(to, director.busy ? (director.reduced ? TRANSITION.reduced : TRANSITION.duration) * 0.52 : 0.1)
      })
      // A new movement inside the chapter: only the movement's own lines travel.
      const offBeat = on('beat', (beat) => {
        const i = director.to
        const old = movementParts[i]?.[director.fromBeat]
        if (old) conceal(old)
        const m = movementParts[i]?.[beat]
        if (m) reveal(m, motion ? 0.55 : 0)
      })
      return () => {
        offChange()
        offBeat()
      }
    }, el)
    return () => ctx.revert()
  }, [root, active, motion])
}
