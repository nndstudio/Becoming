/**
 * A story that reads itself (the artist, 2026-12-21: "we need to lead the visitors through the story and this means the
 * story needs to scroll by itself, animated. The words need to animate while the voice reads the sentences"; the design
 * approved 2026-12-22, docs/research/research_notes/read-aloud-stories.md).
 *
 * The page says what is read and in what order: every element with `data-say` is one of the narrator's lines, its words
 * those of `content/read-along/<story>.json` (docs/qa/read-along.py), where each word has its moment. The reader goes
 * from line to line: the page glides to the next in the narrator's pause, the voice says it, each word takes ink as it
 * is said over a wash of the story's colour (wash.ts), a headline's letters swell from Imbue's hairline to its Black, his work is
 * painted in beside or above the words, the ring of a scripture's seal turns gold and his wax seal presses in at its end.
 *
 * With sound off (or the voices off, or the DJ on) the words keep the voice's pace in silence, and the voice joins in
 * where they are when it can. A visitor's own scroll, touch or key gives them the page at once: every word whole, the
 * voice gone in a breath. Read on starts again at the sentence it left, or at the passage now on the screen. Without
 * motion none of this runs (Story.tsx).
 */
import { audio } from '../audio/engine'
import { wait } from './arrive'
import { fontsReady } from './type'
import { DRY, Wash, type Drop, type Painting } from './wash'

export interface Line {
  src: string
  dur: number
  /** Each word's start and end, in hundredths of a second. */
  w: number[]
}
/** `yours`: the visitor's hand is on the page, or something stands over it; it goes on by itself. `paused`: only by Pause. */
export type Mode = 'idle' | 'reading' | 'yours' | 'paused' | 'done'

/** His work for the passage being read: its picture on the page (unseen while it is painted) and its arrival map; or a
 * film or photograph of his (`print`), which is washed in where it stands (`--p`, ed.css .is-printing). */
export type Work = { img: HTMLImageElement; arr: string; colour: boolean; heart?: [number, number] } | { print: HTMLElement }

/** The colours of a story read aloud: its ink, the ink while wet (words, a headline's letters), what waits, and the wash
 * under them. Colours 0..255, but `wash` and `tint` (left in a work while it is wet) 0..1. */
export interface Ink {
  ink: number[]
  wet: number[]
  wetLetter: number[]
  trace: string
  wash: number[]
  tint: number[]
}
/** Ink on paper, in his amber: I believe's, as approved. */
export const AMBER: Ink = { ink: [16, 16, 16], wet: [190, 112, 14], wetLetter: [176, 98, 8], trace: 'rgba(16,16,16,.2)', wash: [0.97, 0.72, 0.32], tint: [0.72, 0.42, 0.1] }

interface Word {
  e: HTMLElement
  a: number
  b: number
  x: number
  y: number
  w: number
  h: number
  /** Its ink once dry, where it has its own. */
  own?: number[]
}
interface Letter {
  /** Its place, the width of its Black. */
  box: HTMLElement
  e: HTMLElement
  a: number
  d: number
  x: number
  y: number
  w: number
  h: number
  own?: number[]
}
interface Cue {
  id: string
  /** Nothing is said here: the page stands at it this long (an exhibit, a work of the gallery). */
  rest: number
  el: HTMLElement
  /** The part of the story it stands in (`data-b`), and that part's number. */
  block: HTMLElement
  b: number
  line: Line
  words: Word[]
  letters: Letter[]
  /** What was on the page before its words were parted, to put back. */
  back: (() => void)[]
  /** A scripture's ring: its letters said and still to say. */
  ring: { said: Element; rest: Element; text: string[] } | null
}
type Live = { word?: Word; letter?: Letter; s: number; ink: Ink }
interface Job {
  of: Cue
  p: number
  al: number
  done: boolean
  /** When it was asked for, and whether it comes in plainly (its files did not come in time). */
  since: number
  flat: boolean
  /** Drawn by the canvas (wash.ts), or washed in where it stands. */
  art: Painting | null
  el: HTMLElement
}

