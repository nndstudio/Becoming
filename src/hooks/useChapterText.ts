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
const GONE_WIPE = 'inset(0% 0% 0% 100%)'
// Masked lines may carry descenders and italic overhang: clip wide of the box.
const LINE_HIDDEN = 'inset(-30% 100% -30% -10%)'
const LINE_SHOWN = 'inset(-30% -10% -30% -10%)'
const LINE_GONE = 'inset(-30% -10% -30% 100%)'

/**
 * How text enters, by place. Every chapter, and every Chapter II world, has
 * its own: light passing over the chapel's words, a swell along the shore,
 * the stage switching on word by word, pigment gathering into the echo.
 * Headings and body text can differ within a place.
 */
type Mode = 'rise' | 'ascend' | 'tremor' | 'scan' | 'light' | 'wave' | 'strobe' | 'converge' | 'grow' | 'stamp' | 'letters'
const PLACES: Record<string, [heading: Mode, body: Mode]> = {
  awakening: ['rise', 'rise'],
  prologue: ['rise', 'rise'],
  beginning: ['letters', 'light'],
  chapel: ['light', 'light'],
  bedroom: ['letters', 'rise'],
  hymn: ['light', 'light'],
  shore: ['wave', 'wave'],
  stage: ['strobe', 'strobe'],
  echo: ['converge', 'converge'],
  create: ['grow', 'rise'],
  listen: ['tremor', 'tremor'],
  explore: ['scan', 'scan'],
  believe: ['ascend', 'ascend'],
  becoming: ['stamp', 'rise'],
  // Chapter III — Beyond the Interface, by scene (data-place)
  design: ['letters', 'rise'],
  'three-languages': ['letters', 'light'],
  automotive: ['scan', 'scan'],
  culture: ['strobe', 'wave'],
  humanity: ['light', 'rise'],
  architecture: ['grow', 'scan'],
  convergence: ['converge', 'converge'],
  beyond: ['stamp', 'rise'],
  // Chapter V — The Breaking, by scene (data-place)
  breaking: ['letters', 'rise'],
  'life-before': ['light', 'light'],
  'the-treatment': ['scan', 'scan'],
  'body-unfamiliar': ['tremor', 'tremor'],
  'invisible-battle': ['converge', 'rise'],
  'weight-of-strength': ['letters', 'rise'],
  'quiet-presence': ['ascend', 'ascend'],
  'learning-to-stand': ['grow', 'light'],
  'what-remains': ['stamp', 'rise'],
  // Chapter VI — The Life I Am Still Becoming: its title as The Breaking's, then his words rising, line by line
  life: ['letters', 'rise'],
}
/**
 * Places whose lines leave their masks once they have arrived, and are masked again to leave: Chapter VI, over his
 * photographs (2026-12-18), where a line's mask cut the words' shadow into dark bands; his approved mockups have them free.
 */
const FREE = new Set(['life'])
const UNIT: Record<Mode, 'lines' | 'words' | 'chars'> = {
  rise: 'lines', ascend: 'lines', tremor: 'lines', scan: 'lines', light: 'lines',
  wave: 'words', strobe: 'words', converge: 'words', stamp: 'words', grow: 'chars', letters: 'chars',
}

function placeOf(node: HTMLElement): string {
  const env = node.closest<HTMLElement>('.env')
  return env ? (/env-(\w+)/.exec(env.className)?.[1] ?? '') : (node.closest<HTMLElement>('[data-place]')?.dataset.place ?? node.closest<HTMLElement>('[data-chapter]')?.dataset.chapter ?? '')
}
function modeOf(node: HTMLElement): Mode {
  const pair = PLACES[placeOf(node)] ?? ['rise', 'rise']
  return /^H[1-6]$/.test(node.tagName) ? pair[0] : pair[1]
}

interface Run {
  mode: Mode
  targets: Element[]
  /** Its line masks, where its place frees them once the line has arrived (FREE). */
  masks?: HTMLElement[]
}
/** A run's lines held in their masks (to come and to leave), or free of them (arrived: their shadow whole). */
function clip(r: Run, free: boolean) {
  r.masks?.forEach((m) => (m.style.overflow = free ? 'visible' : 'clip'))
}

