/**
 * The guide's voice at the navigation (the artist, 2026-12-17: "when a user enters the home page I want the voice to
 * say welcome to becomingnn.com - next they'll explain how to navigate to my stories in a polite soft woman's voice.
 * Next, when a user hover's on the section, the same voice will say a quick summary of that section"). The logic, the
 * script, her voice and her lines are his approvals of that day; the look is mockup 3 ("and approve mock up 3").
 *
 * When she speaks:
 * - The welcome, the first time the ring opens in a visit, about 4 s after the ring has drawn (never over the
 *   film): "Welcome to becomingnn.com." / "This ring holds the stories of Niels Nielsen's life." / how to choose a
 *   story, with a mouse or by touch. A visitor who has heard it on another visit hears "Welcome back to
 *   becomingnn.com." With no sound yet, it waits for the sound.
 * - A story's name and his own line from its page, when the pointer rests on it (or the ring is turned to it by keys
 *   or the wheel), or when it is tapped on a phone. A visitor's own choice comes first: it stops the welcome.
 * One switch for all voices: VOICE OFF is the Menu's Narrator switch (audio.setNarrator), and the Voice slider is
 * hers too. Going in, closing the navigation, sound off and the DJ stop her.
 *
 * How it looks (mockup 3): on computers GUIDE (her waveform) and VOICE OFF stand either side of the seals of the day,
 * on their centre line, with hairlines, and her words take the construction's stage names' place, centred on their
 * box, one line, lit as she says them. On phones a strip (GUIDE, her waveform, the story, VOICE OFF) takes the
 * seals' place while she speaks, her words beneath. Her words always keep to one line, never wider than 30 em: the
 * whole line if it fits, else a sentence at a time, else a phrase at a time. 1.4 s after she ends the stage names (and
 * on phones the seals) return. Reduced motion: her words whole, nothing rings or moves.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from 'react'
import { audio } from './audio/engine'
import { CHAPTERS } from './content/story'
import { GUIDE_LINES, STORY_LINE, WELCOME, groupsOf, wordsOf } from './content/guide-voice'

const pad = (n: number) => String(n).padStart(2, '0')
/** How long the pointer rests on a story before she speaks of it (a sweep across the ring stays quiet). */
const REST = 600
/** The welcome: about 4 s after the ring has drawn (its construction is named by 5.8 s); drawn at once, after 4 s. */
const WELCOME_AFTER = 9800
const WELCOME_STILL = 4000
/** Between the welcome's lines. */
const BETWEEN = 750
/** Her words stay this long after she has finished, then the stage names return. */
const LINGER = 1400
/** The waveform beside GUIDE (mockup 3's bars), and at rest. */
const BARS = [4, 9, 6, 11, 5, 8, 3]
const LOW = [2, 3, 2, 4, 2, 3, 2]

/** The welcome is given once a visit (this tab), and remembered as heard for the next. */
const VISIT = 'becoming.guideWelcome'
const HEARD = 'becoming.guideHeard'
let givenNow = false
function given() {
  if (givenNow) return true
  try {
    return sessionStorage.getItem(VISIT) === '1'
  } catch {
    return false
  }
}
function markGiven(heard: boolean) {
  givenNow = true
  try {
    sessionStorage.setItem(VISIT, '1')
    if (heard) localStorage.setItem(HEARD, '1')
  } catch {
    /* private mode */
  }
}
function heardBefore() {
  try {
    return localStorage.getItem(HEARD) === '1'
  } catch {
    return false
  }
}

/** What she is saying (or has just said): the line, its topic, the story's place on the ring (null: the welcome). */
export type Talk = { id: string; topic: string; k: number | null; n: number; done: boolean }

export interface GuideVoice {
  talk: Talk | null
  /** The pointer rests on story k (or the ring is turned to it by keys or the wheel): she speaks of it after REST. */
  rest: (k: number) => void
  /** The pointer left story k before she began. */
  leave: (k: number) => void
  /** Story k tapped on a touch screen: she speaks of it now. */
  tap: (k: number) => void
  /** Going in: she stops. */
  stop: () => void
}

