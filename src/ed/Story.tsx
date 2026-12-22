/**
 * A story in the editorial edition: I believe (the approved boards, desktop and phone, 2026-12-19: A4 its title, C1
 * each section opening on its engraved seal, C2 his words in one calm column, C3 the scripture, D1 his declaration
 * and the night rising into the next story). His text verbatim from content/chapter-04.json, every line once and in
 * order (the first line of each section stands as its lead, under his heading, and opens the first passage).
 *
 * Beside the words (computers) his work for the passage being read, its edges his own washes, arriving through them
 * (arrive.ts); on phones each work arrives below the passage where it begins. The wheel at the edge counts the
 * passages (Edition.tsx, through `onWhere`); the narrator reads the passage being read (`ed-where`, as before). At the
 * end the night rises from the foot; on phones the wheel stands in it, in cream (`onNight`).
 * Calm by default; with reduced motion every block is its still.
 *
 * It reads itself (the artist, 2026-12-21; the design approved 2026-12-22): read.ts leads the visitor through it, the
 * narrator's voice, the page and the words together, from the moment it opens. Pause and Read on stand beside the wheel;
 * a visitor who scrolls has the page. With reduced motion the page is still and the narrator reads the passage the
 * visitor stops at, as before.
 */
import { Fragment, memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'
import { audio } from '../audio/engine'
import { CHAPTER_IV, FAITH_STARTS, FAITH_STEPS, faithArtOf, sectionArtAt } from '../content/faith'
import { ARTWORKS, type ArtworkId } from '../content/story'
import { typeset } from '../content/typeset'
import { originalOf } from '../FaithSeal'
import { sealMarkup } from './geo'
import { panel, SEAL_GOLD, title as titleArt } from './art'
import { arrive, layerIn } from './arrive'
import { fontsReady, outlineFigures } from './type'
import { FOOT, lackOf, measure, smallHeight } from './frame'
import { STORIES } from './stories'
import { Carry, Rise, type Night } from './Turn'
import type { Mode, Reader } from './read'
import type { Pt } from './spread'

const S = CHAPTER_IV.sections
const LAST = S.length - 1
const BELIEVE = STORIES.findIndex((s) => s.id === 'believe')

/** Where the reader is, for the wheel: the section's name under the story's, its passages as ticks, the one read lit. */
export interface Where {
  sub: string
  n: number
  at: number
  /** The wheel steps back (scripture). */
  dim: boolean
  /** The story's beat being read (content/faith.ts FAITH_STEPS), kept when the layout changes. */
  step: number
}

type Kind = 'title' | 'intro' | 'open' | 'pass' | 'verse' | 'litany' | 'close'
interface Block {
  kind: Kind
  k: number
  p: number
  step: number
  paras: number[]
  /** The work beside the words (computers); '' for none. */
  work: string
  /** A work that begins here (phones: it arrives below the block). */
  blot?: string
  variant?: 'gold' | 'beside' | 'seal'
  cite?: string
  litany?: boolean
  /** Few words: they stand large. */
  large?: boolean
}

const litanyOf = (k: number, paras: number[]) => paras.every((i) => S[k].paragraphs[i].trim().split(/\s+/).length <= 3)

const BLOCKS: Block[] = (() => {
  const out: Block[] = [
    { kind: 'title', k: -1, p: -1, step: 0, paras: [], work: '' },
    { kind: 'intro', k: -1, p: -1, step: 0, paras: [], work: '' },
  ]
  S.forEach((s, k) => {
    const card = FAITH_STARTS[k]
    out.push({ kind: 'open', k, p: 0, step: card, paras: [], work: '' })
    const arts = sectionArtAt(k)
    s.passages.forEach((paras, p) => {
      const step = card + 1 + p
      const fs = FAITH_STEPS[step]
      if (k === LAST && p === s.passages.length - 2) return void out.push({ kind: 'litany', k, p, step, paras, work: '' })
      if (k === LAST && p === s.passages.length - 1)
        return void out.push({ kind: 'close', k, p, step, paras, work: '', cite: s.paragraphs[paras[paras.length - 1]].replace(/^—\s*/, '') })
      const work = faithArtOf(fs) ?? ''
      const starts = arts.find((a) => a.at > 0 && a.at === paras[0])?.art
      if (fs.kind === 'scripture') {
        const cite = s.paragraphs[paras[paras.length - 1]].replace(/^—\s*/, '')
        const variant = cite === '1 John 4:19' ? 'gold' : starts ? 'beside' : 'seal'
        out.push({ kind: 'verse', k, p, step, paras, work: variant === 'beside' ? work : '', variant, cite, blot: variant === 'beside' ? starts : undefined })
        return
      }
      const words = paras.reduce((n, i) => n + s.paragraphs[i].split(/\s+/).length, 0)
      out.push({ kind: 'pass', k, p, step, paras, work, litany: litanyOf(k, paras), large: words <= 17, blot: p === 0 ? work : starts })
    })
  })
  return out
})()

/** The text the narrator reads for a block (the passage as written: its key, content/narration.ts). */
const spoken = (b: Block) => (b.kind === 'pass' || b.kind === 'verse' || b.kind === 'litany' || b.kind === 'close' ? b.paras.map((i) => S[b.k].paragraphs[i]).join('\n\n') : null)

/** A section's name beside the wheel: on two lines where it would reach the words. */
const besideWheel = (name: string) => {
  const at = name.lastIndexOf(' ', 25)
  return name.length > 29 ? `${name.slice(0, at)}\n${name.slice(at + 1)}` : name
}

const whereOf = (b: Block): Where => {
  if (b.k < 0) return { sub: '', n: 0, at: -1, dim: false, step: 0 }
  const s = S[b.k]
  return {
    // at its opening the section's name is the headline itself
    sub: b.kind === 'open' ? s.number : besideWheel(`${s.number} · ${s.title}`),
    n: s.passages.length,
    at: b.p,
    // scripture steps the wheel back (C3); at the end it stays, the night rising under it (D1)
    dim: b.kind === 'verse',
    step: b.step,
  }
}

/** The first words of a passage in small caps (the board: "I began playing guitar"). */
export function Lead({ text }: { text: string }) {
  const words = typeset(text).split(' ')
  const n = Math.min(4, Math.max(1, words.length - 2))
  return (
    <>
      <span className="sc">{words.slice(0, n).join(' ')}</span> {words.slice(n).join(' ')}
    </>
  )
}

/** A heading that breaks where its sense does: each clause kept whole on its line while it fits (the boards: "Before
 * I Knew Him, / He Knew Me."). */
export function Clauses({ text }: { text: string }) {
  const parts = typeset(text).split(/(?<=[,;:])\s+/)
  return (
    <>
      {parts.map((c, i) => (
        <Fragment key={i}>
          <span className="ed-clause">{c}</span>
          {/* the space between clauses outside them: inside an inline-block it fell away where two share a line */}
          {i < parts.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </>
  )
}

/** The engraved seal (FaithSeal's figure, in ink on paper): its band carries the verse in the tongue it was first
 * written in, copied from the texts (content/originals.ts). */
export function Seal({ id, R, cite }: { id: string; R: number; cite: string }) {
  const o = originalOf(cite)
  if (!o) return null
  const m = sealMarkup(R, o.text, o.lang)
  return (
    <svg className="ed-seal" viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} aria-hidden="true">
      <defs>
        <path id={id} d={m.ring} />
      </defs>
      <g dangerouslySetInnerHTML={{ __html: m.outer }} />
      <text lang={o.lang === 'he' ? 'he' : 'grc'} fontSize={m.fs}>
        <textPath href={`#${id}`} textLength={m.length} lengthAdjust="spacing">
          {m.set}
        </textPath>
      </text>
      <g dangerouslySetInnerHTML={{ __html: m.inner }} />
    </svg>
  )
}

// The line a visitor stopped at, kept in the browser (never sent): the title offers it when they come back.
const KEPT = 'becoming.read.believe'
const keptPlace = () => {
  try {
    return localStorage.getItem(KEPT)
  } catch {
    return null
  }
}
const keepPlace = (id: string | null) => {
  try {
    if (id) localStorage.setItem(KEPT, id)
    else localStorage.removeItem(KEPT)
  } catch {
    /* private mode */
  }
}

/** The first scripture of a section: its seal carries it. */
const firstCite = (k: number) => {
  for (const ps of S[k].passages) {
    const last = S[k].paragraphs[ps[ps.length - 1]]
    if (last.startsWith('— ')) return last.replace(/^—\s*/, '')
  }
  return null
}

export const alt = (work: string) => ARTWORKS[work as ArtworkId]?.alt ?? ''

/** Phones: the board pixel and the screen's height with its bars shown (smallHeight), kept as the screen changes. */
export function useRoom(phone: boolean) {
  const [room, setRoom] = useState<{ u: number; vh: number } | null>(() => (phone ? { u: measure('story').u, vh: smallHeight() } : null))
  useEffect(() => {
    if (!phone) return
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const next = { u: measure('story').u, vh: smallHeight() }
        setRoom((r) => (r && r.u === next.u && r.vh === next.vh ? r : next))
      })
    }
    on()
    addEventListener('resize', on)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', on)
    }
  }, [phone])
  return phone ? room : null
}

