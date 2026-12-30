/**
 * A story that reads itself, as its page holds it (Story.tsx: I believe; Tale.tsx: the other eleven): the reader
 * (read.ts, fetched as the story opens), its canvas under the words, Pause / Play beside the wheel (only Pause ever
 * waits for a tap: a hand on the page holds the story while it is there), the next story after its end, the place a
 * visitor stopped at (kept in the browser, never sent), the Menu or a hidden tab holding it, and each headline as large
 * as its longest line allows.
 */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { fontsReady } from './type'
import type { Mode, Reader, ReaderOptions } from './read'

/** Seconds the page stays the visitor's after a control of it was used (an exhibit, the newsletter's line). */
const USED = 10

type Kept = { get: () => string | null; set: (id: string | null) => void }
const kept = (story: string): Kept => {
  const key = `becoming.read.${story}`
  return {
    get: () => {
      try {
        return localStorage.getItem(key)
      } catch {
        return null
      }
    },
    set: (id) => {
      try {
        if (id) localStorage.setItem(key, id)
        else localStorage.removeItem(key)
      } catch {
        /* private mode */
      }
    },
  }
}

export interface Reading {
  mode: Mode
  modeRef: RefObject<Mode>
  /** The line a visitor who came back had stopped at. */
  left: string | null
  readLeft: () => void
  /** Something on the page is in the visitor's hands (the newsletter's line): the page is theirs. */
  theirs: () => void
  /** A tap on the page. */
  tap: (target: Element, count: number) => void
  canvas: React.ReactNode
  button: React.ReactNode
}