const cl = (x: number) => Math.max(0, Math.min(1, x))
const ss = (x: number) => {
  x = cl(x)
  return x * x * (3 - 2 * x)
}
const io = (x: number) => {
  x = cl(x)
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
}
const tone = (a: number[], b: number[], k: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`
/** A heart's beat, twice in 1.15 seconds (the approved mockup's). */
const beat = (now: number) => {
  const x = (now % 1.15) / 1.15
  return 0.75 * Math.exp(-(((x - 0.12) / 0.06) ** 2)) + 0.45 * Math.exp(-(((x - 0.36) / 0.07) ** 2))
}
/** Seconds a word stays wet, and before its ink begins to dry. */
const DRIES = 1.5
const seconds = () => performance.now() / 1000
/** Seconds the visitor's hand rests before the story goes on by itself: after a scroll, and after a control was used. */
const RESTS = 1.4
const USED = 10

export interface ReaderOptions {
  story: HTMLElement
  canvas: HTMLCanvasElement
  lines: Record<string, Line>
  phone: boolean
  /** The work that begins with part b, put in its place unseen; null when none does (or it stands already). */
  work: (b: number) => Work | null
  onMode: (mode: Mode) => void
  /** The line being read (kept so the visitor can come back to it). */
  onLine: (id: string, b: number) => void
  /** The colours part b is read in (his amber on paper when not given). */
  ink?: (b: number) => Ink
  /** How much of a line has been said (0..1), as it is said; 1 for every line once nothing waits. */
  onSay?: (id: string, b: number, k: number) => void
  /** A word of part b is being said. */
  onWord?: (b: number) => void
  /** Part b will be next: its work is asked for now. */
  ahead?: (b: number) => void
  /** The page has another size, and its lines stand whole: what is measured by it is measured again. */
  onSize?: () => void
  /** The story has been read to its end. */
  onEnd?: () => void
  /** Whether the work being shown still stands beside part b (one whose heart beats stays alive while it does). */
  stays?: (b: number) => boolean
}

export class Reader {
  mode: Mode = 'idle'
  private cues: Cue[] = []
  private wash: Wash
  private i = 0
  /** Seconds into the line, the word and the letter that come next. */
  private t = 0
  private nw = 0
  private nl = 0
  private live: Live[] = []
  private drops: Drop[] = []
  private soft = 1
  private dropN = 0
  /** When the line begins (performance clock), once the page has come to it; 0 once it has begun. */
  private due = 0
  private from = 0
  private voice: 'none' | 'asked' | 'on' = 'none'
  private asked = 0
  private stuck = 0
  private hush = false
  /** The line whose voice did not come: it is said in silence, and not asked for again until its file is here. */
  private lost = -1
  /** In silence: when the line would have begun. */
  private zero = 0
  private token = 0
  private scroll: { from: number; to: number; at: number; d: number } | null = null
  private base = 0
  private max = 0
  private want = 0
  private pos = 0
  private setY = 0
  private work: Job | null = null
  /** The line before was in the same part: the page only goes on. */
  private same = false
  /** It goes on where the visitor left the page: no further up than it stands, where its line is in view. */
  private keep = false
  private raf = 0
  private last = 0
  private off: (() => void)[] = []
  private lock: WakeLockSentinel | null = null
  private dead = false
  private pressed = false

  constructor(private o: ReaderOptions) {
    this.wash = new Wash(o.canvas, o.phone)
    let rests = 0
    for (const el of o.story.querySelectorAll<HTMLElement>('[data-say], [data-rest]')) {
      const rest = +(el.dataset.rest ?? 0)
      const id = el.dataset.say ?? `r${rests++}`
      const line = rest ? { src: '', dur: rest, w: [] } : o.lines[id]
      const block = el.closest<HTMLElement>('[data-b]')
      if (line && block) this.cues.push({ id, rest, el, block, b: +block.dataset.b!, line, words: [], letters: [], back: [], ring: null })
    }
    const on = <K extends keyof WindowEventMap>(k: K, f: (e: WindowEventMap[K]) => void) => {
      addEventListener(k, f, { passive: true })
      this.off.push(() => removeEventListener(k, f))
    }
    // the visitor's own scroll, however made, and the page is theirs
    on('wheel', (e) => !e.ctrlKey && Math.abs(e.deltaY) > 1 && this.yield())
    let y0 = 0
    on('touchstart', (e) => {
      y0 = e.touches[0]?.clientY ?? 0
      this.press()
    })
    const lift = (e: TouchEvent) => {
      this.down = e.touches.length > 0
      if (this.mode === 'yours') this.hand = seconds()
    }
    on('touchend', lift)
    on('touchcancel', lift)
    // the mouse holding the scroll bar, or choosing words
    on('pointerdown', (e) => e.pointerType === 'mouse' && this.press())
    on('pointerup', (e) => e.pointerType === 'mouse' && (this.down = false))
    on('blur', () => void (this.down = false))
    on('touchmove', (e) => (e.touches.length > 1 || Math.abs((e.touches[0]?.clientY ?? y0) - y0) > 8) && this.yield((e.target as Element | null)?.closest?.('.ed-ex') ? USED : RESTS))
    on('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const typing = e.target instanceof HTMLElement && !!e.target.closest('button, a, input')
      if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key) || (e.key === ' ' && !typing)) this.yield()
    })
    on('scroll', () => (this.mode === 'yours' || (this.mode === 'reading' && Math.abs(scrollY - this.setY) > 6)) && this.yield(this.mode === 'yours' ? this.rest1 : RESTS))
    // a control of an exhibit in use by the keyboard: the page is the visitor's
    const focus = (e: FocusEvent) => (e.target as Element | null)?.closest?.('.ed-ex') && this.yield(USED)
    o.story.addEventListener('focusin', focus)
    this.off.push(() => o.story.removeEventListener('focusin', focus))
    // the page's scale (--u) follows a resize a frame later (Edition.tsx): what changed is asked then
    const size = () => `${innerWidth} ${getComputedStyle(o.story).getPropertyValue('--u')}`
    let was = size()
    let wait = 0
    on('resize', () => {
      cancelAnimationFrame(wait)
      wait = requestAnimationFrame(() => {
        wait = requestAnimationFrame(() => {
          const now = size()
          if (this.dead || now === was) return
          was = now
          this.again()
        })
      })
    })
    const hear = audio.subscribe(() => this.hear())
    this.off.push(() => void hear())
  }

  /** The line of part b that is read first. */
  lineAt(b: number) {
    return this.cues.findIndex((c) => c.b >= b)
  }
  lineOf(id: string) {
    return this.cues.findIndex((c) => c.id === id)
  }

  /** Read from line i, `from` seconds in, after `after` seconds. */
  async start(i: number, from = 0, after = 0) {
    const token = ++this.token
    this.waiting = false
    window.clearInterval(this.watch)
    await fontsReady()
    if (this.dead || token !== this.token || !this.cues[i]) return
    this.quiet()
    this.clear()
    this.set('reading')
    this.soft = 1
    this.o.story.classList.add('is-reading')
    this.cues.forEach((c, k) => {
      c.el.classList.toggle('is-ahead', !c.rest && (k > i || (k === i && !from)))
      this.o.onSay?.(c.id, c.b, k < i ? 1 : 0)
      if (k < i) this.whole(c)
    })
    audio.readAloud(true)
    void this.awake()
    this.pos = this.setY = scrollY
    this.begin(i, from, after)
    this.last = seconds()
    cancelAnimationFrame(this.raf)
    this.raf = requestAnimationFrame(this.tick)
  }

  /** The visitor's Pause: every word whole, his work whole, the voice gone in a breath. Only this waits for a tap. */
  pause() {
    if (this.mode !== 'reading' && this.mode !== 'yours') return
    this.stop('paused')
  }
  private stop(m: Mode) {
    this.token++
    this.waiting = false
    window.clearInterval(this.watch)
    if (this.mode === 'reading') {
      // it takes up the sentence again
      this.from = this.sentence(this.cues[this.i], this.t)
      this.quiet()
      this.still()
    }
    this.set(m)
  }

  /** It goes on: with the sentence it left, if its passage is still on the screen; else with the passage that is. */
  resume() {
    if (this.mode === 'reading') return
    const mid = innerHeight * 0.45
    const here = this.cues[this.i]
    const r = here?.block.getBoundingClientRect()
    if ((this.mode === 'paused' || this.mode === 'yours') && r && r.top < mid + innerHeight * 0.2 && r.bottom > mid) return void this.start(this.i, this.from)
    let best = 0
    this.cues.forEach((c, k) => {
      if (c.block.getBoundingClientRect().top <= mid && c.b !== this.cues[best].b) best = k
    })
    // the first of its lines still to be seen (never back up to those the hand has passed); a part all but passed: the
    // one that is coming up
    const b = this.cues[best].b
    const gone = this.cues[best].block.getBoundingClientRect().bottom < innerHeight * 0.28
    const k = this.cues.findIndex((c) => c.b > b || (c.b === b && !gone && c.el.getBoundingClientRect().bottom > innerHeight * 0.15))
    if (k < 0) best = this.cues.length - 1
    else best = k
    this.keep = true
    void this.start(best)
  }

  /** A tap on a passage: from its first word, or from the sentence that was tapped. */
  tap(target: Element) {
    this.keep = false
    const el = target.closest<HTMLElement>('[data-say]')
    const i = el ? this.cues.findIndex((c) => c.el === el) : -1
    if (i < 0) return
    const c = this.cues[i]
    const w = c.words.find((x) => x.e === target)
    void this.start(i, w ? this.sentence(c, w.a + 0.01) : 0)
  }

  private waiting = false
  /** Something stands over the page: it waits, and goes on by itself when that has gone (release). */
  hold() {
    if (this.mode !== 'reading' && this.mode !== 'yours') return
    this.stop('yours')
    this.waiting = true
  }
  release() {
    if (!this.waiting) return
    this.waiting = false
    this.resume()
  }
  /** Line i, waiting: for what stands over the page to go (`held`), for the visitor's hand to rest (`yours`), or, paused
   * by the visitor, for a tap. */
  ready(i: number, as: 'held' | 'yours' | 'paused') {
    this.i = Math.max(0, i)
    this.from = 0
    this.set(as === 'paused' ? 'paused' : 'yours')
    this.waiting = as === 'held'
    if (as === 'yours') this.yield()
  }

  /** A finger, or the mouse, is down; when the hand was last on the page. */
  private down = false
  private downAt = 0
  private hand = 0
  private press() {
    this.down = true
    this.downAt = seconds()
  }
  /** How long it must rest. */
  private rest1 = RESTS
  /** When it last moved the page. */
  private hand0 = 0
  private watch = 0
  /**
   * The visitor has taken the page (a scroll, a touch, a key, a control): the voice gives way, and the story goes on by
   * itself, from the passage then on the screen, once the hand has rested `rest` seconds (the artist, 2026-12-30: "It
   * needs to be a seemless journey without having to click on keep reading button"). Never while a finger is down, words
   * are being chosen, or something is being written.
   */
  yield(rest = RESTS) {
    if (this.mode === 'reading') this.stop('yours')
    if (this.mode !== 'yours' || this.waiting) return
    this.rest1 = rest
    this.hand = this.hand0 = seconds()
    window.clearInterval(this.watch)
    this.watch = window.setInterval(() => {
      if (this.dead || this.mode !== 'yours' || this.waiting) return window.clearInterval(this.watch)
      const a = document.activeElement
      const writing = a instanceof HTMLTextAreaElement || (a instanceof HTMLInputElement && !/^(range|checkbox|radio|button)$/.test(a.type))
      // (a lift the page never heard of, its element gone from under the finger, holds it no longer than this)
      if (this.down && seconds() - Math.max(this.downAt, this.hand0) > 12) this.down = false
      if (this.down || writing || String(getSelection() ?? '')) this.hand = seconds()
      else if (seconds() - this.hand > this.rest1) {
        window.clearInterval(this.watch)
        this.resume()
      }
    }, 150)
  }

  /** The page is on its way elsewhere: nothing more is read, nor begun. */
  leave() {
    this.stop('idle')
  }

  /** Its end; where its page still stands (another layout, motion off) every line is whole again, as React made it. */
  end() {
    this.dead = true
    this.token++
    window.clearInterval(this.watch)
    this.quiet()
    if (this.o.story.isConnected) {
      this.still()
      for (const c of this.cues) {
        c.el.classList.remove('is-ahead')
        if (c.back.length) this.mend(c)
      }
    }
    this.mode = 'idle'
    cancelAnimationFrame(this.raf)
    this.off.forEach((f) => f())
    audio.readAloud(false)
    void this.lock?.release().catch(() => undefined)
    this.lock = null
    this.wash.end()
  }

  private set(m: Mode) {
    if (this.mode === m) return
    this.mode = m
    if (m !== 'reading') {
      // (a hand on the page for a moment is no end: the music stays under the story)
      if (m !== 'yours') audio.readAloud(false)
      void this.lock?.release().catch(() => undefined)
      this.lock = null
    }
    this.o.onMode(m)
  }

  private async awake() {
    try {
      const l = await navigator.wakeLock?.request('screen')
      if (this.dead || this.mode !== 'reading' || this.lock) void l?.release()
      else this.lock = l ?? null
    } catch {
      /* not here, or not now */
    }
  }

  // ---------------------------------------------------------------- a line

  private begin(i: number, from: number, after: number, gap = 0) {
    const c = this.cues[i]
    const before = this.cues[this.i]
    this.i = i
    this.t = this.from = from
    if (gap) this.keep = false
    this.lost = -1
    this.pressed = false
    this.same = !!before && before !== c && before.b === c.b && this.i === this.cues.indexOf(before) + 1
    // the parts on the screen and the next one, ready before they are seen; the ones long read, as they were
    for (const x of this.cues) {
      if (x.b >= c.b && x.b <= c.b + 1) {
        this.part(x)
        if (this.cues.indexOf(x) < i) this.whole(x)
      } else if (x.b < c.b - 1 && x.back.length) this.mend(x)
    }
    c.el.classList.remove('is-ahead')
    c.words.forEach((w) => this.rest(w.e, w.a < from))
    c.letters.forEach((l) => this.restLetter(l, l.a < from))
    this.nw = c.words.findIndex((w) => w.a >= from)
    if (this.nw < 0) this.nw = c.words.length
    this.nl = c.letters.findIndex((l) => l.a >= from)
    if (this.nl < 0) this.nl = c.letters.length
    this.place(c)
    if (before && before.b !== c.b) this.seat(before, c.b)
    const W = this.o.work(c.b)
    if (W) {
      this.seatWork()
      const job = { of: c, p: 0, al: 0, done: false, since: seconds() + after, flat: false }
      if ('print' in W) {
        W.print.classList.add('is-printing')
        W.print.style.setProperty('--p', '0')
        this.work = { ...job, art: null, el: W.print }
      } else {
        const arr = new Image()
        arr.src = W.arr
        arr.onerror = () => {
          if (this.work?.art?.arr === arr) this.work.flat = true
        }
        this.work = { ...job, el: W.img, art: { img: W.img, arr, p: 0, al: 0, colour: W.colour, wet: this.inkOf(c.b).tint, heart: W.heart } }
      }
    }
    this.o.ahead?.(c.b + 1)
    // the page comes to it in the narrator's pause
    const far = Math.abs(this.want - this.pos)
    let d = 0
    if (far > 3) {
      if (far > innerHeight * 2.2) this.pos = this.want - Math.sign(this.want - this.pos) * innerHeight * 0.9
      // (the gap is the narrator's, not the page's: the page is all but there as the first word is said)
      d = Math.min(gap ? gap + 0.35 : 1.9, 0.9 + Math.abs(this.want - this.pos) / innerHeight)
      this.scroll = { from: this.pos, to: this.want, at: seconds() + after, d }
    } else this.scroll = null
    this.due = seconds() + (gap && !c.rest ? gap : after + Math.max(0, d - 0.05))
    this.voice = 'none'
    // the next lines' voices, fetched ahead
    audio.prepare(
      this.cues
        .slice(i, i + 6)
        .map((x) => x.line.src)
        .filter(Boolean)
        .slice(0, 3),
    )
    this.o.onLine(c.id, c.b)
  }

  /** The line begins to be said: by the voice, or in silence at its pace. */
  private speak() {
    const c = this.cues[this.i]
    this.due = 0
    // where it stands may have moved as the page settled (a title fitted to the screen, a picture come)
    this.place(c)
    this.zero = seconds() - this.t
    if (c.line.src) this.ask(c)
  }

  private inkOf(b: number) {
    return this.o.ink?.(b) ?? AMBER
  }

  private ask(c: Cue) {
    const token = this.token
    const line = this.i
    this.voice = 'asked'
    this.asked = seconds()
    const heard = audio.say(
      c.line.src,
      (said) => {
        if (token !== this.token || line !== this.i || this.voice === 'none') return
        // its file never came: this line in silence. (Asked for again at once, as every change of the sound calls
        // hear(), it failed again at once, with no frame between: the whole page stood locked, his iPhone 2026-12-22.)
        if (!said && this.voice === 'asked' && audio.canSay) this.lost = line
        this.voice = 'none'
        // stopped by the visitor (sound off, the voices off): on in silence, from where it was
        this.t = said ? c.line.dur : this.t
        this.zero = seconds() - this.t
      },
      this.t,
    )
    if (!heard) this.voice = 'none'
  }

  /** The sound or the voices came on: the voice joins in where the words are. */
  private hear() {
    if (this.hush || this.mode !== 'reading' || this.due || this.voice !== 'none' || this.lost === this.i || !audio.canSay) return
    const c = this.cues[this.i]
    if (c.line.src && this.t > 0 && this.t < c.line.dur - 1) this.ask(c)
  }

  private quiet() {
    const on = this.voice !== 'none'
    this.voice = 'none'
    // it tells everyone it has stopped: not a call to begin again
    this.hush = true
    if (on) audio.unsay()
    this.hush = false
  }

  /** Where the sentence being said at t begins. */
  private sentence(c: Cue, t: number) {
    let a = 0
    c.words.forEach((w, k) => {
      if (w.a <= t && k && /[.!?;:][”"’]?$/.test(c.words[k - 1].e.textContent ?? '')) a = w.a
    })
    return a
  }

  // ---------------------------------------------------------------- the page

  /** Where the page stands for a line, and how far it may glide on as a long passage is read. */
  private place(c: Cue) {
    const u = parseFloat(getComputedStyle(this.o.story).getPropertyValue('--u')) || 1
    const y = scrollY
    const { phone } = this.o
    const r = c.el.getBoundingClientRect()
    const b = (c.el.closest('[data-scene]') ?? c.block).getBoundingClientRect()
    const foot = innerHeight - (phone ? 150 : 56) * u
    let base = b.top + y
    if ((c.el.dataset.stop ?? c.block.dataset.stop) === 'middle') base = r.top + y - Math.max(90 * u, (foot + 84 * u - r.height) / 2)
    // the end of a story: all of it, and nothing of the next
    else if (c.el.dataset.stop === 'foot') base = Math.max(r.bottom + y - innerHeight, Math.min(y, r.bottom + y))
    // The Breaking's seal breaks as its line is said, a work is painted: they stay in view with the headline
    else if (c.letters.length && phone && (c.block.querySelector('.ed-vseal') || c.block.classList.contains('has-art'))) base = Math.max(base, r.bottom + y - foot)
    else if (c.letters.length && phone) base = Math.max(base, r.bottom + y - foot, r.top + y - 170 * u)
    // within a part the page only goes on
    else if (this.same || (this.keep && r.top > 90 * u && c.b === this.cues[this.i - 1]?.b)) base = Math.max(base, this.pos)
    const last = (c.block.querySelector<HTMLElement>('[data-last]') ?? c.el).getBoundingClientRect()
    const end = document.documentElement.scrollHeight - innerHeight
    this.base = Math.min(end, Math.max(0, base))
    this.max = Math.min(end, Math.max(this.base, last.bottom + y - foot))
    if (c.el.dataset.stop === 'foot') this.max = this.base
    // a tall exhibit is passed through, long enough to be looked at
    if (c.rest) c.line.dur = Math.max(c.rest, this.max - this.base < 1 ? 0 : 1.2 + (this.max - this.base) / (innerHeight * 0.45))
    this.want = this.glide(c, this.t)
  }

  /** The page's place at second t of the line: at its top while its words fit, then on line by line. */
  private glide(c: Cue, t: number) {
    // (nothing further to pass: 0 / 0 at one second would lose the page's place for good)
    if (c.rest) return this.max - this.base < 1 ? this.base : this.base + (this.max - this.base) * ss((t - 0.6) / (c.line.dur - 1.2))
    if (this.max <= this.base + 2 || !c.words.length) return this.base
    const k = Math.max(0, c.words.findIndex((w) => w.b > t))
    const w = c.words[t >= c.line.dur ? c.words.length - 1 : k]
    const foot = innerHeight - (this.o.phone ? 150 : 56) * (parseFloat(getComputedStyle(this.o.story).getPropertyValue('--u')) || 1)
    let to = w.y - (foot - w.h * 3.6)
    // a scripture's seal comes up into view as its last words are said
    if (c.block.querySelector('[data-last]') && k > c.words.length * 0.55) to = Math.min(this.max, w.y - w.h * 2.4 - 60)
    return Math.max(this.base, Math.min(this.max, to))
  }

  private move(now: number, dt: number) {
    if (this.scroll) {
      const s = this.scroll
      const k = (now - s.at) / s.d
      if (k <= 0) return
      this.pos = s.from + (s.to - s.from) * io(k)
      if (k >= 1) this.scroll = null
    } else {
      const far = this.want - this.pos
      if (Math.abs(far) < 0.4) return
      this.pos += far * (1 - Math.exp(-dt * 2.4))
    }
    scrollTo(0, this.pos)
    this.setY = scrollY
  }

  // ---------------------------------------------------------------- each frame

  private tick = () => {
    if (this.dead) return
    const now = seconds()
    const dt = Math.min(0.1, now - this.last)
    this.last = now
    const reading = this.mode === 'reading'
    if (reading) this.move(now, dt)
    const c = this.cues[this.i]
    if (reading && this.due && now >= this.due) this.speak()
    if (reading && !this.due) this.time(now, c)
    this.ink(now)
    if (this.work) this.paint(now, dt, c)
    if (!reading) this.soft = Math.max(0, this.soft - dt * 2.4)
    this.drops = this.drops.filter((d) => now - d.s < DRY)
    if (!this.soft) this.drops = []
    this.wash.draw(now, scrollY, this.drops, this.soft, this.work && !this.work.done ? this.work.art : null)
    if (reading && !this.due && this.voice === 'none' && this.t >= c.line.dur) this.next()
    if (this.mode === 'reading' || this.drops.length || this.live.length || this.work) this.raf = requestAnimationFrame(this.tick)
  }

  private time(now: number, c: Cue) {
    if (this.voice === 'none') this.t = Math.min(c.line.dur, now - this.zero)
    else {
      const t = audio.sayTime()
      if (t > this.t + 0.0005) {
        this.voice = 'on'
        this.t = Math.min(c.line.dur, t)
        this.stuck = now
      } else if (now - (this.voice === 'on' ? this.stuck : this.asked) > (this.voice === 'on' ? 0.9 : 1.8)) {
        // the voice has not come, or stands still: on in silence, and the voice joins in if it comes yet
        const line = (this.lost = this.i)
        const token = this.token
        const late = this.voice === 'asked'
        this.quiet()
        this.zero = now - this.t
        if (late)
          void audio.has(c.line.src).then((ok) => {
            if (!ok || token !== this.token || this.lost !== line || this.i !== line) return
            this.lost = -1
            this.hear()
          })
      }
    }
    const t = this.t
    const ink = this.inkOf(c.b)
    this.o.onSay?.(c.id, c.b, cl(t / c.line.dur))
    for (; this.nw < c.words.length && c.words[this.nw].a <= t; this.nw++) {
      const w = c.words[this.nw]
      const s = now - (t - w.a)
      this.live.push({ word: w, s, ink })
      this.o.onWord?.(c.b)
      if (/[\p{L}\p{N}]/u.test(w.e.textContent ?? '')) this.drops.push({ x: w.x, y: w.y + w.h * 0.06, w: w.w, h: w.h, s: s - 0.06, k: this.dropN++, letter: false, col: ink.wash })
    }
    for (; this.nl < c.letters.length && c.letters[this.nl].a <= t; this.nl++) {
      const l = c.letters[this.nl]
      const s = now - (t - l.a)
      this.live.push({ letter: l, s, ink })
      this.drops.push({ x: l.x, y: l.y, w: l.w, h: l.h, s, k: 200 + this.dropN++, letter: true, col: ink.wash })
    }
    if (this.scroll === null) this.want = this.glide(c, t)
    if (c.ring) {
      const verse = c.words.filter((w) => !w.e.closest('cite'))
      const a = verse[0]?.a ?? 0
      const b = verse[verse.length - 1]?.b ?? c.line.dur
      this.gild(c, (t - a) / (b - a))
      if (!this.pressed && t > b - 0.35) {
        this.pressed = true
        c.block.querySelector('.ed-verse-gold')?.classList.add('is-pressed')
      }
    }
  }

  private gild(c: Cue, k: number) {
    const r = c.ring!
    const n = String(Math.round(r.text.length * cl(k)))
    if (r.said.getAttribute('data-n') === n) return
    r.said.setAttribute('data-n', n)
    r.said.textContent = r.text.slice(0, +n).join('')
    r.rest.textContent = r.text.slice(+n).join('')
  }

  /** The words and letters taking ink, and drying. */
  private ink(now: number) {
    this.live = this.live.filter(({ word, letter, s, ink }) => {
      const t = now - s
      if (word) {
        const p = cl(t / Math.max(0.16, word.b - word.a))
        const dry = ss((t - (word.b - word.a) - 0.1) / DRIES)
        if (dry >= 1) return (this.rest(word.e, true), false)
        const c = tone(ink.wet, word.own ?? ink.ink, dry)
        word.e.className = 'wd is-wet'
        word.e.style.backgroundImage = p >= 1 ? `linear-gradient(${c},${c})` : `linear-gradient(94deg,${c} ${(p * 120 - 20).toFixed(1)}%,${ink.trace} ${(p * 120).toFixed(1)}%)`
        word.e.style.transform = `translateY(${(-1.6 * Math.sin(Math.PI * cl(t / 0.7))).toFixed(2)}px)`
        return true
      }
      const l = letter!
      const p = ss(t / l.d)
      const dry = ss((t - l.d - 0.25) / DRIES)
      if (dry >= 1) return (this.restLetter(l, true), false)
      l.e.className = 'is-wet'
      l.e.style.fontWeight = String(Math.round(100 + 800 * p))
      l.e.style.color = tone(ink.wetLetter, l.own ?? ink.ink, dry)
      return true
    })
  }

  private rest(e: HTMLElement, said: boolean) {
    e.className = said ? 'wd is-in' : 'wd'
    e.style.backgroundImage = e.style.transform = ''
  }
  private restLetter(l: Letter, said: boolean) {
    l.e.className = said ? 'is-in' : ''
    l.e.style.fontWeight = l.e.style.color = ''
  }

  /** His work, painted in by the share of its passage that has been said; then the picture itself, and the canvas free. */
  private paint(now: number, dt: number, c: Cue) {
    const W = this.work!
    if (W.done) {
      W.al -= dt * 3
      if (W.al <= 0) this.leaveWork()
      return
    }
    // its trace comes up as the page reaches it
    W.al = Math.min(1, W.al + dt * 1.6)
    if (W.of.b !== c.b) W.p = Math.min(1, W.p + dt * 0.8)
    else if (!this.due) {
      const k = this.share(c)
      // eased, so it does not step from word to word
      W.p += (Math.max(W.p, k) - W.p) * (1 - Math.exp(-dt * 5))
      if (k >= 1) W.p = Math.min(1, W.p + dt * 0.3)
    }
    if (W.art) {
      // its picture or its map has not come: it comes in plainly, never missing beside its words
      if (!W.flat && now - W.since > 2.5 && !(W.art.img.naturalWidth && W.art.arr.naturalWidth)) W.flat = true
      W.art.p = W.p
      W.art.al = W.flat ? 0 : W.al
      if (W.art.heart) W.art.beat = ss((W.p - 0.15) / 0.3) * beat(now)
      if (!this.wash.ok || W.flat) W.el.style.opacity = String(0.1 * W.al + 0.9 * W.p)
    } else W.el.style.setProperty('--p', Math.max(0.12 * W.al, W.p).toFixed(4))
    // one whose heart beats stays alive while it is beside the words
    if (W.p > 0.998 && now && !(W.art?.heart && this.wash.ok)) this.seatWork()
  }

  /** How much of its part has been said: by words, or by time where the part has several lines. */
  private share(c: Cue) {
    const n = c.words.length
    const all = this.cues.filter((x) => x.b === c.b)
    if (all.length > 1 || !n) {
      const before = all.slice(0, all.indexOf(c)).reduce((s, x) => s + x.line.dur, 0)
      return cl((before + this.t) / all.reduce((s, x) => s + x.line.dur, 0))
    }
    const k = Math.min(n - 1, Math.max(0, c.words.findIndex((w) => w.b > this.t)))
    return this.t >= c.words[n - 1].b ? 1 : (k + cl((this.t - c.words[k].a) / Math.max(0.12, c.words[k].b - c.words[k].a))) / n
  }

  private seatWork() {
    const W = this.work
    if (!W || W.done) return
    W.done = true
    // whole and the same as the canvas has it: they change places in one frame
    this.whole1(W)
    this.leaveWork()
  }
  private whole1(W: Job) {
    if (W.art) return void (W.el.style.opacity = '')
    W.el.classList.remove('is-printing')
    W.el.style.removeProperty('--p')
  }
  private leaveWork() {
    this.work = null
    this.wash.drop()
  }

  /** A part that has been read stands whole (its work too, unless it stays alive beside part `to`). */
  private seat(c: Cue, to = -1) {
    if (this.work && !(this.work.art?.heart && to >= 0 && this.o.stays?.(to))) this.seatWork()
    c.block.querySelector('.ed-verse-gold')?.classList.add('is-pressed')
    for (const x of this.cues) if (x.b === c.b && x.ring) this.gild(x, 1)
  }

  private next() {
    const i = this.i + 1
    const c = this.cues[this.i]
    const n = this.cues[i]
    if (!n) {
      this.seat(c)
      this.still()
      this.set('done')
      return this.o.onEnd?.()
    }
    // the narrator's pause, one rhythm for every story: a breath within a part, a longer one into the next (the page
    // glides in it), the longest before a new section's title and before scripture
    const title = /^[th]\d/.test(n.id) && !/^[th]\d/.test(c.id)
    this.begin(i, 0, 0.05, n.b === c.b ? 0.45 : title || n.ring || n.el.querySelector('cite') ? 1.6 : 1.15)
  }

  /** Nothing waits any more: every word in ink, his work whole. */
  private still() {
    this.o.story.classList.remove('is-reading')
    this.live.forEach(({ word, letter }) => (word ? this.rest(word.e, true) : this.restLetter(letter!, true)))
    this.live = []
    this.scroll = null
    this.cues.forEach((c) => this.o.onSay?.(c.id, c.b, 1))
    if (this.work && !this.work.done) {
      const { el, art } = this.work
      if (art) {
        el.style.transition = 'opacity 0.5s'
        el.style.opacity = '1'
        window.setTimeout(() => (el.style.transition = el.style.opacity = ''), 600)
      } else this.whole1(this.work)
      this.leaveWork()
    }
  }

  private clear() {
    this.live.forEach(({ word, letter }) => (word ? this.rest(word.e, true) : this.restLetter(letter!, true)))
    this.live = []
    if (this.work) this.seatWork()
  }

  /** The page has another width: the lines are measured again where they now stand. */
  private again() {
    this.drops = []
    const from = this.mode === 'reading' ? this.sentence(this.cues[this.i], this.t) : 0
    this.quiet()
    for (const c of this.cues) if (c.back.length) this.mend(c)
    this.o.onSize?.()
    if (this.mode === 'reading') void this.start(this.i, from, 0.3)
    else this.from = 0
  }

  // ---------------------------------------------------------------- words and letters

  /** Parts a line into its words (a headline into its letters), the text kept whole for a screen reader. */
  private part(c: Cue) {
    if (!c.back.length && !c.rest) {
      const head = c.el.dataset.head !== undefined
      const walk = document.createTreeWalker(c.el, NodeFilter.SHOW_TEXT)
      const texts: Text[] = []
      const at = document.createRange()
      const boxOf = (node: Text, a: number, b: number) => {
        at.setStart(node, a)
        at.setEnd(node, b)
        return at.getClientRects()[0] ?? at.getBoundingClientRect()
      }
      const wide: number[] = []
      while (walk.nextNode()) if (!walk.currentNode.parentElement!.closest('.sr-only') && walk.currentNode.textContent!.trim()) texts.push(walk.currentNode as Text)
      let n = 0
      for (const node of texts) {
        // a word in a colour of its own (`data-ink`) dries to it
        const has = node.parentElement!.closest<HTMLElement>('[data-ink]')
        const own = has ? getComputedStyle(has).color.match(/[\d.]+/g)?.slice(0, 3).map(Number) : undefined
        const read = document.createElement('span')
        read.className = 'sr-only'
        read.textContent = node.textContent
        const seen = document.createElement('span')
        seen.className = 'ws'
        seen.setAttribute('aria-hidden', 'true')
        // its lines break where they broke whole (the browser balances whole lines, not parted ones)
        let was = -1e9
        let k0 = 0
        node.textContent!.split(/(\s+)/).forEach((s) => {
          const from = k0
          k0 += s.length
          if (!s.trim()) return
          const box = boxOf(node, from, from + s.length)
          if (from) seen.append(was > -1e9 && box.top > was + box.height * 0.5 ? document.createElement('br') : ' ')
          was = box.top
          if (head) for (let j = 0, p = from; p < from + s.length; j++, p += [...s][j - 1].length) wide.push(boxOf(node, p, p + [...s][j].length).width)
          const a = (c.line.w[2 * n] ?? c.line.dur * 100) / 100
          const b = (c.line.w[2 * n + 1] ?? c.line.dur * 100) / 100
          n++
          const e = document.createElement('span')
          seen.append(e)
          if (!head) {
            e.className = 'wd'
            e.textContent = s
            return void c.words.push({ e, a, b, x: 0, y: 0, w: 0, h: 0, own })
          }
          e.className = 'hw'
          const all = [...s]
          all.forEach((ch, k) => {
            const box = document.createElement('i')
            const l = document.createElement('b')
            l.textContent = ch
            box.append(l)
            e.append(box)
            c.letters.push({ box, e: l, a: a + ((b - a) * k) / all.length, d: Math.max(0.34, (b - a) * 0.7), x: 0, y: 0, w: 0, h: 0, own })
          })
        })
        node.replaceWith(read, seen)
        c.back.push(() => {
          read.remove()
          seen.replaceWith(node)
        })
      }
      if (c.letters.length) {
        // each letter's place is its Black's in the word (its kerning too), so the line stands still while they swell
        c.letters.forEach((l, k) => (l.box.style.width = `${wide[k]}px`))
      }
      const ring = c.id.startsWith('p') ? c.block.querySelector('.ed-verse-art textPath') : null
      if (ring) {
        const was = [...ring.childNodes]
        const text = [...(ring.textContent ?? '')]
        const said = document.createElementNS('http://www.w3.org/2000/svg', 'tspan')
        const rest = document.createElementNS('http://www.w3.org/2000/svg', 'tspan')
        said.setAttribute('class', 'is-said')
        rest.setAttribute('class', 'is-rest')
        rest.textContent = text.join('')
        ring.replaceChildren(said, rest)
        c.ring = { said, rest, text }
        c.back.push(() => {
          ring.replaceChildren(...was)
          c.ring = null
        })
      }
    }
    const y = scrollY
    for (const w of c.words) {
      const r = w.e.getBoundingClientRect()
      w.x = r.x + r.width / 2
      w.y = r.y + r.height / 2 + y
      w.w = r.width
    }
    if (c.words.length) {
      const sizes = new Map<Element, number>()
      for (const w of c.words) {
        const p = w.e.parentElement!
        if (!sizes.has(p)) sizes.set(p, parseFloat(getComputedStyle(p).fontSize))
        w.h = sizes.get(p)!
      }
    }
    for (const l of c.letters) {
      const r = l.box.getBoundingClientRect()
      l.x = r.x + r.width / 2
      l.y = r.y + r.height / 2 + y
      l.w = r.width
      l.h = r.height
    }
  }

  private whole(c: Cue) {
    c.words.forEach((w) => this.rest(w.e, true))
    c.letters.forEach((l) => this.restLetter(l, true))
  }

  private mend(c: Cue) {
    const gone = new Set(c.words.map((w) => w.e))
    this.live = this.live.filter((x) => !x.word || !gone.has(x.word.e))
    c.back.forEach((f) => f())
    c.back = []
    c.words = []
    c.letters = []
  }
}

/** The lines of a story, once (a file of its own each: only a visitor of that story asks for it). */
const FILES = import.meta.glob<{ default: Record<string, Line> }>('../content/read-along/*.json')
export const linesOf = (id: string) => {
  const ask = FILES[`../content/read-along/${id}.json`]
  return ask ? Promise.race([ask().then((m) => m.default), wait(8000)]) : Promise.resolve(undefined)
}