export const Story = memo(function Story({
  phone,
  motion,
  root,
  entering,
  beat,
  onWhere,
  onNext,
  onNight,
  onZone,
  hold,
}: {
  phone: boolean
  motion: boolean
  root: RefObject<HTMLElement | null>
  /** Coming in from the wheel: the title arrives (A3 → A4). */
  entering: boolean
  /** A link into the story (#believe-12): the beat to open at. */
  beat: number | null
  onWhere: (w: Where) => void
  /** Into the next story (Turn.tsx): `scrolled` when the page carried on into it. */
  onNext: (index: number, from: Pt | null) => void
  /** Phones: the night has risen under the wheel at the foot (D1), or gone back. */
  onNight: Night
  /** The page carrying on into the next story has reached the top of the screen (its colour), or left it. */
  onZone: (colour: string | null) => void
  /** Something stands over the page (the Menu, the opening): the reading waits. */
  hold: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLDivElement>(null)
  const outlineRef = useRef<SVGSVGElement>(null)
  const L = phone ? 'p' : 'd'
  const T = titleArt(L)
  // Phones: on a screen shorter than the board (Safari's bars), the title, I BELIEVE printed through his drawing with
  // its 09 and his line, shrinks as one about the picture's top right, to 0.7 at most (his drawing runs off the screen's
  // right edge, which must stay off it: no straight edge), so his line stands clear of the wheel's name at the foot, as
  // the other stories' spreads do (fit in Tale.tsx): the line's foot is 90 + 467 × fit.
  const room = useRoom(phone)
  const tfit = room ? Math.max(0.7, Math.min(1, (844 - lackOf(room.u, room.vh) - FOOT.name - 90) / 467)) : 1

  // The story reading itself (read.ts).
  const washRef = useRef<HTMLCanvasElement>(null)
  const reader = useRef<Reader | null>(null)
  const panelWork = useRef('')
  const [mode, setMode] = useState<Mode>('idle')
  const [low, setLow] = useState(false)
  const modeRef = useRef<Mode>('idle')
  // where the reading was, kept as the layout changes and between visits
  const place = useRef<{ id: string; on: boolean } | null>(null)
  const [left, setLeft] = useState<string | null>(null)
  const held = useRef(hold)

  // The title: his drawing printed through I BELIEVE, arriving along his wash from the left as the wheel comes in;
  // 09 drawn in outline on the song's beat, his line rising after it.
  useLayoutEffect(() => {
    const host = titleRef.current
    const el = ref.current
    if (!host || !el) return
    const come = entering && motion
    const tl = gsap.timeline({ paused: !come })
    const paths = outlineRef.current?.querySelectorAll('path') ?? []
    if (come) {
      gsap.set(paths, { strokeDashoffset: 1 })
      tl.call(() => void layerIn(host, T.src, T.arr, true, '', 2.6), [], 0.5)
      const p = audio.pulse()
      let at = 1.35
      if (p) {
        const step = p.beat * (p.beat < 0.45 ? 2 : 1)
        at = 1.1 + p.next
        while (at < 1.3) at += step
      }
      tl.call(() => audio.navNote(BELIEVE, 0.4), [], at)
      tl.to(paths, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut', stagger: 0.06 }, at)
      tl.play()
    } else {
      layerIn(host, T.src, T.arr, false)
      gsap.set(paths, { strokeDashoffset: 0 })
    }
    return () => {
      tl.kill()
      host.replaceChildren()
    }
    // the title arrives once, when the story opens (or the layout changes)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L])

  // Where the reader is: the block crossing 40 % of the screen's height.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const blocks = [...el.querySelectorAll<HTMLElement>('[data-b]')]
    let current = -1
    let shown = ''
    let away = true
    const show = (b: Block) => {
      const host = panelRef.current
      if (!host || phone) return
      if (!b.work) {
        if (!away) host.classList.add('is-away')
        away = true
        return
      }
      // being painted as its passage is read
      if (b.work === panelWork.current && host.childElementCount) shown = b.work
      if (b.work !== shown) {
        shown = panelWork.current = b.work
        const P = panel(b.work, 'd')
        layerIn(host, P.src, P.arr, motion, alt(b.work))
        // the next work, ready before it is needed
        const later = BLOCKS.slice(BLOCKS.indexOf(b) + 1).find((x) => x.work && x.work !== b.work)
        if (later) new Image().src = panel(later.work, 'd').src
      }
      if (away) host.classList.remove('is-away')
      away = false
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          const i = +(e.target as HTMLElement).dataset.b!
          if (i === current) continue
          current = i
          const b = BLOCKS[i]
          const w = whereOf(b)
          onWhere(w)
          setLow(w.sub.includes('\n'))
          show(b)
          // without motion the narrator reads the passage the visitor stops at; else the story reads itself
          root.current?.dispatchEvent(new CustomEvent('ed-where', { detail: { text: motion ? null : spoken(b) } }))
        }
      },
      { rootMargin: '-40% 0px -59% 0px' },
    )
    blocks.forEach((b) => io.observe(b))
    return () => {
      io.disconnect()
      root.current?.dispatchEvent(new CustomEvent('ed-where', { detail: { text: null } }))
    }
  }, [phone, motion, onWhere, root])

  // Each part arrives as it is reached: words rise, a section's number grows from Imbue's hairline to its Black on
  // the song's beat, a seal turns in; his works on phones arrive through their washes. Seals turn only near the screen.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const parts = [...el.querySelectorAll<HTMLElement | SVGElement>('[data-rv]')]
    const blots = [...el.querySelectorAll<HTMLElement>('.ed-blot')]
    if (motion) {
      for (const p of parts) {
        const kind = p.dataset.rv
        if (kind === 'num') gsap.set(p, { opacity: 0, fontWeight: 100 })
        else if (kind === 'seal') gsap.set(p, { opacity: 0, rotate: -18, scale: 0.97 })
        else gsap.set(p, { opacity: 0, y: 28 })
      }
    }
    const reveal = (p: HTMLElement | SVGElement) => {
      const kind = p.dataset.rv
      if (kind === 'num') {
        const b = audio.pulse()
        const wait = b ? (b.next < 0.12 ? b.next + b.beat : b.next) : 0.15
        gsap.to(p, { opacity: 1, duration: 0.5, delay: wait })
        gsap.to(p, { fontWeight: 900, duration: 1.5, ease: 'power2.inOut', delay: wait })
        window.setTimeout(() => audio.navNote(+(p.dataset.k ?? 0), 0.35), wait * 1000)
      } else if (kind === 'seal') gsap.to(p, { opacity: 1, rotate: 0, scale: 1, duration: 2.2, ease: 'power3.out' })
      else gsap.to(p, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', delay: +(p.dataset.d ?? 0) })
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          if (e.target.classList.contains('ed-blot')) {
            const fig = e.target as HTMLElement
            // while the story reads itself its works are painted by the voice (read.ts)
            if (modeRef.current === 'reading' || fig.dataset.read) continue
            io.unobserve(fig)
            fig.dataset.t = String(performance.now())
            const img = fig.querySelector('img')
            if (img) void arrive(fig, img, fig.dataset.arr!, motion)
          } else if (motion) {
            io.unobserve(e.target)
            reveal(e.target as HTMLElement)
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.12 },
    )
    if (motion) parts.forEach((p) => io.observe(p))
    blots.forEach((b) => io.observe(b))
    // the reading stopped: the works on the screen arrive as they do under the visitor's own scroll
    const look = () => blots.forEach((b) => (io.unobserve(b), !b.dataset.t && io.observe(b)))
    el.addEventListener('ed-look', look)
    const turning = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('is-turning', e.isIntersecting)), { rootMargin: '40% 0px 40% 0px' })
    if (motion) el.querySelectorAll('.ed-seal').forEach((s) => turning.observe(s))
    return () => {
      io.disconnect()
      turning.disconnect()
      el.removeEventListener('ed-look', look)
      gsap.killTweensOf(parts)
    }
  }, [motion, phone])

  // A link to a passage: open there, once the faces are in (so it stays where it is put).
  useEffect(() => {
    if (beat === null || beat <= 0) return
    const i = BLOCKS.reduce((best, b, j) => (b.step <= beat && b.kind !== 'title' && b.kind !== 'intro' ? j : best), 0)
    let on = true
    void fontsReady().then(() => {
      const target = on ? ref.current?.querySelector<HTMLElement>(`[data-b="${i}"]`) : null
      if (!target) return
      const r = target.getBoundingClientRect()
      scrollTo(0, scrollY + r.top + Math.min(r.height / 2, innerHeight * 0.2) - innerHeight * 0.4)
    })
    return () => {
      on = false
    }
    // only on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // It reads itself, from the title (or a link's passage), as soon as the title has come.
  useEffect(() => {
    const el = ref.current
    const canvas = washRef.current
    if (!motion || !el || !canvas) return
    let on = true
    let mine: Reader | null = null
    const at = performance.now()
    void import('./read').then(async (m) => {
      const lines = await m.linesOf('believe')
      if (!on || !lines) return
      const R = new m.Reader({
        story: el,
        canvas,
        lines,
        phone,
        work: (i) => {
          const b = BLOCKS[i]
          if (!b.blot || !b.work) return null
          const colour = b.work === 'inri'
          if (phone) {
            const fig = el.querySelector<HTMLElement>(`[data-b="${i}"] .ed-blot[data-arr]:not(.ed-verse-gold)`)
            const img = fig?.querySelector('img')
            // it stands already
            if (!fig || !img || fig.dataset.t || fig.dataset.read) return null
            fig.dataset.read = '1'
            img.style.opacity = '0'
            img.loading = 'eager'
            return { img, arr: fig.dataset.arr!, colour }
          }
          const host = panelRef.current
          if (!host || panelWork.current === b.work) return null
          panelWork.current = b.work
          for (const old of host.children) {
            old.classList.add('is-leaving')
            window.setTimeout(() => old.remove(), 700)
          }
          const P = panel(b.work, 'd')
          const layer = document.createElement('div')
          const img = new Image()
          img.alt = alt(b.work)
          img.style.opacity = '0'
          img.src = P.src
          layer.append(img)
          host.append(layer)
          host.classList.remove('is-away')
          return { img, arr: P.arr, colour }
        },
        onMode: (now) => {
          modeRef.current = now
          setMode(now)
          if (place.current) place.current.on = now === 'reading'
          if (now !== 'reading') el.dispatchEvent(new Event('ed-look'))
          if (now === 'done') keepPlace(null)
        },
        onLine: (id, b) => {
          place.current = { id, on: true }
          if (BLOCKS[b].k < 0) return
          keepPlace(id)
          setLeft(null)
        },
      })
      mine = reader.current = R
      if (import.meta.env.DEV || new URLSearchParams(location.search).has('qa')) (window as unknown as { __reader?: Reader }).__reader = R
      const was = place.current
      if (was) {
        // the layout changed under it
        const i = R.lineOf(was.id)
        if (was.on && !held.current) void R.start(i, 0, 0.4)
        else R.ready(i)
        return
      }
      const link = beat ? R.lineAt(BLOCKS.reduce((best, b, j) => (b.step <= beat && b.k >= 0 ? j : best), 0)) : 0
      if (!beat) {
        const id = keptPlace()
        const i = id ? R.lineOf(id) : -1
        if (i > 0) setLeft(id)
      }
      const wait = Math.max(0, (beat ? 1.4 : 1.7) - (performance.now() - at) / 1000)
      if (held.current) R.ready(link, true)
      else void R.start(link, 0, wait)
    })
    return () => {
      on = false
      mine?.end()
      if (reader.current === mine) reader.current = null
      modeRef.current = 'idle'
    }
    // as the story opens, or its layout changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motion, phone])

  // The Menu over the page, or a hidden tab: it waits, and goes on by itself after.
  useEffect(() => {
    held.current = hold
    const R = reader.current
    if (!R) return
    if (hold) R.hold()
    else R.release()
  }, [hold])
  useEffect(() => {
    const on = () => (document.hidden ? reader.current?.hold() : !held.current && reader.current?.release())
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])

  // Each headline as large as its longest word allows.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let on = true
    const fit = () => {
      for (const h of on ? el.querySelectorAll<HTMLElement>('.ed-hd') : []) {
        h.style.fontSize = ''
        const over = h.scrollWidth / h.clientWidth
        if (over > 1.001) h.style.fontSize = `calc(${getComputedStyle(h).fontSize} * ${(0.995 / over).toFixed(4)})`
      }
    }
    void fontsReady().then(fit)
    let W = innerWidth
    const size = () => {
      if (innerWidth === W) return
      W = innerWidth
      fit()
    }
    addEventListener('resize', size)
    return () => {
      on = false
      removeEventListener('resize', size)
    }
  }, [phone])

  const goOn = () => (mode === 'reading' ? reader.current?.pause() : reader.current?.resume())
  const O = phone ? outlineFigures(STORIES[BELIEVE].n, 20, 92, 96) : outlineFigures(STORIES[BELIEVE].n, 376, 108, 128)

  return (
    <article
      ref={ref}
      className="ed-story is-read"
      aria-labelledby="ed-story-title"
      style={room ? ({ '--lack': `${lackOf(room.u, room.vh)}` } as CSSProperties) : undefined}
      onClick={(e) => {
        // a tap on a passage: from there (never as words are being chosen, nor on a link)
        const t = e.target as Element
        if (e.detail > 1 || t.closest('button, a') || String(getSelection() ?? '')) return
        reader.current?.tap(t)
      }}
    >
      {motion && <canvas ref={washRef} className="ed-wash" aria-hidden="true" />}
      {motion &&
        (mode === 'reading' || mode === 'paused') &&
        ref.current &&
        createPortal(
          <button type="button" className={`ed-lab ed-say${low ? ' is-low' : ''}`} onClick={goOn}>
            <svg viewBox="0 0 11 12" aria-hidden="true">
              <path d={mode === 'reading' ? 'M1 0H4V12H1ZM7 0H10V12H7Z' : 'M1 0L11 6L1 12Z'} />
            </svg>
            {mode === 'reading' ? 'Pause' : 'Read on'}
          </button>,
          ref.current.closest('.ed')!,
        )}
      {!phone && <div ref={panelRef} className="ed-panel is-away" aria-hidden="true" />}

      {/* A4: the title */}
      <header className="ed-title" data-b={0} style={phone ? ({ '--tfit': tfit } as CSSProperties) : undefined}>
        <div ref={titleRef} className="ed-title-art" role="img" aria-label="I BELIEVE, his drawing printed through the letters" />
        <svg ref={outlineRef} className="ed-title-n" viewBox={phone ? '0 0 390 844' : '0 0 1440 900'} aria-hidden="true">
          {O.digits.map((d, i) => (
            <g key={i} transform={`translate(${d.x} ${d.y}) scale(${d.k})`} strokeWidth={(phone ? 1.3 : 1.5) / d.k}>
              {d.paths.map((p, j) => (
                <path key={j} d={p} pathLength={1} />
              ))}
            </g>
          ))}
        </svg>
        <h2 id="ed-story-title" className="sr-only" tabIndex={-1}>
          {STORIES[BELIEVE].n} {CHAPTER_IV.title}
        </h2>
        <span data-say="title" />
        <p className="ed-title-sub" data-say="sub">
          {CHAPTER_IV.subtitle}
        </p>
        {motion && left && (
          <button type="button" className="ed-lab ed-left" onClick={() => void reader.current?.start(reader.current.lineOf(left))}>
            Read on from {S[+left.slice(1).split('.')[0]].number}
          </button>
        )}
      </header>

      <section className="ed-intro" data-b={1} data-stop="middle">
        <p data-say="intro">{typeset(CHAPTER_IV.intro)}</p>
        <span className="ed-lab" data-rv="rise" data-d="0.15">
          Scripture in the King James Version, as he quotes it
        </span>
      </section>

      {S.map((s, k) => {
        const cite = firstCite(k)
        return (
          <section key={s.id} className="ed-sec" aria-labelledby={`ed-${s.id}`}>
            {BLOCKS.map((b, i) => {
              if (b.k !== k) return null
              if (b.kind === 'open')
                return (
                  <div key={i} className="ed-open" data-b={i}>
                    {cite && (
                      <div className="ed-open-seal" data-rv="seal">
                        <Seal id={`ed-s${k}`} R={phone ? 160 : 330} cite={cite} />
                      </div>
                    )}
                    <svg className="ed-open-n" viewBox={phone ? '-160 -160 320 320' : '-330 -330 660 660'} aria-hidden="true">
                      <text data-rv="num" data-k={k} textAnchor="middle" x="0" y={phone ? 60.6 : 125} fontSize={phone ? 168 : 346.7} letterSpacing={phone ? 2 : 4}>
                        {s.number}
                      </text>
                    </svg>
                    <div className="ed-open-col">
                      <h3 id={`ed-${s.id}`} className="ed-h4 ed-kick">
                        <span className="sr-only">{s.number}. </span>
                        <span data-say={`t${k}`}>{s.title}</span>
                      </h3>
                      {s.heading && (
                        <p className="ed-hd" data-say={`h${k}`} data-head="">
                          {typeset(s.heading)}
                        </p>
                      )}
                    </div>
                  </div>
                )
              if (b.kind === 'pass')
                return (
                  <div key={i} className={`ed-pass${b.large ? ' is-large' : ''}${b.blot ? ' has-art' : ''}`} data-b={i}>
                    {phone && b.blot && <Blot work={b.blot} motion={motion} />}
                    <p className="ed-h4 ed-kick" aria-hidden="true">
                      {s.number} · {s.title}
                    </p>
                    <span className="sr-only">
                      Passage {b.p + 1} of {s.passages.length}
                    </span>
                    <div className={`ed-words${b.litany ? ' is-litany' : ''}`} data-say={`p${k}.${b.p}`}>
                      {b.paras.map((x) => (
                        <p key={x} className={x === 0 ? 'is-lead' : undefined}>
                          {typeset(s.paragraphs[x])}
                        </p>
                      ))}
                    </div>
                  </div>
                )
              if (b.kind === 'verse') {
                const verse = b.paras.slice(0, -1).map((x) => s.paragraphs[x])
                const len = verse.join(' ').length
                return (
                  <div key={i} className={`ed-verse-block is-${b.variant}`} data-b={i}>
                    {phone && b.blot && <Blot work={b.blot} motion={motion} />}
                    <blockquote className={`ed-verse${len > 170 ? ' is-longer' : len > 60 ? ' is-long' : ''}`} data-say={`p${k}.${b.p}`}>
                      {verse.map((v, j) => (
                        <p key={j}>{typeset(v)}</p>
                      ))}
                      <cite className="cite">{b.cite}</cite>
                    </blockquote>
                    <div className="ed-verse-art" data-rv="seal" data-last={b.variant === 'beside' ? undefined : ''}>
                      <Seal id={`ed-v${i}`} R={phone ? 160 : 310} cite={b.cite!} />
                      {b.variant !== 'beside' && <Gold motion={motion} />}
                    </div>
                  </div>
                )
              }
              return null
            })}
            {k === LAST && <End phone={phone} motion={motion} onNext={onNext} onNight={onNight} />}
          </section>
        )
      })}
      <Carry phone={phone} from={BELIEVE} onNext={onNext} onZone={onZone} />
    </article>
  )
})

