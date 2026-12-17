/**
 * The guide (the artist, 2026-12-11: "a little interesting bot helper that
 * helps guides the user through the stories. something very unique and very
 * intuitive"). A drop of living ink at the frame's edge: it takes each
 * chapter's colour, breathes with the music, its eyes follow the visitor's
 * pointer and look up when a new passage arrives, and it hums the chapter's
 * note (audio.navNote) when touched. Opened, it is a quiet companion: where
 * the visitor is, the chapter's own hint (CHAPTERS[].interaction), back and
 * next, somewhere not yet seen, the trail of chapters seen so far, and the
 * navigation. It says nothing of its own: every word comes from the site's
 * chapter names and hints. Nothing is sent anywhere; no AI service is behind
 * it. If the visitor rests on a passage, it offers the chapter's hint once.
 * Reduced motion: still, no eye travel, no breathing.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from 'react'
import { CHAPTERS } from './content/story'
import { director, go, next, on, prev } from './director/director'
import { audio } from './audio/engine'
import { SEEN_KEY } from './content/studio'

const IDLE = 14000 // ms of stillness on a passage before the guide offers its hint
const SEEN = SEEN_KEY

const loadSeen = () => {
  try {
    return new Set<number>(JSON.parse(localStorage.getItem(SEEN) || '[]'))
  } catch {
    return new Set<number>()
  }
}

type Props = {
  active: boolean
  motion: boolean
  soundOn: boolean
  /** The world or scene within the chapter, where it has one. */
  place?: string
  openNav: () => void
  /** Over the navigation: the guide speaks of the ring, not of a chapter. */
  atNav?: boolean
  /** On the opening film (phones lift it clear of Skip film). */
  atFilm?: boolean
  /** The colour of the story on screen (content/tone.ts); else the chapter's accent. */
  tone?: string | null
  /** In the editorial edition: where the reader is (editorial.ts 'ed-where'), and how to move through the page. */
  editorial?: Editorial
}

export type Editorial = {
  to: number
  /** "Passage 3 of 7", when a scene is being read. */
  step?: string
  go: (i: number) => void
  back: () => void
  next: () => void
  exhibition?: () => void
}

/** The editorial edition's one instruction: how its reading works. */
const READ_HINT = 'Scroll to read. Each passage glides in, holds in the middle while you read it, then moves on.'