export function useGuideVoice({ open, motion }: { open: boolean; motion: boolean }): GuideVoice {
  const [talk, setTalk] = useState<Talk | null>(null)
  const canSay = useSyncExternalStore(audio.subscribe, () => audio.canSay)
  const now = useRef<Talk | null>(null)
  const seq = useRef(0)
  const t = useRef({ rest: 0, restK: -1, welcome: 0, next: 0, linger: 0 })
  const openedAt = useRef(0)

  const show = useCallback((v: Talk | null) => {
    now.current = v
    setTalk(v)
  }, [])

  const linger = useCallback(
    (n: number) => {
      t.current.linger = window.setTimeout(() => seq.current === n && show(null), LINGER)
    },
    [show],
  )

  /** Say one of her lines; `after` (once it has been said) instead of lingering. False if she cannot speak. */
  const speak = useCallback(
    (id: string, topic: string, k: number | null, after?: (n: number) => void) => {
      const line = GUIDE_LINES[id]
      if (!line || !audio.canSay) return false
      const n = ++seq.current
      window.clearTimeout(t.current.linger)
      const ok = audio.say(line.src, (said) => {
        if (seq.current !== n) return
        if (!said) return show(null)
        if (now.current) show({ ...now.current, done: true })
        if (after) after(n)
        else linger(n)
      })
      if (ok) show({ id, topic, k, n, done: false })
      return ok
    },
    [show, linger],
  )

  const welcomeFrom = useCallback(
    (lines: readonly string[], i: number): boolean =>
      speak(lines[i], 'Welcome', null, (n) => {
        if (i + 1 >= lines.length) return linger(n)
        t.current.next = window.setTimeout(() => seq.current === n && welcomeFrom(lines, i + 1), BETWEEN)
      }),
    [speak, linger],
  )

  const story = useCallback(
    (k: number) => {
      const c = CHAPTERS[k]
      if (!c || !audio.canSay) return
      const cur = now.current
      if (cur && cur.k === k && !cur.done && audio.saying) return
      // The visitor's own choice comes first: the welcome gives way, and is not given again this visit.
      window.clearTimeout(t.current.welcome)
      window.clearTimeout(t.current.next)
      if (!given()) markGiven(false)
      speak(STORY_LINE[c.id], `${pad(k + 1)} · ${c.nav}`, k)
    },
    [speak],
  )

  const rest = useCallback(
    (k: number) => {
      const c = CHAPTERS[k]
      if (!c || !audio.canSay) return
      audio.prepare([GUIDE_LINES[STORY_LINE[c.id]].src])
      window.clearTimeout(t.current.rest)
      t.current.restK = k
      t.current.rest = window.setTimeout(() => {
        t.current.restK = -1
        story(k)
      }, REST)
    },
    [story],
  )

  const leave = useCallback((k: number) => {
    if (t.current.restK !== k) return
    window.clearTimeout(t.current.rest)
    t.current.restK = -1
  }, [])

  const tap = useCallback(
    (k: number) => {
      window.clearTimeout(t.current.rest)
      t.current.restK = -1
      story(k)
    },
    [story],
  )

  const stop = useCallback(() => {
    const x = t.current
    ;[x.rest, x.welcome, x.next, x.linger].forEach((id) => window.clearTimeout(id))
    x.restK = -1
    seq.current++
    audio.unsay()
    show(null)
  }, [show])

  // Open: note when; closed, she stops.
  useEffect(() => {
    if (!open) return
    openedAt.current = performance.now()
    return stop
  }, [open, stop])

  // The welcome, once a visit, as soon as she can speak (about 4 s after the ring has drawn).
  useEffect(() => {
    if (!open || !canSay || given()) return
    const touch = !matchMedia('(hover: hover) and (pointer: fine)').matches
    const lines = heardBefore() ? WELCOME.back : touch ? WELCOME.touch : WELCOME.pointer
    audio.prepare(lines.map((id) => GUIDE_LINES[id].src))
    const wait = Math.max(1200, (motion ? WELCOME_AFTER : WELCOME_STILL) - (performance.now() - openedAt.current))
    const x = t.current
    x.welcome = window.setTimeout(() => {
      if (!given() && welcomeFrom(lines, 0)) markGiven(true)
    }, wait)
    return () => window.clearTimeout(x.welcome)
  }, [open, canSay, motion, welcomeFrom])

  return useMemo(() => ({ talk, rest, leave, tap, stop }), [talk, rest, leave, tap, stop])
}

