/**
 * The end of a story and the way into the next (the approved boards' D1 and D2, 2026-12-19): "The next story's colour
 * or night spreads across the paper along your wash". At the foot of the story its night (into a night or black
 * story), its colour (into a story on paper) or the paper itself (out of a night or black story) rises along his wash,
 * Next standing in it; scroll on and it rises over the whole page, and the next story opens out of it. Next opens it
 * at once. Shared by I believe (Story.tsx) and the other stories (Tale.tsx).
 */
import { useEffect, useRef } from 'react'
import type { ChapterId } from '../content/story'
import { opening, rise, RISE_SOLID, type RiseKey } from './art'
import { ahead } from './arrive'
import type { Pt } from './spread'
import { STORIES } from './stories'
import { taleOf, type Ground } from './tales'

export const groundOf = (id: ChapterId): Ground => (id === 'believe' ? 'paper' : (taleOf(id)?.ground ?? 'paper'))

/** The colour each story on paper is entered in (its colour on the wheel, as the boards' rises). */
const COLOUR: Partial<Record<ChapterId, RiseKey>> = {
  film: 'magenta',
  awakening: 'magenta',
  prologue: 'pink',
  beginning: 'sienna',
  create: 'pink',
  listen: 'grey',
  explore: 'red',
  believe: 'amber',
  life: 'sand',
}

/** What rises at the end of story `from` into story `to`. */
export function riseInto(from: ChapterId, to: ChapterId): RiseKey {
  if (groundOf(to) !== 'paper') return 'night'
  if (groundOf(from) !== 'paper') return 'dawn'
  return COLOUR[to] ?? 'dawn'
}

/** Whether type over a colour is set in cream (light on it) or in ink. */
export const isDark = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] < 0.25
}

/** The top veil's height (ed.css, `.ed-veil`), under the bar. */
const VEIL = 96

/** The story after story i, round the wheel (after Still becoming, the opening film). */
export const nextOf = (i: number) => (i + 1) % STORIES.length

/** What rises at the end of story `from` (its index), for both parts of the end. */
function riseOf(from: number, phone: boolean) {
  const to = nextOf(from)
  const key = riseInto(STORIES[from].id, STORIES[to].id)
  const R = rise(key, phone ? 'p' : 'd')
  return { to, key, R, dark: isDark(R.foot), next: STORIES[to] }
}

/** Phones: the rise stands under the wheel at the foot, or not (`dark`: the wheel in cream; `ground`: the rise's colour,
 * which the wheel's markers are filled with). */
export type Night = (on: boolean, dark: boolean, ground: string) => void

/**
 * The night (or colour, or paper) rising at the foot of a story's end, Next standing in it. Rendered at the foot of the
 * end (`.ed-end`); the page then carries on in it (Carry).
 */
export function Rise({
  phone,
  motion,
  from,
  onNext,
  onNight,
}: {
  phone: boolean
  motion: boolean
  /** The story ending (its index). */
  from: number
  /** Into the next story, its colour spreading from `from` (Next), or null: the page carried on into it (the screen is
   * already its colour). */
  onNext: (index: number, from: Pt | null) => void
  /** Phones: the rise stands under the wheel at the foot (D1), or has gone back down. */
  onNight: Night
}) {
  const { to, key, R, dark, next } = riseOf(from, phone)
  const edge = useRef<HTMLSpanElement>(null)

  // Phones: once the rise's solid ground has come up past the wheel's name at the foot, and has had a moment to arrive,
  // the wheel stands in it (in cream where it is dark), and stays in it once it has passed above the screen (the page
  // carrying on in it, Carry, covers the screen: the board's D2); scrolling back, it is ink on paper again.
  useEffect(() => {
    const el = edge.current
    if (!phone || !el) return
    let timer = 0
    const io = new IntersectionObserver(
      ([e]) => {
        window.clearTimeout(timer)
        if (!e.isIntersecting) return onNight(e.boundingClientRect.bottom <= (e.rootBounds?.top ?? 0), dark, R.foot)
        const t = Number(el.parentElement?.dataset.t ?? 0)
        const wait = motion ? Math.max(0, 900 - (t ? performance.now() - t : 0)) : 0
        timer = window.setTimeout(() => onNight(true, dark, R.foot), wait)
      },
      { rootMargin: '0px 0px -13% 0px' },
    )
    io.observe(el)
    return () => {
      window.clearTimeout(timer)
      io.disconnect()
      onNight(false, dark, R.foot)
    }
  }, [phone, motion, dark, R.foot, onNight])

  return (
    <>
      <figure className={`ed-night ed-blot${dark ? ' is-dark' : ' is-light'}`} data-arr={R.arr} data-foot={R.foot} aria-hidden="true">
        <img src={R.src} alt="" loading="lazy" decoding="async" style={motion ? { opacity: 0 } : undefined} />
        {phone && <span ref={edge} className="ed-night-edge" />}
      </figure>
      <button
        className={`ed-next${dark ? '' : ' is-light'}`}
        style={{ ['--next' as string]: key === 'night' ? next.tone : dark ? 'var(--cream)' : next.text }}
        onClick={(e) => {
          const r = e.currentTarget.querySelector('.ed-next-name')?.getBoundingClientRect() ?? e.currentTarget.getBoundingClientRect()
          onNext(to, { x: r.left + Math.min(r.width, 160) * 0.3, y: r.top + r.height / 2 })
        }}
      >
        <span className="ed-lab">Next</span>
        <span className="ed-next-name">
          <b>{next.n}</b>
          {'\u2002'}
          {next.name.toUpperCase()}
        </span>
      </button>
    </>
  )
}