/** The resting, hidden state of a run. */
function hide(r: Run) {
  const t = r.targets
  clip(r, false)
  switch (r.mode) {
    case 'scan':
    case 'light':
      return gsap.set(t, { clipPath: LINE_HIDDEN, yPercent: 0 })
    case 'strobe':
      return gsap.set(t, { autoAlpha: 0, yPercent: 0 })
    case 'converge':
      return gsap.set(t, { autoAlpha: 0, filter: 'blur(10px)', x: () => gsap.utils.random(-40, 40), yPercent: 0 })
    case 'grow':
      return gsap.set(t, { scaleY: 0, transformOrigin: '50% 100%' })
    case 'stamp':
      return gsap.set(t, { autoAlpha: 0, scale: 1.35, transformOrigin: '50% 60%' })
    case 'wave':
    case 'letters':
      return gsap.set(t, { yPercent: 120 })
    default:
      return gsap.set(t, { yPercent: 115 })
  }
}
function settle(r: Run) {
  gsap.set(r.targets, { yPercent: 0, x: 0, scale: 1, scaleY: 1, autoAlpha: 1, filter: 'none', clipPath: 'none' })
  clip(r, true)
}
function enter(r: Run, delay: number) {
  const tw = arrive(r, delay)
  if (r.masks) {
    clip(r, false)
    tw.eventCallback('onComplete', () => clip(r, true))
  }
}
function arrive(r: Run, delay: number) {
  const t = r.targets
  const o = { delay, overwrite: true as const }
  switch (r.mode) {
    case 'ascend':
      return gsap.fromTo(t, { yPercent: 115, autoAlpha: 1 }, { yPercent: 0, duration: 2.1, stagger: 0.22, ease: 'power2.out', ...o })
    case 'tremor':
      gsap.fromTo(t, { yPercent: 115 }, { yPercent: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out', ...o })
      return gsap.fromTo(t, { x: 0 }, { keyframes: { x: [0, 7, -6, 4, -3, 1.5, 0] }, duration: 0.9, stagger: 0.09, ease: 'none', delay: delay + 0.25 })
    case 'scan':
      return gsap.fromTo(t, { clipPath: LINE_HIDDEN }, { clipPath: LINE_SHOWN, duration: 0.75, stagger: 0.16, ease: 'power2.inOut', ...o })
    case 'light':
      gsap.fromTo(t, { clipPath: LINE_HIDDEN }, { clipPath: LINE_SHOWN, duration: 1.5, stagger: 0.2, ease: 'power1.inOut', ...o })
      // The words are lit as the light reaches them, then cool to their own colour.
      return gsap.from(t, { textShadow: '0 0 22px rgba(255, 236, 196, 1)', color: '#fff6e2', duration: 2.4, stagger: 0.2, ease: 'power2.out', delay: delay + 0.3, clearProps: 'textShadow,color' })
    case 'wave':
      return gsap.fromTo(t, { yPercent: 120 }, { yPercent: 0, duration: 1.1, stagger: { each: 0.028, ease: 'sine.inOut' }, ease: 'sine.out', ...o })
    case 'strobe':
      return gsap.fromTo(t, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, stagger: { each: 0.07, from: 'random' }, ease: 'steps(1)', ...o })
    case 'converge':
      return gsap.to(t, { autoAlpha: 1, filter: 'blur(0px)', x: 0, duration: 1.8, stagger: { each: 0.04, from: 'center' }, ease: 'expo.out', ...o })
    case 'grow':
      return gsap.fromTo(t, { scaleY: 0 }, { scaleY: 1, duration: 0.9, stagger: 0.045, ease: 'expo.out', transformOrigin: '50% 100%', ...o })
    case 'stamp':
      return gsap.fromTo(t, { autoAlpha: 0, scale: 1.35 }, { autoAlpha: 1, scale: 1, duration: 0.55, stagger: 0.32, ease: 'expo.out', ...o })
    case 'letters':
      return gsap.fromTo(t, { yPercent: 120 }, { yPercent: 0, duration: 1, stagger: 0.035, ease: 'power4.out', ...o })
    default:
      return gsap.fromTo(t, { yPercent: 115 }, { yPercent: 0, duration: 1.15, stagger: 0.075, ease: 'power4.out', ...o })
  }
}
function exit(r: Run) {
  const t = r.targets
  const o = { overwrite: true as const, ease: 'power3.in' }
  clip(r, false)
  switch (r.mode) {
    case 'scan':
    case 'light':
      return gsap.to(t, { clipPath: LINE_GONE, duration: 0.5, stagger: 0.04, ...o })
    case 'strobe':
      return gsap.to(t, { autoAlpha: 0, duration: 0.01, stagger: { each: 0.025, from: 'random' }, ease: 'steps(1)', overwrite: true })
    case 'converge':
      return gsap.to(t, { autoAlpha: 0, filter: 'blur(10px)', duration: 0.6, stagger: 0.01, ...o })
    case 'grow':
      return gsap.to(t, { scaleY: 0, transformOrigin: '50% 0%', duration: 0.45, stagger: 0.02, ...o })
    case 'stamp':
      return gsap.to(t, { autoAlpha: 0, scale: 0.9, duration: 0.4, ...o })
    case 'ascend':
      // I believe: the words leave as slowly as they rose, fading upward.
      return gsap.to(t, { yPercent: -40, autoAlpha: 0, duration: 1.4, stagger: 0.12, ease: 'power2.in', overwrite: true })
    case 'wave':
    case 'letters':
      return gsap.to(t, { yPercent: -120, duration: 0.55, stagger: 0.008, ...o })
    default:
      return gsap.to(t, { yPercent: -115, duration: 0.6, stagger: 0.03, ...o })
  }
}

export function useChapterText(root: RefObject<HTMLElement | null>, active: boolean, motion: boolean) {
  useLayoutEffect(() => {
    const el = root.current
    if (!el || !active) return
    const ctx = gsap.context(() => {
      const sections = Array.from(el.querySelectorAll<HTMLElement>('[data-chapter]'))
      interface Parts {
        runs: Run[]
        wipes: Element[]
      }
      const collect = (root: Element, exclude: boolean): Parts => {
        const inside = (n: Element) => exclude && !!n.closest('[data-movement]')
        const runs: Run[] = []
        root.querySelectorAll<HTMLElement>('[data-split]').forEach((node) => {
          if (inside(node)) return
          const mode = modeOf(node)
          const unit = UNIT[mode]
          const split = SplitText.create(node, { type: unit === 'lines' ? 'lines' : `lines,${unit}`, mask: 'lines', linesClass: 'line' })
          const masks = FREE.has(placeOf(node)) ? (split.masks as HTMLElement[]) : undefined
          runs.push({ mode, targets: unit === 'lines' ? split.lines : unit === 'words' ? split.words : split.chars, masks })
        })
        const wipes = Array.from(root.querySelectorAll('[data-wipe]')).filter((n) => !inside(n))
        return { runs, wipes }
      }
      // Chapter-level text, and each movement's text, as separate groups. A
      // [data-movement] element may belong to several beats ("4 5 6"): it
      // stays in place while the director moves between them.
      interface Group extends Parts {
        beats: Set<number>
      }
      const chapterParts = sections.map((s) => collect(s, true))
      const movementParts: Group[][] = sections.map((s) =>
        Array.from(s.querySelectorAll<HTMLElement>('[data-movement]')).map((m) => ({
          ...collect(m, false),
          beats: new Set((m.dataset.movement ?? '').split(/\s+/).filter(Boolean).map(Number)),
        })),
      )
      const merge = (groups: Parts[]): Parts => ({ runs: groups.flatMap((g) => g.runs), wipes: groups.flatMap((g) => g.wipes) })
      const of = (i: number, beat: number, not?: number) =>
        (movementParts[i] ?? []).filter((g) => g.beats.has(beat) && (not === undefined || !g.beats.has(not)))
      const parts = (i: number, beat: number): Parts => merge([chapterParts[i] ?? { runs: [], wipes: [] }, ...of(i, beat)])
      const hideParts = (g: Parts) => {
        g.runs.forEach(hide)
        if (g.wipes.length) gsap.set(g.wipes, { clipPath: HIDDEN_WIPE })
      }
      const hideAll = (i: number) => {
        hideParts(chapterParts[i])
        movementParts[i]?.forEach(hideParts)
      }
      const reveal = (g: Parts, delay: number) => {
        if (!motion) {
          g.runs.forEach(settle)
          if (g.wipes.length) gsap.set(g.wipes, { clipPath: SHOWN_WIPE })
          return
        }
        // Headings first, the body after them.
        g.runs.forEach((r, k) => enter(r, delay + Math.min(k, 3) * 0.12))
        if (g.wipes.length)
          gsap.fromTo(
            g.wipes,
            { clipPath: HIDDEN_WIPE },
            { clipPath: SHOWN_WIPE, duration: 0.9, stagger: 0.12, ease: 'power3.inOut', delay: delay + 0.35, overwrite: true },
          )
      }
      const conceal = (g: Parts) => {
        if (!motion) return hideParts(g)
        g.runs.forEach(exit)
        if (g.wipes.length) gsap.to(g.wipes, { clipPath: GONE_WIPE, duration: 0.5, ease: 'power3.in', overwrite: true })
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
      // A new movement inside the chapter: only the text that changes travels.
      const offBeat = on('beat', (beat) => {
        const i = director.to
        const from = director.fromBeat
        const old = of(i, from, beat)
        if (old.length) conceal(merge(old))
        const fresh = of(i, beat, from)
        if (fresh.length) reveal(merge(fresh), motion ? 0.55 : 0)
      })
      return () => {
        offChange()
        offBeat()
      }
    }, el)
    return () => ctx.revert()
  }, [root, active, motion])
}