export function useReading(
  o: {
    /** The story, as its lines are named (content/read-along/<story>.json). */
    story: string
    ref: RefObject<HTMLElement | null>
    phone: boolean
    motion: boolean
    /** Something stands over the page (the Menu, the opening): the reading waits. */
    hold: boolean
    /** The part a link into the story opens at; null for its title. */
    link: number | null
    /** Whether a place in part b is worth coming back to (not the title). */
    keeps: (b: number) => boolean
    /** Read to its end, it goes on into the next story by itself (all but the last). */
    goesOn: boolean
    /** The button stands lower by so many lines: the wheel's name, or what stands under it, has two. */
    low: number
  } & Pick<ReaderOptions, 'work' | 'ink' | 'ahead' | 'onSay' | 'onWord' | 'stays'>,
): Reading {
  const { story, ref, phone, motion, hold, low } = o
  const now = useRef(o)
  useLayoutEffect(() => {
    now.current = o
  })
  const washRef = useRef<HTMLCanvasElement>(null)
  const reader = useRef<Reader | null>(null)
  const [mode, setMode] = useState<Mode>('idle')
  const modeRef = useRef<Mode>('idle')
  // where the reading was, kept as the layout changes and between visits
  const place = useRef<{ id: string; on: boolean } | null>(null)
  const [left, setLeft] = useState<string | null>(null)
  const held = useRef(hold)
  /** Each headline sized to its line (below). */
  const fit = useRef(() => {})

  // It reads itself, from the title (or a link's passage), as soon as the title has come.
  useEffect(() => {
    const el = ref.current
    const canvas = washRef.current
    if (!motion || !el || !canvas) return
    let on = true
    let mine: Reader | null = null
    const at = performance.now()
    const keep = kept(story)
    // a slow connection: the visitor may have the page already when the voice's lines arrive, and it stays theirs
    let from: number | null = null
    const mark = () => void (from ??= scrollY)
    addEventListener('wheel', mark, { passive: true })
    addEventListener('touchstart', mark, { passive: true })
    const unmark = () => {
      removeEventListener('wheel', mark)
      removeEventListener('touchstart', mark)
    }
    void import('./read').then(async (m) => {
      const [lines] = await Promise.all([m.linesOf(story), fontsReady()])
      unmark()
      if (!on || !lines) return
      const R = new m.Reader({
        story: el,
        canvas,
        lines,
        phone,
        work: (b) => now.current.work(b),
        ink: (b) => now.current.ink?.(b) ?? m.AMBER,
        onSay: (id, b, k) => now.current.onSay?.(id, b, k),
        onWord: (b) => now.current.onWord?.(b),
        ahead: (b) => now.current.ahead?.(b),
        onSize: () => fit.current(),
        stays: (b) => now.current.stays?.(b) ?? false,
        onMode: (mode) => {
          modeRef.current = mode
          setMode(mode)
          if (place.current) place.current.on = mode === 'reading' || mode === 'yours'
          if (mode !== 'reading') el.dispatchEvent(new Event('ed-look'))
          if (mode === 'done') keep.set(null)
        },
        // as Next does, its name's colour spreading from it (Turn.tsx)
        onEnd: () => now.current.goesOn && el.querySelector<HTMLButtonElement>('.ed-next')?.click(),
        onLine: (id, b) => {
          place.current = { id, on: true }
          if (!now.current.keeps(b)) return
          keep.set(id)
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
        else R.ready(i, was.on ? 'held' : 'paused')
        return
      }
      const link = now.current.link
      if (link === null) {
        const id = keep.get()
        if (id && R.lineOf(id) > 0) setLeft(id)
      }
      const first = link === null ? 0 : Math.max(0, R.lineAt(link))
      const wait = Math.max(0, (link === null ? 1.7 : 1.4) - (performance.now() - at) / 1000)
      const theirs = link === null ? scrollY > 40 : from !== null && Math.abs(scrollY - from) > 40
      if (held.current) R.ready(first, 'held')
      else if (theirs) R.ready(first, 'yours')
      else void R.start(first, 0, wait)
    })
    return () => {
      on = false
      unmark()
      mine?.end()
      if (reader.current === mine) reader.current = null
      // its lines stand whole again: their headlines are sized again
      if (el.isConnected) fit.current()
      modeRef.current = 'idle'
    }
  }, [motion, phone, story, ref])

  // The page is on its way to another story, or home (Edition.tsx): the reading stops at once. Chosen again from the Menu,
  // the story is read again from its title.
  useEffect(() => {
    const going = () => reader.current?.leave()
    const again = (e: Event) => {
      const R = reader.current
      if (!R) return
      e.preventDefault()
      R.leave()
      void R.start(0, 0, 0.6)
    }
    addEventListener('ed-going', going)
    addEventListener('ed-again', again)
    return () => {
      removeEventListener('ed-going', going)
      removeEventListener('ed-again', again)
    }
  }, [])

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

  // Each headline as large as its longest word (or line of his) allows.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let on = true
    fit.current = () => {
      for (const h of on ? el.querySelectorAll<HTMLElement>('.ed-hd') : []) {
        h.style.fontSize = ''
        const over = h.scrollWidth / h.clientWidth
        if (over > 1.001) h.style.fontSize = `calc(${getComputedStyle(h).fontSize} * ${(0.995 / over).toFixed(4)})`
      }
    }
    void fontsReady().then(() => {
      if (!on) return
      fit.current()
      // the headings' face came later than the page would wait for it
      if (!document.fonts.check('900 100px Imbue')) void document.fonts.load('900 100px Imbue').then(() => on && !el.querySelector('.ws') && fit.current())
    })
    // the reader sizes them as it takes its lines up again (onSize); without one, here, once the page's scale has changed
    // (Edition.tsx writes --u a frame after the resize)
    let raf = 0
    const size = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => (raf = requestAnimationFrame(() => !reader.current && fit.current())))
    }
    addEventListener('resize', size)
    return () => {
      on = false
      cancelAnimationFrame(raf)
      removeEventListener('resize', size)
    }
  }, [phone, ref])

  const going = mode === 'reading' || mode === 'yours'
  const goOn = () => (going ? reader.current?.pause() : reader.current?.resume())
  return {
    mode,
    modeRef,
    left,
    readLeft: () => left && void reader.current?.start(reader.current.lineOf(left)),
    theirs: () => void reader.current?.yield(USED),
    tap: (t, count) => {
      if (t.closest('.nl')) return
      // something of the page's own to use (an exhibit, a link): the page is the visitor's
      if (t.closest('.ed-ex button, .ed-ex a, .ed-ex input, .ed-ex label, .ed-ex [role="tab"]')) return void reader.current?.yield(USED)
      // his designs answer the hand while the story reads on; the estimator's own controls take the page
      if (t.closest('.ed-ui, .ed-ui-title')) return t.closest('.ed-ui-aps button') ? void reader.current?.yield(USED) : undefined
      // a tap on a passage: from there (never as words are being chosen, nor on a link)
      if (count > 1 || t.closest('button, a') || String(getSelection() ?? '')) return
      reader.current?.tap(t)
    },
    canvas: motion && <canvas key={phone ? 'p' : 'd'} ref={washRef} className="ed-wash" aria-hidden="true" />,
    button:
      motion &&
      (going || mode === 'paused') &&
      ref.current &&
      createPortal(
        <button type="button" className={`ed-lab ed-say${low ? ` is-low${low}` : ''}`} onClick={goOn}>
          <svg viewBox="0 0 11 12" aria-hidden="true">
            <path d={going ? 'M1 0H4V12H1ZM7 0H10V12H7Z' : 'M1 0L11 6L1 12Z'} />
          </svg>
          {going ? 'Pause' : 'Play'}
        </button>,
        ref.current.closest('.ed')!,
      ),
  }
}