/** The page carrying on in the rise after the end, one screen, until it covers the screen and the next story opens
 * (the board's D2). The page's last block. */
export function Carry({
  phone,
  from,
  onNext,
  onZone,
}: {
  phone: boolean
  from: number
  onNext: (index: number, from: Pt | null) => void
  /** The rise has reached the top of the screen (the bar stands in it: its colour), or left it (null). */
  onZone: (colour: string | null) => void
}) {
  const { to, R } = riseOf(from, phone)
  const zone = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLSpanElement>(null)
  // The bar and its veil give way once the rise's solid ground (below its wash, RISE_SOLID) has come up to the veil's
  // foot, so no band of paper stands at the top over the rise; checked on scroll while the end is near the screen.
  useEffect(() => {
    const z = zone.current
    if (!z) return
    const fig = z.parentElement?.querySelector<HTMLElement>('.ed-end .ed-night') ?? null
    const img = fig?.querySelector('img') ?? null
    const solid = RISE_SOLID[phone ? 'p' : 'd']
    let on = false
    let raf = 0
    const check = () => {
      raf = 0
      let top = z.getBoundingClientRect().top
      if (fig) {
        const r = fig.getBoundingClientRect()
        // drawn by cover from its top (ed.css): on a screen wider than its shape the picture is taller than the figure
        const h = img?.naturalWidth ? Math.max(r.height, (r.width * img.naturalHeight) / img.naturalWidth) : r.height
        top = Math.min(top, r.top + h * solid)
      }
      if (top <= VEIL === on) return
      on = !on
      onZone(on ? R.foot : null)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    const seen = new Set<Element>()
    let near = false
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) seen.add(e.target)
          else seen.delete(e.target)
        }
        if (near === seen.size > 0) return
        near = seen.size > 0
        if (near) {
          // the next story's opening work, while this one ends
          void ahead(opening(STORIES[to].id, phone))
          addEventListener('scroll', onScroll, { passive: true })
          addEventListener('resize', onScroll)
        } else {
          removeEventListener('scroll', onScroll)
          removeEventListener('resize', onScroll)
        }
        check()
      },
      { rootMargin: '50% 0px 50% 0px' },
    )
    io.observe(z)
    if (fig) io.observe(fig)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
      onZone(null)
    }
  }, [phone, R.foot, onZone, to])
  // into the next story once the page has carried on to the end of its screen of colour
  useEffect(() => {
    const e = end.current
    if (!e) return
    let fired = false
    const foot = new IntersectionObserver(
      ([x]) => {
        if (!x.isIntersecting || fired) return
        fired = true
        onNext(to, null)
      },
      { rootMargin: '0px 0px 4px 0px' },
    )
    foot.observe(e)
    return () => foot.disconnect()
  }, [to, onNext])
  return (
    <div ref={zone} className="ed-turn" style={{ background: R.foot }} aria-hidden="true">
      <span ref={end} className="ed-turn-end" />
    </div>
  )
}