/** His work arriving below a passage on phones, its edges his washes. */
export function Blot({ work, motion }: { work: string; motion: boolean }) {
  const P = panel(work, 'p')
  return (
    <figure className="ed-blot" data-arr={P.arr}>
      <img src={P.src} alt={alt(work)} loading="lazy" decoding="async" style={motion ? { opacity: 0 } : undefined} />
    </figure>
  )
}

/** His wax seal pressed into the paper in gold, at the heart of the engraved seal (1 John 4:19). */
function Gold({ motion }: { motion: boolean }) {
  return (
    <figure className="ed-verse-gold" data-arr={SEAL_GOLD.arr} ref={(el) => void (el && motion && el.classList.add('ed-blot'))}>
      <img src={SEAL_GOLD.src} alt={alt('n51')} loading="lazy" decoding="async" style={motion ? { opacity: 0 } : undefined} />
    </figure>
  )
}

/** D1: his declaration read, Hebrews 13:8 held, and the next story's night rising from the foot of the page into it
 * (Turn.tsx; on phones the wheel stands in it, in cream). */
function End({
  phone,
  motion,
  onNext,
  onNight,
}: {
  phone: boolean
  motion: boolean
  onNext: (index: number, from: Pt | null) => void
  onNight: Night
}) {
  const lit = BLOCKS.findIndex((b) => b.kind === 'litany')
  const close = BLOCKS.findIndex((b) => b.kind === 'close')
  const s = S[LAST]
  const L = BLOCKS[lit]
  const C = BLOCKS[close]
  return (
    <div className="ed-end" data-scene="">
      <div className="ed-litany" data-b={lit} data-say={`p${LAST}.${L.p}`}>
        {L.paras.map((x) => (
          <p key={x}>{typeset(s.paragraphs[x])}</p>
        ))}
      </div>
      <blockquote className="ed-end-verse" data-b={close} data-say={`p${LAST}.${C.p}`}>
        {C.paras.slice(0, -1).map((x) => (
          <p key={x}>{typeset(s.paragraphs[x])}</p>
        ))}
        <cite className="cite">{C.cite}</cite>
      </blockquote>
      <Rise phone={phone} motion={motion} from={BELIEVE} onNext={onNext} onNight={onNight} />
    </div>
  )
}
