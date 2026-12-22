/**
 * A story that reads itself, as its page holds it (Story.tsx: I believe; Tale.tsx: the other eleven): the reader
 * (read.ts, fetched as the story opens), its canvas under the words, Pause / Read on beside the wheel, the place a
 * visitor stopped at (kept in the browser, never sent), the Menu or a hidden tab holding it, and each headline as large
 * as its longest line allows.
 */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { fontsReady } from './type'
import type { Mode, Reader, ReaderOptions } from './read'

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
    /** The button stands lower by so many lines: the wheel's name, or what stands under it, has two. */
    low: number
  } & Pick<ReaderOptions, 'work' | 'ink' | 'onSay' | 'onWord' | 'stays'>,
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

  // It reads itself, from the title (or a link's passage), as soon as the title has come.
  useEffect(() => {
    const el = ref.current
    const canvas = washRef.current
    if (!motion || !el || !canvas) return
    let on = true
    let mine: Reader | null = null
    const at = performance.now()
    const keep = kept(story)
    void import('./read').then(async (m) => {
      const lines = await m.linesOf(story)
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
        stays: (b) => now.current.stays?.(b) ?? false,
        onMode: (mode) => {
          modeRef.current = mode
          setMode(mode)
          if (place.current) place.current.on = mode === 'reading'
          if (mode !== 'reading') el.dispatchEvent(new Event('ed-look'))
          if (mode === 'done') keep.set(null)
        },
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
        else R.ready(i)
        return
      }
      const link = now.current.link
      if (link === null) {
        const id = keep.get()
        if (id && R.lineOf(id) > 0) setLeft(id)
      }
      const first = link === null ? 0 : Math.max(0, R.lineAt(link))
      const wait = Math.max(0, (link === null ? 1.7 : 1.4) - (performance.now() - at) / 1000)
      if (held.current) R.ready(first, true)
      else void R.start(first, 0, wait)
    })
    return () => {
      on = false
      mine?.end()
      if (reader.current === mine) reader.current = null
      modeRef.current = 'idle'
    }
  }, [motion, phone, story, ref])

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
  }, [phone, ref])

  const goOn = () => (mode === 'reading' ? reader.current?.pause() : reader.current?.resume())
  return {
    mode,
    modeRef,
    left,
    readLeft: () => left && void reader.current?.start(reader.current.lineOf(left)),
    tap: (t, count) => {
      // something of the page's own to use (an exhibit, a link): the page is the visitor's
      if (t.closest('.ed-ex button, .ed-ex a, .ed-ex input, .ed-ex label, .ed-ex [role="tab"]')) return void reader.current?.yield()
      // a tap on a passage: from there (never as words are being chosen, nor on a link)
      if (count > 1 || t.closest('button, a') || String(getSelection() ?? '')) return
      reader.current?.tap(t)
    },
    canvas: motion && <canvas ref={washRef} className="ed-wash" aria-hidden="true" />,
    button:
      motion &&
      (mode === 'reading' || mode === 'paused') &&
      ref.current &&
      createPortal(
        <button type="button" className={`ed-lab ed-say${low ? ` is-low${low}` : ''}`} onClick={goOn}>
          <svg viewBox="0 0 11 12" aria-hidden="true">
            <path d={mode === 'reading' ? 'M1 0H4V12H1ZM7 0H10V12H7Z' : 'M1 0L11 6L1 12Z'} />
          </svg>
          {mode === 'reading' ? 'Pause' : 'Read on'}
        </button>,
        ref.current.closest('.ed')!,
      ),
  }
}