type Geo =
  | { phone: false; fs: number; max: number; flank: CSSProperties; line: CSSProperties }
  | { phone: true; fs: number; max: number; strip: CSSProperties; narrow: boolean }

/** A word's state at moment t of her line: said, being said, or still to come (reduced motion: all said). */
function lit(w: { a: number; b: number }, t: number, motion: boolean) {
  return !motion || t >= w.b ? 'is-said' : t >= w.a ? 'is-now' : ''
}

const pen = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null
/** A line's width as it is set: Space Grotesk 400, letter-spacing 0.01em (as mockup 3 measured it). */
function widthOf(text: string, fs: number) {
  if (!pen) return 0
  pen.font = `400 ${fs}px "Space Grotesk", "Helvetica Neue", Arial, sans-serif`
  return pen.measureText(text).width + text.length * fs * 0.01
}

/**
 * Her words and the guide's strip, placed from the seals' row and the stage names' box as drawn (Navigator.tsx
 * layoutOf places them), measured before paint and again when the layout moves.
 */
export function GuideVoiceView({ voice, root, phone, motion, soundOn, layoutKey }: { voice: GuideVoice; root: RefObject<HTMLDivElement | null>; phone: boolean; motion: boolean; soundOn: boolean; layoutKey: string }) {
  const { talk } = voice
  const on = useSyncExternalStore(audio.subscribe, () => audio.narratorOn)
  const [geo, setGeo] = useState<Geo | null>(null)
  useLayoutEffect(() => {
    // On the navigation's first render its root is attached after this effect runs: measure on the next frame then.
    let raf = 0
    const measure = () => {
      const hud = root.current
      const days = hud?.querySelector('.nav-days')?.getBoundingClientRect()
      const cons = hud?.querySelector('.nav-construct')?.getBoundingClientRect()
      if (!days || !cons) {
        raf = requestAnimationFrame(measure)
        return
      }
      const w = innerWidth
      if (phone) {
        const fs = w < 360 ? 12.5 : 13
        const width = w * 0.9
        setGeo({
          phone: true,
          fs,
          max: Math.min(width * 0.94, fs * 30),
          narrow: w < 360,
          strip: { left: w / 2, top: days.top - 12, width, ['--nv-fs' as string]: `${fs}px`, ['--nv-hs' as string]: w < 360 ? '7.5px' : '8.5px' },
        })
        return
      }
      const fs = w < 1200 ? 14 : 15
      const width = Math.max(cons.width + 24, Math.min(640, w * 0.36))
      // The flank and her words share the seals' axis (the ring's), as mockup 3 placed them.
      const side = (width - days.width) / 2
      const left = days.left + days.width / 2 - width / 2
      setGeo({
        phone: false,
        fs,
        max: Math.min(width * 0.94, fs * 30),
        flank: { left, top: days.top + days.height / 2, width, gridTemplateColumns: `${side}px ${days.width}px ${side}px` },
        line: { left, top: cons.top + cons.height / 2 - (fs * 1.4) / 2, width, ['--nv-fs' as string]: `${fs}px` },
      })
    }
    measure()
    return () => cancelAnimationFrame(raf)
  }, [root, phone, layoutKey])

  // The line in groups that keep to one line here.
  const line = talk ? GUIDE_LINES[talk.id] : null
  const fs = geo?.fs ?? 15
  const max = geo?.max ?? 450
  const groups = useMemo(() => (line ? groupsOf(line, (s) => widthOf(s, fs) <= max) : []), [line, fs, max])
  const [gi, setGi] = useState(0)
  const n = talk?.n ?? 0
  const [shownN, setShownN] = useState(n)
  if (shownN !== n) {
    setShownN(n)
    setGi(0)
  }
  const g = Math.min(gi, Math.max(0, groups.length - 1))
  const words = useMemo(() => (line && groups[g] ? wordsOf(line, groups[g]) : []), [line, groups, g])

  // The words light as she says them; the waveform follows her voice. A layout effect, so that a new group of words
  // and the loop that lights it change together, before the browser paints (never the old group's times on new words).
  const spans = useRef<(HTMLElement | null)[]>([])
  const bars = useRef<(HTMLElement | null)[]>([])
  const now = () => (!talk || talk.done ? Infinity : audio.sayTime())
  useLayoutEffect(() => {
    if (!talk || !line) return
    let raf = 0
    const bands = new Float32Array(BARS.length)
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = talk.done ? Infinity : audio.sayTime()
      let k = 0
      groups.forEach((us, i) => {
        if (t >= line.units[us[0]][1] - 0.02) k = i
      })
      if (k !== g) setGi(k)
      words.forEach((w, j) => {
        const el = spans.current[j]
        if (!el) return
        const cls = lit(w, t, motion)
        if (el.className !== cls) el.className = cls
      })
      if (motion) {
        audio.sayBands(bands)
        bars.current.forEach((el, i) => {
          if (el) el.style.height = `${(LOW[i] + Math.pow(bands[i], 0.75) * (BARS[i] + 3)).toFixed(1)}px`
        })
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [talk, line, groups, g, words, motion])

  if (!geo || !soundOn) return null

  const speaking = !!talk && !talk.done
  const wave = (
    <span className="nv-wave" aria-hidden="true">
      {BARS.map((h, i) => (
        <i key={i} ref={(el) => void (bars.current[i] = el)} style={{ height: `${speaking && !motion ? h : LOW[i]}px` }} />
      ))}
    </span>
  )
  const off = (
    <button className="nv-off" onClick={() => audio.setNarrator(!on)} title={on ? 'Turn off the voices: the guide here, and the stories read aloud' : 'Turn on the voices: the guide here, and the stories read aloud'}>
      <span>{on ? 'Voice off' : 'Voice on'}</span>
    </button>
  )
  const t = now()
  const said = words.map((w, j) => (
    <i key={`${n}-${g}-${j}`} ref={(el) => void (spans.current[j] = el)} className={lit(w, t, motion)}>
      {w.w}
    </i>
  ))
  // Spaces between the words (the spans are inline).
  const sentence = said.flatMap((s, j) => (j ? [' ', s] : [s]))

  if (geo.phone) {
    const topic = talk && !(geo.narrow && talk.k !== null) ? talk.topic : null
    return (
      <div className={`nav-voice is-strip${talk ? ' is-on' : ''}${on ? '' : ' is-off'}`} style={geo.strip}>
        <div className="nv-head">
          <span className="nv-who">Guide</span>
          {wave}
          {topic && (
            <>
              <span className="nv-sep" aria-hidden="true">
                ▸
              </span>
              <span className="nv-topic">{topic}</span>
            </>
          )}
          <span className="nv-rule" aria-hidden="true" />
          {off}
        </div>
        <p className="nav-said" aria-hidden="true">
          {sentence}
        </p>
      </div>
    )
  }
  return (
    <>
      <div className={`nav-voice${on ? '' : ' is-off'}${speaking ? ' is-speaking' : ''}`} style={geo.flank}>
        <div className="nv-l">
          <span className="nv-who">Guide</span>
          {wave}
          <span className="nv-rule" aria-hidden="true" />
        </div>
        <div />
        <div className="nv-r">
          <span className="nv-rule" aria-hidden="true" />
          {off}
        </div>
      </div>
      <p className={`nav-said${talk ? ' is-on' : ''}`} aria-hidden="true" style={geo.line}>
        {sentence}
      </p>
    </>
  )
}