export function Guide({ active, motion, soundOn, place, openNav, atNav = false, atFilm = false, tone = null, editorial }: Props) {
  const [open, setOpen] = useState(false)
  const [offer, setOffer] = useState(false)
  const [seen, setSeen] = useState(loadSeen)
  const [peek, setPeek] = useState<number | null>(null)
  const [making, setMaking] = useState(false)
  const body = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()
  const ed = !!editorial
  const to = editorial ? editorial.to : director.to
  const beat = editorial ? 0 : director.beat
  const c = CHAPTERS[to]
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
  // The navigation's own instructions, in words (its foot line: scroll ▸ rotate, click ▸ lock, ↵ ▸ enter).
  const hint = editorial ? READ_HINT : atNav ? (touch ? 'Turn the ring, tap a chapter to lock it, then Enter.' : 'Scroll to turn the ring, click a chapter to lock it, then Enter. Keys 1–9 jump.') : c.interaction
  const beats = c.beats ?? 1
  const unseen = CHAPTERS.map((_, i) => i).filter((i) => i > 0 && !seen.has(i))
  const nextNew = unseen.find((i) => i > to) ?? unseen[0]

  // The chapters seen, remembered in this browser only.
  useEffect(() => {
    const mark = () =>
      setSeen((s) => {
        if (s.has(director.to)) return s
        const n = new Set(s).add(director.to)
        try {
          localStorage.setItem(SEEN, JSON.stringify([...n]))
        } catch {
          /* private mode */
        }
        return n
      })
    if (ed) return
    mark()
    return on('arrive', mark)
  }, [ed])
  useEffect(() => {
    if (!ed || to === 0) return
    setSeen((s) => {
      if (s.has(to)) return s
      const n = new Set(s).add(to)
      try {
        localStorage.setItem(SEEN, JSON.stringify([...n]))
      } catch {
        /* private mode */
      }
      return n
    })
  }, [ed, to])
  // In the editorial edition the eyes look up at each new passage.
  const lookUpAt = useRef(0)
  const step = editorial?.step
  useEffect(() => {
    if (step) lookUpAt.current = performance.now() + 1400
  }, [step])

  // The eye drifts slowly toward the pointer; the seed breathes, slowly, with the music.
  useEffect(() => {
    const el = body.current
    if (!el || !active) return
    if (!motion) {
      el.style.setProperty('--ex', '0')
      el.style.setProperty('--ey', '0')
      el.style.setProperty('--lvl', '0')
      return
    }
    let px = innerWidth / 2
    let py = innerHeight / 2
    let ex = 0
    let ey = 0
    let lvl = 0
    let raf = 0
    const move = (e: PointerEvent) => ((px = e.clientX), (py = e.clientY))
    const offBeat = on('beat', () => (lookUpAt.current = performance.now() + 1400))
    const offArrive = on('arrive', () => (lookUpAt.current = performance.now() + 1400))
    const tick = () => {
      const r = el.getBoundingClientRect()
      let tx = px - (r.left + r.width / 2)
      let ty = py - (r.top + r.height / 2)
      if (performance.now() < lookUpAt.current) {
        // looking up at the words
        tx = -60
        ty = -100
      }
      const d = Math.hypot(tx, ty) || 1
      const k = Math.min(1, d / 220)
      // Slow, unhurried easing: it drifts toward what it looks at (the artist: "calm and peaceful").
      ex += ((tx / d) * k - ex) * 0.035
      ey += ((ty / d) * k - ey) * 0.035
      lvl += (Math.min(1, audio.levels.rms * 3) - lvl) * 0.03
      el.style.setProperty('--ex', ex.toFixed(3))
      el.style.setProperty('--ey', ey.toFixed(3))
      el.style.setProperty('--lvl', lvl.toFixed(3))
      raf = requestAnimationFrame(tick)
    }
    addEventListener('pointermove', move, { passive: true })
    raf = requestAnimationFrame(tick)
    return () => (cancelAnimationFrame(raf), removeEventListener('pointermove', move), offBeat(), offArrive())
  }, [active, motion])

  // The first time it appears in this browser, it introduces itself once.
  const [hello, setHello] = useState(false)
  useEffect(() => {
    if (!active || atNav) return // over the navigation it would cover Enter
    try {
      if (localStorage.getItem('becoming.guide')) return
    } catch {
      return
    }
    const t = window.setTimeout(() => {
      setHello(true)
      try {
        localStorage.setItem('becoming.guide', '1')
      } catch {
        /* private mode */
      }
    }, 2500)
    const off = window.setTimeout(() => setHello(false), 11000)
    return () => (clearTimeout(t), clearTimeout(off), setHello(false))
  }, [active, atNav])

  // Resting on a passage: offer the chapter's hint, once per passage.
  useEffect(() => {
    setOffer(false)
    if (!active || open || !hint) return
    let t = 0
    const arm = () => {
      clearTimeout(t)
      setOffer(false)
      t = window.setTimeout(() => setOffer(true), IDLE)
    }
    arm()
    const evs = ['wheel', 'keydown', 'touchstart', ...(ed ? (['scroll'] as const) : [])] as const
    evs.forEach((e) => addEventListener(e, arm, { passive: true }))
    return () => (clearTimeout(t), evs.forEach((e) => removeEventListener(e, arm)))
  }, [active, open, to, beat, hint, ed])

  // Escape closes and returns to the drop; the panel closes when the guide hides.
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation() // the navigation's Escape begins the story; here it only closes the guide
      setOpen(false)
      body.current?.focus()
    }
    addEventListener('keydown', key, true)
    return () => removeEventListener('keydown', key, true)
  }, [open])
  useEffect(() => {
    if (!active) setOpen(false)
  }, [active])

  const hum = () => soundOn && audio.navNote(to, 0.4)
  const toggle = () => {
    hum()
    setOffer(false)
    setHello(false)
    setOpen((o) => !o)
  }
  const goTo = (i: number) => {
    setOpen(false)
    if (editorial) editorial.go(i)
    else go(i)
  }

  // Over the navigation, while the guide's voice speaks (GuideVoice.tsx): the emblem glows and her voice goes out
  // from it in rings (mockup 3, approved). Held over her breath between the welcome's lines (0.75 s), so its light
  // does not go out and come back; it eases in and out (App.css).
  const sayingNow = useSyncExternalStore(audio.subscribe, () => audio.saying) && atNav
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (sayingNow) {
      setHeld(true)
      return
    }
    const t = window.setTimeout(() => setHeld(false), 900)
    return () => clearTimeout(t)
  }, [sayingNow])
  const saying = held && atNav
  const style = { '--g': atNav ? '#f2a93b' : (tone ?? c.palette.accent) } as CSSProperties
  const where = editorial ? (editorial.step ?? null) : beats > 1 ? `Passage ${beat + 1} of ${beats}` : null
  const following = CHAPTERS[to + 1]

  return (
    <div className={`guide${atNav ? ' is-nav' : atFilm ? ' is-film' : ''}${active ? ' is-on' : ''}${open ? ' is-open' : ''}${motion ? '' : ' is-still'}${saying ? ' is-saying' : ''}`} style={style} data-own-keys="" aria-hidden={active ? undefined : true} inert={active ? undefined : true}>
      {hello && !open && !offer && (
        <button className="guide-offer" onClick={toggle} tabIndex={-1} aria-hidden="true">
          I’m your guide. Tap me any time.
        </button>
      )}
      {offer && !open && (
        <button className="guide-offer" onClick={toggle} tabIndex={-1} aria-hidden="true">
          {hint}
        </button>
      )}
      {open && (
        <div className="guide-panel" ref={panel} id={id} role="region" aria-label="Guide">
          <p className="guide-where">{atNav ? 'The navigation' : <><span>{String(to).padStart(2, '0')}</span> {c.nav}</>}</p>
          {!atNav && place && <p className="guide-place">{place}</p>}
          {!atNav && where && <p className="guide-step">{where}</p>}
          {hint && <p className="guide-hint">{hint}</p>}
          {!atNav && <div className="guide-row">
            <button onClick={() => (editorial ? editorial.back() : prev())} disabled={editorial ? to <= 1 && !step : to === 0 && beat === 0}>
              <span aria-hidden="true">↑</span> Back
            </button>
            <button onClick={() => (editorial ? editorial.next() : next())} disabled={!editorial && to === CHAPTERS.length - 1 && beat >= beats - 1}>
              Next <span aria-hidden="true">↓</span>
            </button>
          </div>}
          {nextNew !== undefined && (
            <button className="guide-new" onClick={() => goTo(nextNew)}>
              Somewhere new: {CHAPTERS[nextNew].nav} <span aria-hidden="true">→</span>
            </button>
          )}
          {nextNew === undefined && following && (
            <button className="guide-new" onClick={() => goTo(to + 1)}>
              Next chapter: {following.nav} <span aria-hidden="true">→</span>
            </button>
          )}
          <nav className="guide-trail" aria-label="Chapters seen">
            {CHAPTERS.map((ch, i) =>
              i === 0 ? null : (
                <button
                  key={ch.id}
                  className={`${seen.has(i) ? 'is-seen' : ''}${i === to ? ' is-here' : ''}`}
                  style={{ '--c': ch.palette.accent } as CSSProperties}
                  aria-current={i === to ? 'location' : undefined}
                  aria-label={`${ch.nav}${seen.has(i) ? ', seen' : ', not yet seen'}`}
                  title={ch.nav}
                  onClick={() => goTo(i)}
                  onPointerEnter={() => setPeek(i)}
                  onPointerLeave={() => setPeek(null)}
                  onFocus={() => setPeek(i)}
                  onBlur={() => setPeek(null)}
                >
                  <i />
                </button>
              ),
            )}
          </nav>
          <p className="guide-count" aria-hidden={peek !== null ? true : undefined}>
            {peek !== null ? `${String(peek).padStart(2, '0')} ${CHAPTERS[peek].nav}${seen.has(peek) ? ' · seen' : ''}` : seen.size > 1 ? `${[...seen].filter((i) => i > 0).length} of ${CHAPTERS.length - 1} chapters seen` : 'The story begins'}
          </p>
          {[...seen].filter((i) => i > 0).length >= 2 && (
            <button
              className="guide-nav"
              disabled={making}
              onClick={async () => {
                setMaking(true)
                try {
                  await (await import('./journey')).keepJourney()
                } finally {
                  setMaking(false)
                }
              }}
            >
              {making ? 'Making your journey…' : 'Keep your journey ↓'}
            </button>
          )}
          {!atNav && !editorial && (
            <button className="guide-nav" onClick={() => (setOpen(false), openNav())}>
              The navigation
            </button>
          )}
          {editorial?.exhibition && (
            <button className="guide-nav" onClick={() => (setOpen(false), editorial.exhibition?.())}>
              The exhibition
            </button>
          )}
        </div>
      )}
      <button ref={body} className="guide-drop" onClick={toggle} onPointerEnter={hum} aria-expanded={open} aria-controls={open ? id : undefined} aria-label={open ? 'Close the guide' : 'Guide'}>
        <span className="guide-label" aria-hidden="true">
          Guide
        </span>
        <span className="guide-ink" aria-hidden="true">
          <Emblem />
        </span>
        {atNav && (
          <span className="guide-voiced" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </button>
    </div>
  )
}

/**
 * The guide in the editorial edition. Where the reader is comes from editorial.ts ('ed-where' on the page's root)
 * and is held here, so a new passage re-renders only the guide, never the page.
 */
export function EditorialGuide({ root, active, motion, soundOn, moves }: { root: RefObject<HTMLElement | null>; active: boolean; motion: boolean; soundOn: boolean; moves: Omit<Editorial, 'to' | 'step'> }) {
  const [at, setAt] = useState<{ to: number; place?: string; step?: string }>({ to: 0 })
  useEffect(() => {
    const el = root.current
    if (!el) return
    const on = (e: Event) => {
      const w = (e as CustomEvent<{ chapter: string; place?: string; k?: number; n?: number }>).detail
      const to = Math.max(0, CHAPTERS.findIndex((c) => c.id === w.chapter))
      setAt({ to, place: w.place, step: w.k !== undefined && w.n ? `Passage ${w.k + 1} of ${w.n}` : undefined })
    }
    el.addEventListener('ed-where', on)
    return () => el.removeEventListener('ed-where', on)
  }, [root])
  return <Guide active={active} motion={motion} soundOn={soundOn} place={at.place} openNav={() => undefined} editorial={{ ...moves, to: at.to, step: at.step }} />
}

/**
 * The guide's emblem (the artist, 2026-12-12: "more modern … match sacred
 * geometry style but still … match colors for each story"): the navigation's
 * language in miniature, in hairlines of the story's colour (--g). A dial
 * turning one way, a hexagram the other, the Seed of Life breathing with the
 * music, and at its centre a point of light that is its eye: it drifts toward
 * the pointer and looks up as words arrive. All of it slow and floating (the
 * artist: "calm and peaceful - graceful and elegant").
 */
function Emblem() {
  return (
    <svg className="guide-emblem" viewBox="0 0 100 100">
      <g className="ge-dial">
        <circle cx="50" cy="50" r="47" />
        <circle className="ge-dash" cx="50" cy="50" r="37" />
        <g className="ge-ticks">
          <line x1="95.00" y1="50.00" x2="90.00" y2="50.00" />
          <line x1="93.47" y1="61.65" x2="91.05" y2="61.00" />
          <line x1="88.97" y1="72.50" x2="86.81" y2="71.25" />
          <line x1="81.82" y1="81.82" x2="80.05" y2="80.05" />
          <line x1="72.50" y1="88.97" x2="71.25" y2="86.81" />
          <line x1="61.65" y1="93.47" x2="61.00" y2="91.05" />
          <line x1="50.00" y1="95.00" x2="50.00" y2="90.00" />
          <line x1="38.35" y1="93.47" x2="39.00" y2="91.05" />
          <line x1="27.50" y1="88.97" x2="28.75" y2="86.81" />
          <line x1="18.18" y1="81.82" x2="19.95" y2="80.05" />
          <line x1="11.03" y1="72.50" x2="13.19" y2="71.25" />
          <line x1="6.53" y1="61.65" x2="8.95" y2="61.00" />
          <line x1="5.00" y1="50.00" x2="10.00" y2="50.00" />
          <line x1="6.53" y1="38.35" x2="8.95" y2="39.00" />
          <line x1="11.03" y1="27.50" x2="13.19" y2="28.75" />
          <line x1="18.18" y1="18.18" x2="19.95" y2="19.95" />
          <line x1="27.50" y1="11.03" x2="28.75" y2="13.19" />
          <line x1="38.35" y1="6.53" x2="39.00" y2="8.95" />
          <line x1="50.00" y1="5.00" x2="50.00" y2="10.00" />
          <line x1="61.65" y1="6.53" x2="61.00" y2="8.95" />
          <line x1="72.50" y1="11.03" x2="71.25" y2="13.19" />
          <line x1="81.82" y1="18.18" x2="80.05" y2="19.95" />
          <line x1="88.97" y1="27.50" x2="86.81" y2="28.75" />
          <line x1="93.47" y1="38.35" x2="91.05" y2="39.00" />
        </g>
      </g>
      <g className="ge-star">
        <polygon points="50.00,20.00 75.98,65.00 24.02,65.00" />
        <polygon points="75.98,35.00 50.00,80.00 24.02,35.00" />
        <polygon className="ge-hex" points="50.00,20.00 75.98,35.00 75.98,65.00 50.00,80.00 24.02,65.00 24.02,35.00" />
      </g>
      <g className="ge-seed">
          <circle cx="50.00" cy="38.00" r="12" />
          <circle cx="60.39" cy="44.00" r="12" />
          <circle cx="60.39" cy="56.00" r="12" />
          <circle cx="50.00" cy="62.00" r="12" />
          <circle cx="39.61" cy="56.00" r="12" />
          <circle cx="39.61" cy="44.00" r="12" />
        <circle cx="50" cy="50" r="12" />
      </g>
      <g className="ge-eye">
        <circle className="ge-glow" cx="50" cy="50" r="10" />
        <circle className="ge-core" cx="50" cy="50" r="4.2" />
      </g>
    </svg>
  )
}
