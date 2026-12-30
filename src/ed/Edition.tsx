/**
 * The editorial edition (the approved boards, desktop and phone, 2026-12-19): one page that never reloads. The wheel,
 * the paper and the music stay; only the story changes.
 *
 * - The home page. A1, the arrival: BECOMING drawn out of its construction lines, the wheel rising under it like the
 *   sun, his portrait blooming at its heart. A2: the visitor's scroll (GSAP Observer), the arrow keys or Page Up and
 *   Down turn the wheel one story a step; a finger or the mouse drags it, and it glides on into place; a name lights
 *   under the mouse and takes a click. The story at the top prints its work into the heart, its name grows from
 *   Imbue's hairline to its Black, his line follows, and its number turns on the song's beat with its note.
 * - Entering a story (A3, A4): the wheel slides to the left edge (computers) or sinks to the foot (phones) and waits
 *   there while the story is read, counting its passages (Story.tsx for I believe, Tale.tsx for the other eleven). The
 *   address follows (#believe), so Back and a shared link work; the music follows the director.
 * - Story into story (B2, D2): the next story's colour, or its night, spreads over the page (spread.ts) from Next, from
 *   its name in the Menu, or as the page carries on past the end; the wheel turns to it; the story opens out of it.
 *   Night stories (The Breaking) stand on his dark paper, Beyond the Interface and Still becoming on black.
 *
 * The wheel is moved by GSAP through its pose (wheel.ts), never by React, which holds only what is rendered. Calm by
 * default; with reduced motion every screen is its still.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { gsap } from 'gsap'
import { Observer } from 'gsap/Observer'
import { audio } from '../audio/engine'
import { go } from '../director/director'
import { CHAPTER_INDEX, WELCOME } from '../content/story'
import { typeset } from '../content/typeset'
import { drawn, measure, X, Y, type AX, type AY, type Frame } from './frame'
import { NAME_BAND, Wheel, type Pose } from './wheel'
import { RING } from './geo'
import { STORIES } from './stories'
import { ahead, arrive, loadBloom, wait } from './arrive'
import { GROUND_NIGHT, opening, rise } from './art'
import { construction, fitBlack, fontsReady } from './type'
import { Story, type Where } from './Story'
import { Tale } from './Tale'
import { groundOf, isDark, riseInto, type Night } from './Turn'
import { preloadSpread, spreadIn, spreadOut, spreadOf, type Pt } from './spread'
import { Reveal, warm } from '../mark/Reveal'
import './ed.css'

gsap.registerPlugin(Observer)

/** What the rest of the site may ask of the edition (the Menu's list of stories). */
export interface EdApi {
  /** Story i, its colour spreading from its name in the Menu (B2); `covered`: the Menu's spread already covers the
   * screen. */
  open: (i: number, covered?: boolean) => void
  /** The story open or at the top of the wheel (null at the arrival) and the beat being read in it, for the exhibition. */
  where: () => { index: number | null; beat: number }
  /** The navigation (the Menu): the home page's wheel, turned to the story being read. */
  wheel: () => void
  /** Where the arrival's wheel stands (CSS pixels, degrees), for the light that falls on it (house/House.tsx). */
  ring: () => { x: number; y: number; r: number; turn: number }
}

/** Where the edition opens: a link into a story (#believe-12) or the chapter the exhibition was showing. */
export interface Start {
  index: number
  beat: number
}

const BELIEVE = STORIES.findIndex((s) => s.id === 'believe')
const HINT_KEY = 'becoming.edTurned'

/** The approved boards' places for the wheel: its centre in board pixels, its scale, and how each is anchored. */
type Spot = readonly [number, number, number, AX, AY]
const SPOT = {
  a1: [720, 850, 3.6, 'c', 'b'],
  a2: [720, 488, 2.75, 'c', 'm'],
  a3: [-70, 470, 3.3, 'l', 'm'],
  index: [-330, 450, 3.9, 'l', 'm'],
  pa1: [195, 640, 1.89, 'c', 'b'],
  pa2: [195, 560, 1.89, 'c', 'm'],
  pa3: [195, 930, 1.9, 'c', 'b'],
  foot: [195, 1065, 2.6, 'c', 'b'],
} as const satisfies Record<string, Spot>
type SpotId = keyof typeof SPOT

const poseAt = (F: Frame, id: SpotId, rot: number): Pose => {
  const [x, y, s, ax, ay] = SPOT[id]
  return { x: X(F, x, ax), y: Y(F, y, ay), s: s * F.u, rot }
}

/** The home page's place: 0 is the arrival (A1, the Awakening at the top); from 1 the stories turned to the top
 * (A2), round and round (13 is the Awakening again). */
const activeOf = (pos: number) => (pos === 0 ? 1 : pos % 12)
/** The story at the top where the wheel has turned `n` stories on from the first, either way round. */
const storyAt = (n: number) => ((n % 12) + 12) % 12
const homeRot = (pos: number) => -30 * Math.max(1, pos)
/** The place where story i is at the top, nearest the wheel's turn `rot`. */
function posFor(i: number, rot: number) {
  const base = ((i % 12) + 12) % 12
  let p = base + 12 * Math.round((-rot / 30 - base) / 12)
  while (p < 1) p += 12
  return p
}
/** `r` by whole turns nearest `from`, so the wheel turns the short way. */
const nearTurn = (r: number, from: number) => r + 360 * Math.round((from - r) / 360)
/** The names round the home wheel reach this far from its centre (wheel units): a phone's A2 keeps them clear. */
const NAMES_OUT = 140
/** How the home page's wheel glides into place once a drag lets go of it: its pace and ease (stepTo). */
type Glide = { duration: number; ease: string }
type Finger = { touch: number; x: number; y: number; t: number; pick: number }

/** A spread over the screen, or its time run out: a move never waits for ever on a picture, the network or a shader
 * (a spread takes 1.5 s; its bloom waits at most 2.5 s for three.js and 2.5 s more for its pictures). */
const covered = (spread: Promise<void>) => Promise.race([spread.catch(() => undefined), wait(8000)])

/** The feet of the night and of the paper's dawn (art.json): the two rises that are not a story's colour. */
const NIGHT_FOOT = rise('night', 'd').foot.toLowerCase()
const DAWN_FOOT = rise('dawn', 'd').foot.toLowerCase()

export default function Edition({
  motion,
  paused,
  start,
  root,
  api,
  menuOpen,
  onMenu,
  onExhibition,
  onStudio,
  held = false,
  barDelay = 200,
  bloomAt = 900,
}: {
  motion: boolean
  /** A dialog is open over the edition (the Menu, the credits): the wheel does not turn. */
  paused: boolean
  start: Start | null
  /** The page (App's main), where the narrator listens for the passage being read. */
  root: RefObject<HTMLElement | null>
  api: RefObject<EdApi | null>
  menuOpen: boolean
  onMenu: () => void
  /** To the exhibition, at the story being read (App reads it from the api); absent where it cannot run. */
  onExhibition?: () => void
  /** I create: his watercolour studio. */
  onStudio?: () => void
  /** The opening (Opening.tsx) is over the page: the arrival waits for its curtain to lift. */
  held?: boolean
  /** ms from the arrival to the top bar's drawing: 0.2 s, or 0.7 s after the opening, as its curtain's edge leaves the
      bar. */
  barDelay?: number
  /** ms from the edition's mount to fetching the bloom (three.js): 0.9 s, or once the opening's logo is drawn, so its
      drawing has the page to itself. */
  bloomAt?: number
}) {
  const edRef = useRef<HTMLDivElement>(null)
  /** Classes the page sets on itself between renders (a turn, the zone, a picture under the wheel): written into the
   * className React gives it too, so a render never drops one. */
  const flags = useRef(new Set<string>())
  const flag = useCallback((name: string, on: boolean) => {
    if (on) flags.current.add(name)
    else flags.current.delete(name)
    edRef.current?.classList.toggle(name, on)
  }, [])
  const homeRef = useRef<HTMLDivElement>(null)
  const a1Ref = useRef<HTMLDivElement>(null)
  const a2Ref = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLHeadingElement>(null)
  const lineRef = useRef<HTMLParagraphElement>(null)
  const countRef = useRef<HTMLSpanElement>(null)
  const hintRef = useRef<HTMLParagraphElement>(null)
  const storyRef = useRef<HTMLDivElement>(null)
  const wheelHost = useRef<HTMLDivElement>(null)
  const footRef = useRef<HTMLDivElement>(null)
  const nightRef = useRef<HTMLDivElement>(null)
  /** The next story's colour or night spreading over the page (spread.ts). */
  const coverRef = useRef<HTMLDivElement>(null)
  /** Copies the wheel into the night again (computers, at the end of a story), after it changes. */
  const nightCopy = useRef<(() => void) | null>(null)
  const wheelRef = useRef<Wheel | null>(null)
  /** The wheel's names beside a story, as targets (placePicks). */
  const picksRef = useRef<HTMLElement>(null)
  /** The home page's wheel lights the name under the mouse again, once a move has ended (the gestures' effect). */
  const hoverAgain = useRef<(() => void) | null>(null)

  // Where it opens: a link into I believe opens the story at its passage; a link to another story turns the home
  // page to it; otherwise the arrival.
  const [first] = useState(() => {
    const i = start?.index ?? -1
    // the opening film and the Awakening open as stories only by name (#film); from the exhibition's first screens, the
    // arrival
    const named = i >= 0 && new RegExp(`^#${STORIES[i].id}(-\\d+)?$`).test(location.hash)
    if (i >= 0 && STORIES[i]?.open && (i > 1 || named)) return { view: 'story' as const, pos: posFor(i, 0), beat: start!.beat > 0 ? start!.beat : null, story: i }
    return { view: 'home' as const, pos: 0, beat: null, story: BELIEVE }
  })
  const [view, setView] = useState<'home' | 'story'>(first.view)
  const [pos, setPos] = useState(first.pos)
  const [entering, setEntering] = useState(false)
  const [beat, setBeat] = useState<number | null>(first.beat)
  /** The story on the page (its index in STORIES). */
  const [shown, setShown] = useState(first.story)
  /** phones: the whole wheel is up over the story being read, which waits under it at its place (lift … keep, drop) */
  const [up, setUp] = useState(false)
  /** The finger that brought it up, for the wheel's own hand to go on with (the gestures' effect): where it went down,
   * when, and the neighbour's name it went down on (-1: none). */
  const lifted = useRef<Finger | null>(null)
  const [phone, setPhone] = useState(() => measure().phone)
  const [fontsIn, setTyped] = useState(false)
  /** The faces are in and nothing is over the page: the arrival may begin. */
  const typed = fontsIn && !held
  const sound = useSyncExternalStore(audio.subscribe, () => (audio.enabled ? (audio.blocked ? 'tap' : 'on') : 'off'))

  const frames = useRef({ home: measure('home'), story: measure('story') })
  const st = useRef({
    pos: first.pos,
    story: first.story,
    /** A move is under way (begin … end). */
    busy: false,
    /** The move under way, by number: a move's later steps act only while it is still the one under way. */
    move: 0,
    /** The move under way cannot be cut short (a spread covering the screen, a story fading out). */
    hard: false,
    /** What the visitor asked for while it could not be done (the latest ask): done as soon as it can be. */
    next: null as (() => void) | null,
    /** A step of the home page's wheel asked for while it turned: taken when it has turned. */
    queued: 0,
    /** The screen changed size while a move was under way (a phone turned): the wheel is put in its place when it ends. */
    stale: false,
    lastWheel: 0,
    streamUsed: true,
    turned: 0,
    arrived: false,
    step: first.beat ?? 0,
    countTimer: 0,
    hintTimer: 0,
    /** The wheel resting on a story: its opening work asked for (restOn). */
    restTimer: 0,
    /** When the wheel turns cream within a spread, or back. */
    nightTimer: 0,
    /** The story under the whole wheel is put out of reach (lift). */
    inertTimer: 0,
    tl: null as gsap.core.Timeline | null,
    /** The colour at the top of the screen as the page carries on into the next story (Carry), or null. */
    zone: null as string | null,
    /** The whole wheel is up over the story (`up`, at once). */
    up: false,
    /** The story last told at the top of the home page's wheel (tell). */
    told: -1,
    /** What the story last asked of the wheel at its foot (onWhere, onNight), given back when it goes on (keep). */
    where: null as Where | null,
    night: null as Parameters<Night> | null,
  })
  const live = useRef({ motion, phone, view })
  useLayoutEffect(() => {
    live.current = { motion, phone, view }
  })

  /** A story's work at the heart, arriving as one of his clips blooms (arrive.ts). */
  const heartIn = useCallback((layer: HTMLDivElement, img: HTMLImageElement, arr: string) => arrive(layer, img, arr, live.current.motion, 1.8), [])

  /** The board pixel and the screen's spare room, for the CSS (ed.css): the home page's own on phones. */
  const setVars = useCallback(() => {
    const put = (el: HTMLElement | null, F: Frame) => {
      if (!el) return
      el.style.setProperty('--u', String(F.u))
      el.style.setProperty('--ox', `${F.ox}px`)
      el.style.setProperty('--oy', `${F.oy}px`)
      el.style.setProperty('--cl', `${F.ox / 2}px`)
    }
    put(edRef.current, frames.current.story)
    put(homeRef.current, frames.current.home)
  }, [])

  /** The wheel's place on the home page at `p`. On a phone the names keep clear of a tall story's words. */
  const homePose = (p: number): Pose => {
    const F = frames.current.home
    const ph = live.current.phone
    const pose = poseAt(F, ph ? (p ? 'pa2' : 'pa1') : p ? 'a2' : 'a1', homeRot(p))
    const col = a2Ref.current
    if (ph && p && col) {
      const bottom = col.offsetTop + col.offsetHeight
      const need = bottom + 14 + NAMES_OUT * pose.s
      if (need > pose.y) {
        pose.y = need
        const low = F.H - 30 * F.u
        if (pose.y > low) {
          pose.s = Math.max(1.3 * F.u, (low - bottom - 14) / NAMES_OUT)
          pose.y = bottom + 14 + NAMES_OUT * pose.s
        }
      }
    }
    // the hint stands under the ring's foot, clear of its mark; where a short screen has no room there, it is left out
    if (ph && p && hintRef.current) {
      const under = pose.y + RING * pose.s + 9
      hintRef.current.style.top = `${under}px`
      hintRef.current.style.display = under + 14 > F.H ? 'none' : ''
    }
    return pose
  }
  /** The wheel's place beside a story: the left edge (computers), the foot (phones); the story at 3 o'clock or the top. */
  const storyPose = (i: number, from: number): Pose =>
    poseAt(frames.current.story, live.current.phone ? 'foot' : 'index', nearTurn(live.current.phone ? -30 * i : 90 - 30 * i, from))

  // The edition owns the page while it is shown: paper, light colours, and no scroll on the home page.
  useLayoutEffect(() => {
    const h = document.documentElement
    h.classList.add('ed-on')
    const restore = history.scrollRestoration
    history.scrollRestoration = 'manual'
    return () => {
      h.classList.remove('ed-on', 'ed-lock')
      history.scrollRestoration = restore
    }
  }, [])
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('ed-lock', view === 'home')
  }, [view])

  // The page's ground: his paper, The Breaking's night (his dark paper), or the black of Beyond the Interface and Still
  // becoming; the page behind it too, so nothing shows paper as it scrolls.
  const ground = view === 'story' && !up ? groundOf(STORIES[shown].id) : 'paper'
  useLayoutEffect(() => {
    const h = document.documentElement
    h.classList.toggle('ed-g-night', ground === 'night')
    h.classList.toggle('ed-g-black', ground === 'black')
    return () => h.classList.remove('ed-g-night', 'ed-g-black')
  }, [ground])

  // The music and the address of where it opens (the director carries the music, App.tsx).
  useEffect(() => {
    go(first.view === 'story' ? first.story : CHAPTER_INDEX.awakening, { instant: true })
    preloadSpread()
  }, [first.view, first.story])

  useEffect(() => {
    // not while the House of Light has the screen
    if (held && bloomAt < 0) return
    // the bloom (three.js) loaded while the page is quiet, before a tap starts the songs loading too
    const t = live.current.motion ? window.setTimeout(() => void loadBloom(), bloomAt < 0 ? 5000 : bloomAt) : 0
    return () => window.clearTimeout(t)
    // `held` only matters where there is a house (bloomAt < 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bloomAt < 0 && held])

  // The first state of the home page's layers (GSAP moves them from here).
  useLayoutEffect(() => {
    setVars()
    const p = st.current.pos
    gsap.set(a1Ref.current, { autoAlpha: p === 0 ? 1 : 0 })
    gsap.set(a2Ref.current, { autoAlpha: p === 0 ? 0 : 1 })
    if (first.view === 'story') gsap.set(homeRef.current, { autoAlpha: 0 })
    if (countRef.current && p > 0) countRef.current.textContent = STORIES[activeOf(p)].n
    let retired = false
    try {
      retired = !!localStorage.getItem(HINT_KEY)
    } catch {
      // private mode: shown
    }
    st.current.turned = retired ? 3 : 0
    gsap.set(hintRef.current, { autoAlpha: retired || p === 0 ? 0 : 1 })
    // only once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Couture's faces, then BECOMING is fitted and the arrival can begin. The top bar's drawing is planned while the
  // page waits for them, or else just before the arrival, never in one of its frames (a level's first plan takes some
  // milliseconds: mark/Reveal.tsx warm).
  useEffect(() => {
    let on = true
    const plan = () => {
      if (live.current.motion) warm('Mobile', 'bar')
    }
    const idle = window.requestIdleCallback?.(plan)
    void fontsReady().then(() => {
      if (!on) return
      try {
        plan()
      } catch {
        // a plan that fails leaves the logo to be planned as it draws; the page still arrives
      }
      setTyped(true)
    })
    return () => {
      on = false
      if (idle !== undefined) window.cancelIdleCallback(idle)
    }
  }, [])
  const fit = useMemo(() => (typed ? (phone ? fitBlack('BECOMING', 330, 128) : fitBlack('BECOMING', 700, 112)) : null), [typed, phone])
  // His logo in the top bar is drawn as the page arrives, with A1's first lines once the faces are in (mark/Reveal.tsx,
  // the bars' cut: 1.9 s), whichever story the page opens on; once. Unseen until then.
  const [markPlay, setMarkPlay] = useState(0)
  useEffect(() => {
    if (!typed || !motion || markPlay) return
    const id = window.setTimeout(() => setMarkPlay(1), barDelay)
    return () => window.clearTimeout(id)
  }, [typed, motion, markPlay, barDelay])
  const B = phone ? { w: 390, h: 844, cx: 195, x0: 18, x1: 372, r: 4.5 } : { w: 1440, h: 900, cx: 720, x0: 40, x1: 1400, r: 5.5 }

  // The wheel: one for the edition, made again only when the layout changes between computer and phone.
  useLayoutEffect(() => {
    const host = wheelHost.current
    if (!host) return
    const w = new Wheel(host, phone, 'w')
    wheelRef.current = w
    const s = st.current
    if (live.current.view === 'story' && !s.up) {
      w.setActive(s.story)
      w.setMode(phone ? 'foot' : 'index')
      w.mix.index = 1
      Object.assign(w.pose, storyPose(s.story, 90))
    } else {
      w.setActive(activeOf(s.pos))
      w.setMode('home')
      const p = homePose(s.pos)
      // the arrival brings it up from below the page
      if (!s.arrived && live.current.motion && s.pos === 0) p.y += frames.current.home.H * 0.62
      else w.setHeart(STORIES[activeOf(s.pos)].id, heartIn)
      Object.assign(w.pose, p)
    }
    w.apply(true)
    // A move of the wheel's own under way as the layout changed (a phone turned to a computer's layout or back, in a
    // step, a glide, the slide to a story's edge or the way back): its tween went with the old wheel, and this one
    // stands where it was going, so the move is over (2026-12-22: else the page stayed busy, and a tap on the chosen
    // name, the keys and the mouse wheel did nothing until a drag). A move that cannot give way ends on its own. Ended
    // after this commit, since its end may take the next step.
    const id = s.move
    const over = s.busy && !s.hard ? requestAnimationFrame(() => fns.current.end(id)) : 0
    return () => {
      cancelAnimationFrame(over)
      gsap.killTweensOf([w.pose, w.mix])
      w.destroy()
      wheelRef.current = null
    }
    // the wheel follows the layout only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone])

  // A1, the arrival (once, when the faces are in): the construction lines draw out from the centre, BECOMING grows
  // from Imbue's hairline to its Black, the wheel rises like the sun and his portrait blooms at its heart.
  useLayoutEffect(() => {
    const s = st.current
    const w = wheelRef.current
    const el = edRef.current
    if (!fit || !w || !el || s.arrived) return
    s.arrived = true
    if (live.current.view !== 'home' || s.pos !== 0 || !live.current.motion) {
      if (live.current.view === 'home') {
        w.setHeart(STORIES[activeOf(s.pos)].id, heartIn)
        restOn(activeOf(s.pos), 1500)
      }
      return
    }
    restOn(activeOf(0), 3200)
    const target = homePose(0)
    const a1 = el.querySelector('.ed-a1')!
    const tl = gsap.timeline()
    // every line starts at the centre (type.ts construction) and draws out to its end
    tl.from(a1.querySelectorAll('.cl-l'), { attr: { x2: B.cx }, duration: 1.5, ease: 'power2.inOut' }, 0)
    tl.from(a1.querySelectorAll('.cl-c, .cl-d'), { attr: { r: 0 }, duration: 0.7, ease: 'back.out(2)', stagger: 0.06 }, 0.95)
    tl.from(a1.querySelectorAll('.cl-t'), { opacity: 0, duration: 0.3, stagger: { each: 0.01, from: 'center' } }, 1.05)
    tl.fromTo(a1.querySelector('.ed-a1-title'), { fontWeight: 100, opacity: 0 }, { fontWeight: 900, opacity: 1, duration: 2.1, ease: 'power2.inOut' }, 0.35)
    tl.from(a1.querySelector('.ed-a1-kick'), { opacity: 0, y: 12, duration: 1.1, ease: 'power3.out' }, 0.2)
    tl.from(a1.querySelector('.ed-a1-welcome'), { opacity: 0, y: 16, duration: 1.3, ease: 'power3.out' }, 1.7)
    tl.to(w.pose, { y: target.y, duration: 2.6, ease: 'expo.out', onUpdate: () => w.apply() }, 0.45)
    tl.call(() => w.setHeart(STORIES[1].id, heartIn), [], 1.3)
    s.tl = tl
    // once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fit])

  /** The story at the top: its name grows from hairline to Black, his line follows; its number turns on the beat. */
  const storyIn = (i: number, m: boolean) => {
    const name = nameRef.current
    const line = lineRef.current
    const count = countRef.current
    if (!name || !line || !count) return
    st.current.told = i
    window.clearTimeout(st.current.countTimer)
    if (!m) {
      count.textContent = STORIES[i].n
      gsap.set([name, line, count], { clearProps: 'opacity,transform,fontWeight' })
      audio.navNote(i, 0.4)
      return
    }
    gsap.fromTo(name, { fontWeight: 100, opacity: 0.25 }, { fontWeight: 900, opacity: 1, duration: 1.1, ease: 'power2.out', overwrite: true })
    gsap.fromTo(line, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.15, ease: 'power3.out', overwrite: true })
    const b = audio.pulse()
    const wait = b ? (b.next < 0.12 ? b.next + b.beat : b.next) : 0.12
    st.current.countTimer = window.setTimeout(() => {
      count.textContent = STORIES[i].n
      gsap.fromTo(count, { opacity: 0.25 }, { opacity: 1, duration: 0.35, ease: 'power1.out' })
      audio.navNote(i, 0.4)
    }, wait * 1000)
  }

  /** The home page's wheel answers the hand: on the home page, and up over a story. */
  const free = () => live.current.view === 'home' || st.current.up
  /** The story at place p told at the top as a finger turns the wheel, before it is let go of. */
  const tell = (p: number) => {
    const at = p < 1 ? p + 12 * Math.ceil((1 - p) / 12) : p
    const i = activeOf(at)
    if (st.current.told === i) return
    wheelRef.current?.setActive(i)
    flushSync(() => setPos(at))
    storyIn(i, live.current.motion)
  }

  // One move at a time (the artist, 2026-12-21: "When selecting story, I can't go back to navigation wheel and select
  // another story, it sticks"; "the navigation wheel needs to be effortless and UX should be easy to use"). Every move
  // (a step of the wheel, entering, story into story, back to the wheel) has its number, and its later steps (a spread
  // that has covered the screen, a timeline's end) act only while it is still the move under way. A move that can be cut
  // short (the wheel turning or sliding, a spread lifting) gives way at once to the next; one that cannot (a spread
  // covering the screen, a story fading out) keeps what the visitor asks meanwhile and does it as soon as it can (the
  // latest ask). So nothing the visitor asks is dropped, and no move is left half made.
  /** A new move: the one under way, if any, is over (its later steps will not act). The wheel's names take the pointer
   * again once the wheel stands still. */
  const begin = (hard: boolean) => {
    const s = st.current
    s.busy = true
    s.hard = hard
    picksRef.current?.removeAttribute('data-placed')
    // the names move: none stays lit where the mouse no longer is
    wheelRef.current?.setHover(-1)
    return ++s.move
  }
  /** Move `id` has done what cannot be cut short: what was asked meanwhile is done now. */
  const soften = (id: number) => {
    const s = st.current
    if (id !== s.move || !s.hard) return
    s.hard = false
    const next = s.next
    s.next = null
    next?.()
  }
  /** Move `id` is over (if it is still the one under way): what was asked meanwhile is done, a step of the wheel
   * asked for as it turned is taken, and the wheel's names beside a story take the pointer where they now stand. */
  const end = (id: number) => {
    const s = st.current
    if (id !== s.move) return
    s.busy = false
    s.hard = false
    // the screen changed size as it moved (a phone turned): the wheel to its place in this frame, not the old one's
    // (2026-12-22: else it stood where the old orientation had it, half off the screen, until the next step)
    const w = wheelRef.current
    if (s.stale && w) {
      Object.assign(w.pose, fns.current.free() ? homePose(s.pos) : storyPose(s.story, w.pose.rot))
      w.apply(true)
    }
    s.stale = false
    const next = s.next
    s.next = null
    const q = s.queued
    s.queued = 0
    if (next) return next()
    if (q && free()) return request(q)
    placePicks()
    hoverAgain.current?.()
  }
  /** What the visitor asks (a tap, a key, the Menu, the address): done now, or once the move under way can give way. */
  const ask = (fn: () => void) => {
    const s = st.current
    if (s.hard) s.next = fn
    else fn()
  }

  /** The wheel beside a story takes the visitor on (the artist, 2026-12-21: "I can't go back to navigation wheel and
   * select another story"): its names are targets where they stand (wheel.ts nameBox), placed when the wheel is still.
   * The story's own name (and the ring by it) goes back to the wheel, turned to the story; on computers its
   * neighbours' names go straight into those stories, and on phones too (2026-12-23). Nothing is drawn. */
  const placePicks = () => {
    const host = picksRef.current
    const w = wheelRef.current
    if (!host || !w) return
    // phones: where a finger takes hold of the wheel in a story, from over its name to the foot of the screen, also
    // while the wheel moves
    const rim = host.querySelector<HTMLElement>('.ed-rim')
    if (rim && live.current.view === 'story') {
      const p = storyPose(st.current.story, w.pose.rot)
      rim.style.top = `${(p.y - (RING + 15) * p.s).toFixed(1)}px`
    }
    if (live.current.view !== 'story' || st.current.up || st.current.busy) return host.removeAttribute('data-placed')
    for (const b of host.querySelectorAll<HTMLElement>('[data-pick]')) {
      const box = w.nameBox(Number(b.dataset.pick))
      b.style.display = box ? '' : 'none'
      if (!box) continue
      b.style.width = `${box.w.toFixed(1)}px`
      b.style.height = `${box.h.toFixed(1)}px`
      b.style.transform = `translate(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px) rotate(${box.rot.toFixed(2)}deg) translate(${box.l.toFixed(1)}px, ${box.t.toFixed(1)}px)`
    }
    host.setAttribute('data-placed', '')
  }

  /** The wheel rests on story i (`after` ms from now, if it is still there): its opening work is asked for quietly, so
   * going in finds it here. A wheel turned through quickly asks for none. */
  const restOn = (i: number, after: number) => {
    const s = st.current
    window.clearTimeout(s.restTimer)
    s.restTimer = window.setTimeout(() => {
      if (free() && activeOf(st.current.pos) === i) void ahead(opening(STORIES[i].id, live.current.phone))
    }, after)
  }

  /** Turns the home page to place `p` (one story a step). `glide`: the wheel let go of after a drag, gliding on into
   * place at this pace: the same step for the story it settles on, and only back into place on the story it was on. */
  const stepTo = (p: number, glide?: Glide) => {
    const w = wheelRef.current
    const s = st.current
    if (!w || (p === s.pos && !glide) || !free()) return
    const was = s.pos
    const m = live.current.motion
    const id = begin(false)
    // the arrival or the way back from a story, to its end at once (its own end no longer counts); a step asked for
    // before this one no longer counts
    s.tl?.progress(1)
    s.tl = null
    s.queued = 0
    // the wheel turns (after the story's name is in: on a phone the wheel keeps clear of it, homePose)
    const turn = () => {
      const to = homePose(p)
      const settle = () => end(id)
      if (m || glide) gsap.to(w.pose, { ...to, ...(glide ?? { duration: 0.9, ease: 'power3.inOut' }), overwrite: true, onUpdate: () => w.apply(), onComplete: settle })
      else {
        gsap.killTweensOf(w.pose)
        Object.assign(w.pose, to)
        w.apply()
        settle()
      }
    }
    if (p === was) {
      if (p > 0) {
        tell(p)
        w.setHeart(STORIES[activeOf(p)].id, heartIn)
      }
      return turn()
    }
    s.pos = p
    const i = activeOf(p)
    flushSync(() => setPos(p))
    w.setActive(i)
    w.setHeart(STORIES[i].id, heartIn)
    // 0.6 s after the step has settled
    restOn(i, (glide?.duration ?? 0.9) * 1000 + 600)
    turn()
    // A1 and A2 cross over
    if ((was === 0) !== (p === 0)) {
      gsap.to(a1Ref.current, { autoAlpha: p === 0 ? 1 : 0, duration: m ? 0.5 : 0, delay: m && p === 0 ? 0.3 : 0, overwrite: true })
      gsap.to(a2Ref.current, { autoAlpha: p === 0 ? 0 : 1, duration: m ? 0.6 : 0, delay: m && p !== 0 ? 0.25 : 0, overwrite: true })
    }
    if (p === 0) s.told = -1
    else if (s.told !== i) storyIn(i, m)
    // the hint stands under A2 (never over the arrival's portrait) until the wheel has been turned three times
    // (remembered)
    s.turned++
    gsap.to(hintRef.current, { autoAlpha: s.turned < 3 && p > 0 ? 1 : 0, duration: m ? 0.6 : 0, overwrite: true })
    if (s.turned === 3) {
      try {
        localStorage.setItem(HINT_KEY, '1')
      } catch {
        // private mode
      }
    }
  }

  /** One step in `dir`, or the next one once the step under way has settled. */
  const request = (dir: number) => {
    const s = st.current
    if (!free()) return
    if (s.busy) {
      s.queued = dir
      return
    }
    stepTo(Math.max(0, s.pos + dir))
  }

  /** The home page's wheel to place p, the short way round (a drag let go of, a name chosen). A place before the first
   * (the arrival's) is the same story a whole turn on, and the wheel's turn moves on by that whole turn too, unseen. */
  const turnTo = (p: number, glide?: Glide) => {
    const w = wheelRef.current
    if (!w || !free()) return
    const k = p < 1 ? Math.ceil((1 - p) / 12) : 0
    w.pose.rot -= 360 * k
    stepTo(p + 12 * k, glide)
  }

  /** A story's name on the home page's wheel, clicked or tapped (at `at`): the wheel turns to it, the short way round.
   * The chosen story's own name, once the wheel stands still on it, takes the visitor in, as Enter does. */
  const choose = (i: number, at: Pt) => {
    const w = wheelRef.current
    const s = st.current
    if (!w || !free()) return
    if (s.pos > 0 && activeOf(s.pos) === i) {
      if (!s.busy || s.up) enter(i, null, true, at)
      return
    }
    // story i's place nearest the wheel's turn now
    turnTo(i + 12 * Math.round((-w.pose.rot / 30 - i) / 12))
  }

  /** The wheel from the home page to its place beside story i (A3): a slide to the left edge (computers) or a sink to
   * the foot (phones). Resolves when it is there (never, if a later move cuts it short). */
  const slideIn = (i: number, m: boolean) =>
    new Promise<void>((done) => {
      const w = wheelRef.current
      const s = st.current
      if (!w) return done()
      const ph = live.current.phone
      const r0 = w.pose.rot
      const end = storyPose(i, r0)
      if (!m) {
        gsap.killTweensOf([w.pose, w.mix])
        Object.assign(w.pose, end)
        w.mix.index = 1
        w.setMode(ph ? 'foot' : 'index')
        w.apply(true)
        return done()
      }
      const mid = poseAt(frames.current.story, ph ? 'pa3' : 'a3', ph ? end.rot : nearTurn(35 - 30 * i, r0))
      const tl = gsap.timeline({ onComplete: () => done() })
      tl.to(w.pose, { ...mid, duration: 1.0, ease: 'power2.inOut', onUpdate: () => w.apply() })
      tl.to(w.pose, { ...end, duration: 1.2, ease: 'power3.inOut', onUpdate: () => w.apply() })
      if (ph) {
        tl.to(w.mix, { index: 1, duration: 0.6, ease: 'power1.out', onUpdate: () => w.apply(true) }, 0)
        tl.call(() => w.setMode('foot'), [], 1.0)
      } else {
        w.setMode('index')
        tl.fromTo(w.mix, { index: 0 }, { index: 1, duration: 1.4, ease: 'power1.inOut', onUpdate: () => w.apply(true) }, 0.5)
      }
      s.tl = tl
    })

  /** The spread over the screen (spread.ts) into story i from story `from` (-1: the home page, on paper), and the wheel
   * in cream within it where it is dark. Resolves once it covers the screen. */
  const spreadTo = (i: number, from: number, at: Pt | null, fade = false) => {
    const host = coverRef.current
    const ed = edRef.current
    const w = wheelRef.current
    if (!host || !ed || !w) return Promise.resolve()
    const m = live.current.motion
    const key = riseInto(from < 0 ? 'believe' : STORIES[from].id, STORIES[i].id)
    const dark = isDark(spreadOf(key).colour)
    flag('is-turning', true)
    flag('is-turning-dark', dark)
    // the foot wheel's markers keep the rise's colour where the turn spreads that same colour (out of a story's end on a
    // phone, onNight); any other turn fills them as the night or the paper
    if (w.el.style.getPropertyValue('--foot-rise') !== spreadOf(key).colour) w.el.style.removeProperty('--foot-rise')
    window.clearTimeout(st.current.nightTimer)
    st.current.nightTimer = window.setTimeout(() => {
      w.el.classList.toggle('is-night', dark)
      w.el.classList.toggle('is-dawn', !dark)
      // a colour that starts at the wheel itself (phones: a slide, a neighbour's name) is under it at once
    }, !m || !at ? 0 : live.current.phone && at.y > innerHeight * 0.6 ? 60 : 650)
    return spreadIn(host, key, at, m, live.current.phone, fade)
  }
  /** The story opens out of the spread. Resolves when it has lifted (never, if a later spread takes its place). */
  const spreadAway = () =>
    new Promise<void>((done) => {
      const host = coverRef.current
      const ed = edRef.current
      const w = wheelRef.current
      if (!host || !ed) return done()
      const m = live.current.motion
      // the wheel takes the story's own colours as the spread lifts
      window.clearTimeout(st.current.nightTimer)
      st.current.nightTimer = window.setTimeout(() => {
        w?.el.classList.remove('is-night', 'is-dawn')
        w?.el.style.removeProperty('--foot-rise')
      }, m ? 750 : 0)
      spreadOut(host, m, () => {
        flag('is-turning', false)
        flag('is-turning-dark', false)
        done()
      })
    })

  /** A story just opened stands at its top: a fling that carried the last story on into it can run on past scrollTo
   * (a phone's momentum, a trackpad's), which would open it part way down, a short story at its end and on into the
   * next. Held there for a moment, the scrolling hands' input set aside. */
  const holdTop = () => {
    scrollTo(0, 0)
    const until = performance.now() + 700
    let raf = 0
    const block = (e: Event) => e.cancelable && e.preventDefault()
    const stop = () => {
      cancelAnimationFrame(raf)
      removeEventListener('wheel', block)
      removeEventListener('touchmove', block)
    }
    const tick = () => {
      if (scrollY !== 0) scrollTo(0, 0)
      if (performance.now() > until) return stop()
      raf = requestAnimationFrame(tick)
    }
    addEventListener('wheel', block, { passive: false })
    addEventListener('touchmove', block, { passive: false })
    raf = requestAnimationFrame(tick)
  }

  /** Phones: the whole wheel comes up over the story being read, to its place and size on the home page (the artist,
   * 2026-12-23: "on touch, the wheel comes back up to its original position"; his approved mockup). The story waits
   * under it, unseen, at the very word: Keep reading goes on there (keep), any other story leaves it (drop, enter).
   * `finger`: the touch that brought it up, which turns it without lifting. False while a move cannot give way. */
  const lift = (finger: Finger | null) => {
    const w = wheelRef.current
    const s = st.current
    if (!w || live.current.view !== 'story' || s.up || s.hard) return false
    const m = live.current.motion
    const id = begin(false)
    s.tl?.progress(1)
    s.tl = null
    s.queued = 0
    gsap.killTweensOf([w.pose, w.mix])
    const p = posFor(s.story, w.pose.rot)
    w.pose.rot = nearTurn(w.pose.rot, homeRot(p))
    s.pos = p
    s.up = true
    lifted.current = finger
    document.documentElement.classList.add('ed-lift')
    paintZone(null)
    flushSync(() => {
      setUp(true)
      setPos(p)
    })
    w.el.classList.remove('is-dim', 'is-night', 'is-dawn')
    w.el.style.removeProperty('--foot-rise')
    footRef.current?.classList.remove('is-away')
    w.setSub('')
    w.setPassages(null)
    w.setActive(s.story)
    w.setHeart(STORIES[s.story].id, heartIn)
    // the home page as it stands there, its words already in
    window.clearTimeout(s.countTimer)
    gsap.killTweensOf([nameRef.current, lineRef.current, countRef.current])
    gsap.set([nameRef.current, lineRef.current, countRef.current], { clearProps: 'opacity,transform,fontWeight' })
    if (countRef.current) countRef.current.textContent = STORIES[s.story].n
    s.told = s.story
    gsap.set(a1Ref.current, { autoAlpha: 0, overwrite: true })
    gsap.set(a2Ref.current, { autoAlpha: 1, overwrite: true })
    gsap.set(hintRef.current, { autoAlpha: 0, overwrite: true })
    gsap.to(homeRef.current, { autoAlpha: 1, duration: m ? 0.35 : 0, delay: m ? 0.1 : 0, overwrite: true })
    w.setMode('home')
    const { x, y, s: size, rot } = homePose(p)
    if (!m) {
      Object.assign(w.pose, { x, y, s: size, rot })
      w.mix.index = 0
      w.apply(true)
      end(id)
    } else {
      // its turn apart from its rise: the finger turns it as it comes up
      gsap.to(w.pose, { x, y, s: size, duration: 0.5, ease: 'power3.out', onUpdate: () => w.apply(), onComplete: () => end(id) })
      gsap.to(w.pose, { rot, duration: 0.3, ease: 'power2.out' })
      gsap.to(w.mix, { index: 0, duration: 0.35, ease: 'power1.out', onUpdate: () => w.apply(true) })
    }
    // out of reach of a screen reader too, once it is up: marked at once, every word of the story is styled again before
    // the wheel can answer the touch
    window.clearTimeout(s.inertTimer)
    s.inertTimer = window.setTimeout(() => s.up && storyRef.current && (storyRef.current.inert = true), 900)
    if (!finger) homeRef.current?.querySelector<HTMLElement>('.ed-go')?.focus({ preventScroll: true })
    return true
  }
  /** Keep reading: the wheel back to the foot of the story, which goes on from the word it waited at. */
  const keep = () => {
    const w = wheelRef.current
    const s = st.current
    if (!w || !s.up) return
    const m = live.current.motion
    const id = begin(false)
    s.tl?.progress(1)
    s.tl = null
    s.queued = 0
    window.clearTimeout(s.restTimer)
    window.clearTimeout(s.countTimer)
    gsap.killTweensOf([w.pose, w.mix])
    s.up = false
    window.clearTimeout(s.inertTimer)
    if (storyRef.current) storyRef.current.inert = false
    lifted.current = null
    gsap.to(homeRef.current, { autoAlpha: 0, duration: m ? 0.25 : 0, overwrite: true })
    w.setHeart(null, heartIn)
    w.setActive(s.story)
    w.setMode(live.current.phone ? 'foot' : 'index')
    flushSync(() => setUp(false))
    paintZone(s.zone)
    if (s.where) onWhere(s.where)
    if (s.night) onNight(...s.night)
    const to = storyPose(s.story, w.pose.rot)
    const done = () => {
      document.documentElement.classList.remove('ed-lift')
      end(id)
    }
    if (!m) {
      Object.assign(w.pose, to)
      w.mix.index = 1
      w.apply(true)
      return done()
    }
    gsap.to(w.mix, { index: 1, duration: 0.4, ease: 'power1.out', onUpdate: () => w.apply(true) })
    gsap.to(w.pose, { ...to, duration: 0.55, ease: 'power3.inOut', onUpdate: () => w.apply(), onComplete: done })
  }
  /** The story under the wheel is left for good, unseen as it is: this is the home page now. What the visitor chose
   * goes on from there. */
  const drop = () => {
    const w = wheelRef.current
    const s = st.current
    if (!w || !s.up) return
    dispatchEvent(new Event('ed-going'))
    gsap.killTweensOf(w.mix)
    w.mix.index = 0
    s.up = false
    s.zone = null
    s.where = null
    s.night = null
    lifted.current = null
    flushSync(() => {
      setUp(false)
      setView('home')
      setEntering(false)
      setBeat(null)
    })
    scrollTo(0, 0)
    document.documentElement.classList.remove('ed-lift')
  }

  /** Story i on the page, at its title or the passage of a link: the address, the music, the page, the wheel's words. */
  const swapTo = (i: number, at: number | null, push: boolean) => {
    const w = wheelRef.current
    const s = st.current
    s.story = i
    s.step = at ?? 0
    if (push) history.pushState(null, '', `${location.pathname}${location.search}#${STORIES[i].id}${at ? `-${at + 1}` : ''}`)
    go(i, { instant: true })
    zoneTo(null)
    s.where = null
    s.night = null
    flushSync(() => {
      setShown(i)
      setView('story')
      setEntering(live.current.motion && !at)
      setBeat(at)
    })
    if (!at) holdTop()
    w?.el.classList.remove('is-dim')
    footRef.current?.classList.remove('is-away')
    w?.setSub('')
    w?.setPassages(null)
    w?.setActive(i)
    document.getElementById('ed-story-title')?.focus({ preventScroll: true })
  }

  /** Into story i from the home page: the home page leaves, the wheel slides to the edge, the story opens at its title
   * (or at the passage of a link) (A3, A4). Into a night or black story, or from the Menu, the story's colour or night
   * spreads over the page first (`from`: where it starts; 'covered': the Menu's spread already covers the screen). */
  const enter = (i: number, at: number | null = null, push = true, from: Pt | 'covered' | null = null) => {
    const w = wheelRef.current
    const s = st.current
    if (!w || !STORIES[i]?.open) return
    if (s.up) {
      if (i === s.story && at === null) return keep()
      drop()
    }
    if (live.current.view === 'story') return
    // its opening work now, not when its title asks for it
    void ahead(opening(STORIES[i].id, live.current.phone), true)
    const m = live.current.motion
    const dark = groundOf(STORIES[i].id) !== 'paper'
    const spread = m && (from === 'covered' || dark)
    const id = begin(spread)
    // the arrival or the way back from a story to its end at once, a step of the wheel cut short where it is (their own
    // ends no longer count)
    s.tl?.progress(1)
    s.tl = null
    gsap.killTweensOf(w.pose)
    s.queued = 0
    window.clearTimeout(s.countTimer)
    if (spread) {
      let point: Pt | null = null
      if (from && from !== 'covered') point = from
      else if (!from) {
        const r = nameRef.current?.getBoundingClientRect()
        point = r ? { x: r.left + r.width * 0.3, y: r.top + r.height / 2 } : null
      }
      gsap.to(homeRef.current, { autoAlpha: 0, duration: 0.6, delay: 0.5, overwrite: true })
      w.setHeart(null, heartIn)
      const slid = slideIn(i, m)
      void covered(spreadTo(i, -1, point)).then(() => {
        if (id !== s.move) return
        swapTo(i, at, push)
        const away = spreadAway()
        soften(id)
        void covered(Promise.all([slid, away]).then(() => undefined)).then(() => end(id))
      })
      return
    }
    gsap.to(homeRef.current, { autoAlpha: 0, duration: m ? 0.45 : 0, overwrite: true })
    w.setHeart(null, heartIn)
    swapTo(i, at, push)
    void covered(slideIn(i, m)).then(() => end(id))
  }

  /** The story already open, chosen again: it reads itself again from its title (or, without a reader, its top). */
  const again = () => {
    if (dispatchEvent(new Event('ed-again', { cancelable: true }))) scrollTo({ top: 0, behavior: live.current.motion ? 'smooth' : 'auto' })
  }

  /** Story into story (the boards' D2, and B2 from the Menu): the next story's colour or night spreads over the page
   * from Next (`from`), stands at once where the page carried on into it ('scrolled') or the Menu's spread covers the
   * screen ('covered'), comes in quickly for Back and Forward ('back'); the wheel turns to it at the edge; the story
   * opens out of it. */
  const turn = (i: number, from: Pt | 'covered' | 'scrolled' | 'back', at: number | null = null, push = true) => {
    const w = wheelRef.current
    const s = st.current
    if (!w || live.current.view !== 'story' || !STORIES[i]?.open) return
    if (s.up) return enter(i, at, push, from === 'covered' ? from : null)
    if (i === s.story) return again()
    dispatchEvent(new Event('ed-going'))
    void ahead(opening(STORIES[i].id, live.current.phone), true)
    const id = begin(true)
    // the wheel's slide to the edge to its end at once (its own end no longer counts)
    s.tl?.progress(1)
    s.tl = null
    s.queued = 0
    const m = live.current.motion
    const was = s.story
    // the wheel turns to the next story as its colour spreads (D2: 09 to 10)
    w.setSub('')
    w.setPassages(null)
    w.el.classList.remove('is-dim')
    w.setActive(i)
    const to = storyPose(i, w.pose.rot)
    const turned = new Promise<void>((done) => {
      if (m) gsap.to(w.pose, { ...to, duration: 1.4, ease: 'power3.inOut', overwrite: true, onUpdate: () => w.apply(), onComplete: () => done() })
      else {
        gsap.killTweensOf(w.pose)
        Object.assign(w.pose, to)
        w.apply(true)
        done()
      }
    })
    const point = typeof from === 'object' ? from : null
    void covered(spreadTo(i, from === 'covered' ? -1 : was, point, from === 'back')).then(() => {
      if (id !== s.move) return
      swapTo(i, at, push)
      const away = spreadAway()
      soften(id)
      void covered(Promise.all([turned, away]).then(() => undefined)).then(() => end(id))
    })
  }

  /** Back to the home page, turned to story `to` (the next story, or the one left), or to the arrival (null). */
  const leave = (to: number | null, push = true) => {
    const w = wheelRef.current
    const s = st.current
    if (!w || live.current.view !== 'story') return
    dispatchEvent(new Event('ed-going'))
    const id = begin(true)
    // the wheel's slide or turn stops where it is (their ends no longer count); it turns home from there
    s.tl?.kill()
    s.tl = null
    gsap.killTweensOf([w.pose, w.mix])
    if (push) history.pushState(null, '', `${location.pathname}${location.search}`)
    go(CHAPTER_INDEX.awakening, { instant: true })
    const m = live.current.motion
    const finish = () => {
      if (id !== s.move) return
      const p = to === null ? 0 : posFor(to, w.pose.rot)
      const i = activeOf(p)
      s.pos = p
      flushSync(() => {
        setView('home')
        setEntering(false)
        setBeat(null)
        setPos(p)
      })
      scrollTo(0, 0)
      zoneTo(null)
      w.el.classList.remove('is-dim', 'is-night', 'is-dawn')
      w.el.style.removeProperty('--foot-rise')
      footRef.current?.classList.remove('is-away')
      w.setSub('')
      w.setPassages(null)
      w.setActive(i)
      w.setHeart(STORIES[i].id, heartIn)
      gsap.set(a1Ref.current, { autoAlpha: p === 0 ? 1 : 0 })
      gsap.set(a2Ref.current, { autoAlpha: p === 0 ? 0 : 1 })
      gsap.set(hintRef.current, { autoAlpha: 0 })
      if (p > 0) storyIn(i, m)
      gsap.to(homeRef.current, { autoAlpha: 1, duration: m ? 0.7 : 0, delay: m ? 0.45 : 0, overwrite: true })
      const target = homePose(p)
      // its end: the home page's names (also when a later move takes the wheel on from here at once)
      const done = () => {
        w.setMode('home')
        w.apply(true)
        end(id)
      }
      if (!m) {
        gsap.killTweensOf([w.pose, w.mix])
        Object.assign(w.pose, target)
        w.mix.index = 0
        return done()
      }
      // a phone's names come back round the top; a computer's index names give way to them as it turns
      if (live.current.phone) w.setMode('home')
      const tl = gsap.timeline({ onComplete: done })
      tl.to(w.pose, { ...target, duration: 1.3, ease: 'power3.inOut', onUpdate: () => w.apply() })
      tl.to(w.mix, { index: 0, duration: 1.0, ease: 'power1.inOut', onUpdate: () => w.apply(true) }, 0.3)
      s.tl = tl
      // the story has gone: a swipe or a tap from here on turns the wheel or goes in at once
      soften(id)
    }
    // (its own fade, not the one it has under the whole wheel, ed.css)
    if (storyRef.current) storyRef.current.style.transition = 'none'
    // the story fades out (or its time runs out: a fade cut short elsewhere never leaves the way back half made)
    if (m && storyRef.current) void Promise.race([gsap.to(storyRef.current, { autoAlpha: 0, duration: 0.45 }).then(), wait(1200)]).then(finish)
    else finish()
  }

  /** His mark: the home page (the arrival). */
  const home = () => {
    if (st.current.up) {
      drop()
      history.pushState(null, '', `${location.pathname}${location.search}`)
      go(CHAPTER_INDEX.awakening, { instant: true })
    }
    if (live.current.view === 'story') leave(null)
    else stepTo(0)
  }

  /** The Menu's story i (`covered`: the Menu's spread already covers the screen), chosen at the moment it is done. */
  const open = (i: number, cover: boolean) => {
    if (!STORIES[i]?.open) return
    drop()
    if (live.current.view !== 'story') return enter(i, null, true, cover ? 'covered' : null)
    if (i !== st.current.story) return turn(i, cover ? 'covered' : 'back')
    // the story being read: the Menu's spread lifts off it, at its top
    if (cover && coverRef.current && live.current.motion) {
      const id = begin(false)
      void covered(spreadTo(i, -1, null)).then(() => {
        if (id === st.current.move) void spreadAway().then(() => end(id))
      })
    }
    again()
  }
  /** The navigation (the Menu, the wheel beside a story): the home page's wheel, turned to the story being read. On
   * phones it comes up over the story, which keeps its place. */
  const toWheel = () => {
    const s = st.current
    if (live.current.view === 'story') {
      if (live.current.phone) lift(null)
      else leave(s.story)
    } else if (s.pos === 0) stepTo(1)
  }

  const fns = useRef({ enter, turn, leave, stepTo, request, home, open, toWheel, ask, begin, end, turnTo, choose, tell, free, lift, keep, drop })
  useLayoutEffect(() => {
    fns.current = { enter, turn, leave, stepTo, request, home, open, toWheel, ask, begin, end, turnTo, choose, tell, free, lift, keep, drop }
  })
  /** What the visitor asks, done now or as soon as the move under way allows (`ask`), by the moves as they then are. */
  const please = useCallback((what: (f: typeof fns.current) => void) => fns.current.ask(() => what(fns.current)), [])

  // The Menu's stories.
  useLayoutEffect(() => {
    api.current = {
      open: (i, cover = false) => please((f) => f.open(i, cover)),
      where: () => {
        const s = st.current
        if (live.current.view === 'story' && !s.up) return { index: s.story, beat: s.step }
        return { index: s.pos > 0 ? activeOf(s.pos) : null, beat: 0 }
      },
      wheel: () => please((f) => f.toWheel()),
      ring: () => {
        const F = frames.current.home
        const p = poseAt(F, F.phone ? 'pa1' : 'a1', homeRot(0))
        return { x: p.x, y: p.y, r: RING * p.s, turn: -30 }
      },
    }
    return () => {
      api.current = null
    }
  }, [api, please])

  // Where the reader is (Story.tsx): the section under the story's name, its passages as ticks, the wheel stepping
  // back for scripture.
  const onWhere = useCallback((wh: Where) => {
    st.current.step = wh.step
    st.current.where = wh
    const w = wheelRef.current
    if (!w || st.current.up) return
    w.setSub(wh.sub)
    w.setPassages(wh.n ? { n: wh.n, at: wh.at } : null)
    w.el.classList.toggle('is-dim', wh.dim)
    nightCopy.current?.()
  }, [])
  // Phones, at the end: the night has risen under the wheel at the foot. It stands in it in cream (in ink in a light
  // colour or the paper), its markers filled with the rise's colour, and the fall of paper under it goes (the phone
  // board's D1, and D2 as the page carries on in it).
  const onNight = useCallback<Night>((on, dark, ground) => {
    if (flags.current.has('is-turning')) return
    st.current.night = [on, dark, ground]
    if (st.current.up) return
    const w = wheelRef.current?.el
    w?.classList.toggle('is-night', on && dark)
    w?.classList.toggle('is-dawn', on && !dark)
    if (on) w?.style.setProperty('--foot-rise', ground)
    else w?.style.removeProperty('--foot-rise')
    footRef.current?.classList.toggle('is-away', on)
  }, [])
  /** Phones: a story's title picture under the wheel at the foot (Tale.tsx). */
  const onOver = useCallback((on: boolean) => flag('is-over', on), [flag])
  /** Next, or the page carried on past the end (`from` null): into the next story (D2). */
  const onNext = useCallback((i: number, from: Pt | null) => please((f) => f.turn(i, from ?? 'scrolled')), [please])
  /** The page carrying on into the next story has reached the top of the screen (its colour), or left it: the paper
   * veil under the bar gives way to one of its colour, the bar in cream where it is dark. */
  const paintZone = useCallback(
    (colour: string | null) => {
      if (colour) {
        edRef.current?.style.setProperty('--zone', colour)
        edRef.current?.style.setProperty('--zone-0', `${colour}00`)
      }
      flag('is-zone', !!colour)
      flag('is-zone-dark', !!colour && isDark(colour))
    },
    [flag],
  )
  const zoneTo = useCallback(
    (colour: string | null) => {
      st.current.zone = colour
      if (!st.current.up) paintZone(colour)
    },
    [paintZone],
  )

  // Computers, at the end of a story: where the night has risen over the wheel at the edge, the wheel is drawn again in
  // cream, a copy masked by the night itself (the board's D1: the next story's name lit in the night), shown once the
  // night has bloomed in. Its place follows the night as the page scrolls; it is copied again when the wheel changes.
  useEffect(() => {
    const host = nightRef.current
    const fig = view === 'story' && !phone ? storyRef.current?.querySelector<HTMLElement>('.ed-night') : null
    // the copy is cream where the rise is dark (the night, a deep colour), ink where it is light (the paper, amber)
    host?.classList.toggle('is-light', !!fig?.classList.contains('is-light'))
    // a colour (not the night, not the paper): the chosen name and its marks stand in the copy's own cream or ink, and
    // the markers are filled with the colour (the rise's foot)
    const foot = (fig?.dataset.foot ?? '').toLowerCase()
    host?.style.setProperty('--rise', foot || '#07080a')
    host?.classList.toggle('is-colour', !!foot && foot !== NIGHT_FOOT && foot !== DAWN_FOOT)
    const img = fig?.querySelector('img')
    if (!host || !fig || !img) return
    host.style.setProperty('--night', `url("${img.src}")`)
    let near = false
    let raf = 0
    let poll = 0
    const copy = () => {
      const w = wheelRef.current
      if (!near || !w) return
      const c = w.el.cloneNode(true) as HTMLElement
      c.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'))
      c.querySelectorAll('.is-hover').forEach((e) => e.classList.remove('is-hover'))
      c.classList.add('is-night')
      host.replaceChildren(c)
    }
    // the night as its <img> draws it (on a screen wider than the board's shape it covers, from the top)
    const place = () => {
      raf = 0
      const r = fig.getBoundingClientRect()
      const d = drawn(img, img.naturalWidth, img.naturalHeight, r.width, r.height)
      host.style.setProperty('--nx', `${r.left + d.x}px`)
      host.style.setProperty('--ny', `${r.top + d.y}px`)
      host.style.setProperty('--nw', `${d.w}px`)
      host.style.setProperty('--nh', `${d.h}px`)
      // and the page carrying on in its colour below it (Carry)
      host.style.setProperty('--zy', `${r.bottom - 1}px`)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(place)
    }
    // shown a second into the night's bloom (Story.tsx marks when it began), at once with reduced motion
    const check = () => {
      const t = Number(fig.dataset.t ?? 0)
      if (t && (!live.current.motion || performance.now() - t > 1000)) {
        place()
        host.classList.add('is-on')
        window.clearInterval(poll)
      }
    }
    // near: the night on screen, or the page carrying on in its colour below it (Carry), where the copy stands too
    const zone = storyRef.current?.querySelector<HTMLElement>('.ed-turn')
    const seen = new Set<Element>()
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) seen.add(e.target)
        else seen.delete(e.target)
      }
      if (near === seen.size > 0) return
      near = seen.size > 0
      window.clearInterval(poll)
      if (near) {
        copy()
        place()
        addEventListener('scroll', onScroll, { passive: true })
        addEventListener('resize', onScroll)
        poll = window.setInterval(check, 150)
        check()
      } else {
        removeEventListener('scroll', onScroll)
        removeEventListener('resize', onScroll)
        host.classList.remove('is-on')
        host.replaceChildren()
      }
    })
    io.observe(fig)
    if (zone) io.observe(zone)
    nightCopy.current = copy
    return () => {
      io.disconnect()
      window.clearInterval(poll)
      cancelAnimationFrame(raf)
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
      nightCopy.current = null
      host.classList.remove('is-on')
      host.replaceChildren()
    }
  }, [view, phone, shown])

  // Back and forward: the address says which story is open (read when it can be done, so the latest address wins).
  useEffect(() => {
    const on = () =>
      please((f) => {
        const m = /^#([a-z]+)(?:-(\d+))?$/.exec(location.hash)
        const i = m ? STORIES.findIndex((x) => x.id === m[1]) : -1
        const was = st.current.up
        f.drop()
        if (was && i < 0) go(CHAPTER_INDEX.awakening, { instant: true })
        if (i >= 0 && STORIES[i].open) {
          const at = m?.[2] ? +m[2] - 1 : null
          if (live.current.view !== 'story') f.enter(i, at, false)
          else if (i !== st.current.story) f.turn(i, 'back', at, false)
        } else if (live.current.view === 'story') f.leave(st.current.story, false)
        else f.stepTo(i > 1 ? posFor(i, wheelRef.current?.pose.rot ?? 0) : 0)
      })
    addEventListener('popstate', on)
    return () => removeEventListener('popstate', on)
  }, [please])

  // Up over a story and let be, the wheel goes back to its foot by itself and the story goes on (the artist, 2026-12-30:
  // "a seemless journey without having to click on keep reading button"): soon while it stands on the story being read,
  // later where it was turned to another, which only the visitor opens.
  useEffect(() => {
    if (!up || paused) return
    let last = performance.now()
    let down = 0
    let moved = last
    const hand = (e: Event) => {
      last = moved = performance.now()
      if (e instanceof TouchEvent) down = e.touches.length
      else if (e.type === 'pointerdown') down = 1
      else if (e.type === 'pointerup') down = 0
    }
    const kinds = ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'pointerup', 'wheel', 'keydown'] as const
    kinds.forEach((k) => addEventListener(k, hand, { passive: true, capture: true }))
    // (the finger that brought it up may still be down, and its touchstart went before this)
    down = lifted.current ? 1 : 0
    const tick = window.setInterval(() => {
      const s = st.current
      if ((down && performance.now() - moved < 12000) || s.busy || document.hidden) return void (last = performance.now())
      if (performance.now() - last > (activeOf(s.pos) === s.story ? 2500 : 8000)) please((f) => f.keep())
    }, 200)
    return () => {
      window.clearInterval(tick)
      kinds.forEach((k) => removeEventListener(k, hand, { capture: true }))
    }
  }, [up, paused, please])

  // The home page turns with the hand (the artist, 2026-12-20, on his iPhone: "make the wheel more fluid and touch
  // sensitive for the user on mobile"; 2026-12-21: "touch sensitive with a mouse hover as well", and "the navigation
  // wheel needs to be effortless"). His choice (2026-12-21): the wheel follows a finger as it drags, glides on a little
  // and settles on the nearest story; on a computer a story's name lights in its colour under the mouse, a click turns
  // the wheel to it, and the mouse drags the wheel as a finger does. The mouse wheel, a trackpad and the keys still turn
  // it one story a gesture (a trackpad's long glide is one gesture until it has been still for 160 ms). Not while a
  // dialog is open, nor in a story; all in this one effect, so whatever must hold the home page still can switch it off.
  useEffect(() => {
    if ((view !== 'home' && !up) || paused) return
    const s = st.current
    const html = document.documentElement
    const wheel = () => wheelRef.current
    /** A press that moves less than this (CSS pixels) is a tap. At the arrival, or while a move cannot give way, a
     * swipe this long takes one step, as before (GSAP Observer's tolerance). */
    const TAP = 8
    const SWIPE = 12
    /** The wheel let go of glides on by its speed times this (seconds), to at most two stories beyond where it was. */
    const GLIDE = 0.22
    /** Phones (the artist, 2026-12-23: "on mobile it really needs to be very touch sensitive"): a finger has the wheel
     * from its first few pixels, a story goes by about every sixth of the screen, and a slide let go of a third of the
     * way to the next story goes on to it. */
    const TOUCH = 4
    const reach = () => Math.max(56, Math.min(84, innerWidth / 5.5))
    const NUDGE = 9
    /** A finger (its touch) or the mouse (null) on the page. Past a tap it is a drag, the wheel following it as a move
     * of its own, or a swipe that has taken its one step. */
    interface Hand {
      touch: number | null
      x: number
      y: number
      x0: number
      y0: number
      /** it went down on a button or a link: a tap there is the control's own */
      control: boolean
      /** a second finger came down with it (a pinch): no tap, and the wheel no longer follows it */
      multi: boolean
      /** the arrival: a swipe takes the first story, one step, as before */
      arrival: boolean
      as: 'drag' | 'swipe' | null
      axis: 'x' | 'y'
      move: number
      /** the wheel's turn as the drag took hold of it, and now */
      rot0: number
      rot: number
      /** its last turns, for its speed as it lets go */
      seen: { t: number; rot: number }[]
      /** it brought the wheel up over a story: its own lift chooses nothing but the name it went down on */
      lifted: Finger | null
    }
    let hand: Hand | null = null
    /** other fingers resting on the glass while the wheel is up over a story */
    const rests = new Map<number, Hand>()
    let look = 0
    let raf = 0
    let touchEnded = -1e9
    /** a drag has just let go: the click its own press may still bring is no click (the next press clears it) */
    let dragged = false
    let mouse: { x: number; y: number } | null = null
    /** where the mouse's button last went down: a click is a click where it went down, not where a move ended */
    let press: { x: number; y: number } | null = null
    const isControl = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('button, a, input, textarea, select, [contenteditable]')
    const grip = (touch: number | null, x: number, y: number, target: EventTarget | null): Hand => ({
      touch,
      x,
      y,
      x0: x,
      y0: y,
      control: isControl(target),
      multi: false,
      arrival: s.pos === 0,
      as: null,
      axis: 'y',
      move: 0,
      rot0: 0,
      rot: 0,
      seen: [],
      lifted: null,
    })
    // the finger that brought the wheel up goes on turning it
    if (lifted.current) {
      const f = lifted.current
      hand = grip(f.touch, f.x, f.y, null)
      hand.lifted = f
    }

    // the wheel where the hand has turned it, once a frame (no render: its pose and apply(), as GSAP moves it)
    const paint = () => {
      raf = 0
      const w = wheel()
      if (!w || hand?.as !== 'drag' || hand.move !== s.move) return
      w.pose.rot = hand.rot
      w.apply()
      // phones: each story is told as it comes to the top, and its work arrives where the finger dwells
      if (hand.touch === null || !live.current.phone) return
      const p = Math.round(-hand.rot / 30)
      if (storyAt(p) === s.told % 12) return
      fns.current.tell(p)
      window.clearTimeout(look)
      look = window.setTimeout(() => hand?.as === 'drag' && wheel()?.setHeart(STORIES[s.told].id, heartIn), 140)
    }

    /** The hand moved to (x, y) at time t. */
    const follow = (h: Hand, x: number, y: number, t: number) => {
      const w = wheel()
      if (!w || h.as === 'swipe') return
      let px = h.x
      let py = h.y
      h.x = x
      h.y = y
      if (!h.as) {
        const dx = x - h.x0
        const dy = y - h.y0
        // a swipe takes one step: at the arrival (to the first story), or while a move cannot give way
        if (h.arrival || s.hard) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return
          h.as = 'swipe'
          // up or left: on to the next story; down or right: back. The mouse that takes hold of the wheel at the
          // arrival takes the first story whichever way it turns it (2026-12-22: turned the other way, nothing moved)
          fns.current.request(h.arrival && h.touch === null ? 1 : (Math.abs(dx) > Math.abs(dy) ? -dx : -dy) > 0 ? 1 : -1)
          return
        }
        const thumb = h.touch !== null && live.current.phone
        if (Math.hypot(dx, dy) < (thumb ? TOUCH : TAP)) return
        // a drag: the wheel's own move (a step or the way back under way gives way to it), following from here on
        h.as = 'drag'
        // (a thumb's arc is a slide across, unless it is plainly up or down)
        h.axis = Math.abs(dx) * (thumb ? 2 : 1) > Math.abs(dy) ? 'x' : 'y'
        h.move = fns.current.begin(false)
        s.tl?.progress(1)
        s.tl = null
        s.queued = 0
        // (its turn only: a wheel still rising to its place goes on rising)
        gsap.killTweensOf(w.pose, 'rot')
        h.rot0 = h.rot = w.pose.rot
        // its speed is counted from its turns as a drag (the catch-up below is the first): counted from the wheel
        // before the catch-up, the way the hand came before it was a drag passed in no time, and a short drag let go
        // at once glided on too far (2026-12-22: a gentle 30 px drag turned two stories)
        h.seen = []
        if (h.touch === null) html.classList.add('ed-grabbing')
        // the way it came before it was a drag counts: the wheel catches up with the hand
        px = h.x0
        py = h.y0
      }
      // another move has taken the wheel (a key, the logo): the hand has let it go
      if (h.move !== s.move) return
      const R = RING * w.pose.s
      if (h.touch === null) {
        // the mouse has hold of the wheel: it turns with the hand about its centre (gently near the centre)
        const ax = px - w.pose.x
        const ay = py - w.pose.y
        const bx = x - w.pose.x
        const by = y - w.pose.y
        let da = Math.atan2(bx, -by) - Math.atan2(ax, -ay)
        if (da > Math.PI) da -= 2 * Math.PI
        else if (da < -Math.PI) da += 2 * Math.PI
        h.rot += ((da * 180) / Math.PI) * Math.min(1, (Math.hypot(ax, ay) + Math.hypot(bx, by)) / 2 / (0.6 * R))
      } else {
        // a finger: the ring along its arc as far as the finger has gone (up or left: on to the next story)
        // on phones by the screen's width, and an arc that began up or down and has gone across turns it across
        const thumb = live.current.phone
        if (thumb && h.axis === 'y' && Math.abs(x - h.x0) > 12 && Math.abs(x - h.x0) > Math.abs(y - h.y0) * 0.7) {
          h.axis = 'x'
          h.rot0 = h.rot
          h.x0 = px
        }
        const d = h.axis === 'x' ? x - h.x0 : y - h.y0
        h.rot = h.rot0 + (thumb ? (d / reach()) * 30 : ((d / R) * 180) / Math.PI)
      }
      h.seen.push({ t, rot: h.rot })
      if (h.seen.length > 12) h.seen.shift()
      if (!raf) raf = requestAnimationFrame(paint)
    }

    /** The hand let go at time t (`cut`: the browser took the touch, or the window the mouse: no glide). The wheel
     * glides on with its speed, a little, and settles on the nearest story: the step to that story (stepTo). */
    const letGo = (h: Hand, t: number, cut: boolean) => {
      dragged = h.as === 'drag'
      html.classList.remove('ed-grabbing')
      cancelAnimationFrame(raf)
      raf = 0
      window.clearTimeout(look)
      const w = wheel()
      if (h.as !== 'drag' || !w || h.move !== s.move) return
      w.pose.rot = h.rot
      w.apply()
      const m = live.current.motion
      // its speed in degrees a second over about its last 100 ms (a slow device's few moves included); none if it was
      // held still before it let go
      const b = h.seen[h.seen.length - 1]
      let a = b
      for (let k = h.seen.length - 2; k >= 0 && t - a.t < 100; k--) a = h.seen[k]
      const v = !m || cut || b.t - a.t < 8 || b.t - a.t > 250 || t - b.t > 80 ? 0 : Math.max(-1500, Math.min(1500, ((b.rot - a.rot) * 1000) / (b.t - a.t)))
      const here = Math.round(-h.rot / 30)
      const thumb = h.touch !== null && live.current.phone
      let p = Math.max(here - 2, Math.min(here + 2, Math.round(-(h.rot + v * (thumb ? GLIDE / 2 : GLIDE)) / 30)))
      const gone = h.rot - h.rot0
      if (thumb && !cut && p === Math.round(-h.rot0 / 30) && Math.abs(gone) > NUDGE && v * gone >= 0) p -= Math.sign(gone)
      const d = -30 * p - h.rot
      const glide = !m
        ? // reduced motion: no glide, a short settle
          { duration: 0.2, ease: 'power2.out' }
        : Math.abs(v) > 40 && Math.sign(v) === Math.sign(d)
          ? // on at the hand's speed, slowing into place
            { duration: Math.max(0.3, Math.min(1, (3 * Math.abs(d)) / Math.abs(v))), ease: 'power3.out' }
          : // from rest: a step's ease, as long as the turn needs
            { duration: Math.max(0.3, Math.min(0.9, 0.3 + (Math.abs(d) / 30) * 0.6)), ease: 'power3.inOut' }
      fns.current.turnTo(p, glide)
    }

    /** A tap or a click at (x, y): a story's name on the wheel is chosen. */
    const tap = (x: number, y: number) => {
      const i = wheel()?.nameAt(x, y) ?? -1
      if (i >= 0) please((f) => f.choose(i, { x, y }))
      // phones: the work at the wheel's heart opens its story
      else if (live.current.phone && s.pos > 0 && (wheel()?.polar(x, y).r ?? 999) < 100) please((f) => f.enter(activeOf(s.pos), null, true, { x, y }))
    }

    /** The mouse at (x, y) over `target`: the name under it lit (and the hand to click it), or the wheel to take hold of. */
    const hoverAt = (x: number, y: number, target: EventTarget | null) => {
      const w = wheel()
      if (!w) return
      const free = !isControl(target) && !s.hard
      // no name lit while the wheel moves (a glide, a step): it would be carried away lit from under the mouse
      // (2026-12-22); the move's end lights the one under it then (hoverAgain)
      const i = free && !s.busy ? w.nameAt(x, y) : -1
      w.setHover(i)
      flag('is-point', i >= 0)
      flag('is-grab', free && i < 0 && w.polar(x, y).r <= NAME_BAND[1])
    }
    hoverAgain.current = () => {
      if (mouse && !hand) hoverAt(mouse.x, mouse.y, document.elementFromPoint(mouse.x, mouse.y))
    }
    const unhover = () => {
      wheel()?.setHover(-1)
      flag('is-point', false)
      flag('is-grab', false)
    }

    // a finger (touch events, as before: the page never scrolls or zooms under the wheel)
    const mine = (e: TouchEvent) => {
      const id = hand?.touch
      return id === null || id === undefined ? undefined : [...e.changedTouches].find((t) => t.identifier === id)
    }
    const onTouchStart = (e: TouchEvent) => {
      const t = e.changedTouches[0]
      dragged = false
      // a finger this page no longer hears (its touch went on to a node taken out of the page, as the opening's curtain
      // is once it has lifted) is let go of (2026-12-22: else no finger turned the wheel again until the Menu had been
      // opened)
      const held = hand?.touch
      if (held !== null && held !== undefined && ![...e.touches].some((x) => x.identifier === held)) {
        const h = hand!
        hand = null
        if (h.as) letGo(h, e.timeStamp, true)
      }
      if (!t) return
      if (!hand) {
        hand = grip(t.identifier, t.clientX, t.clientY, e.target)
        return
      }
      // the very touch that brought the wheel up, heard here as it goes on up the page
      if (hand.touch === t.identifier) return
      // up over a story, held in one hand: a palm on the glass is no pinch. The finger that turns the wheel keeps it,
      // and one that only rests gives it up to the first that slides (onTouchMove)
      if (s.up) {
        for (const x of e.changedTouches) if (x.identifier !== hand.touch) rests.set(x.identifier, grip(x.identifier, x.clientX, x.clientY, e.target))
        return
      }
      // a second finger (a pinch): no tap, and the wheel settles where it is (2026-12-22: the first finger's lift chose
      // the name under it, or the wheel followed it)
      if (hand.touch !== null && !hand.multi) {
        hand.multi = true
        if (hand.as === 'drag') letGo(hand, e.timeStamp, true)
      }
    }
    const onTouchMove = (e: TouchEvent) => {
      if (rests.size && !hand?.as) {
        for (const x of e.changedTouches) {
          const h = rests.get(x.identifier)
          if (!h || Math.hypot(x.clientX - h.x0, x.clientY - h.y0) < TAP) continue
          rests.delete(x.identifier)
          if (hand && hand.touch !== null) rests.set(hand.touch, hand)
          hand = h
          break
        }
      }
      if ((hand || rests.size) && e.cancelable) e.preventDefault()
      if (!hand || hand.touch === null) return
      if (hand.multi) return
      const t = mine(e)
      if (t) follow(hand, t.clientX, t.clientY, e.timeStamp)
    }
    const onTouchEnd = (e: TouchEvent) => {
      // any finger's lift, the hand's or not (the touch that lifted the opening's curtain began before this was
      // heard): the click a browser sends after it is no click; a finger's tap is taken here as it lifts
      touchEnded = performance.now()
      for (const x of e.changedTouches) rests.delete(x.identifier)
      const t = mine(e)
      if (!hand || !t) return
      const h = hand
      hand = null
      lifted.current = null
      if (h.as) return letGo(h, e.timeStamp, e.type === 'touchcancel' || h.multi)
      // the touch that brought the wheel up: the neighbour it went down on comes to the top; one the phone took for
      // itself (its own swipe from the edge) leaves the story as it was
      if (h.lifted) {
        const { pick, t: t0 } = h.lifted
        if (e.type === 'touchcancel') please((f) => f.keep())
        else if (pick >= 0 && e.timeStamp - t0 < 500) please((f) => f.choose(pick, { x: h.x, y: h.y }))
        return
      }
      // a tap: a name on the wheel (a control's tap is its own, and a pinch is none)
      if (e.type === 'touchend' && !h.control && !h.multi) {
        // up over a story: no click after it, which would land on the words as they come back and read on from there
        if (s.up && e.cancelable) e.preventDefault()
        tap(t.clientX, t.clientY)
      }
    }

    // the mouse: it takes hold of the wheel (its names and its reach), lights the name under it, clicks a name
    const onPointerDown = (e: PointerEvent) => {
      const w = wheel()
      // where every press this page hears went down: a click counts where its press went down, and a click whose press
      // was not heard (the press that lifted the opening's curtain, before the wheel took the page) is none (2026-12-22:
      // it chose the story behind the curtain, and the arrival was skipped)
      press = { x: e.clientX, y: e.clientY }
      if (e.pointerType === 'mouse') dragged = false
      if (e.pointerType !== 'mouse' || e.button !== 0 || hand || !w || isControl(e.target)) return
      if (w.polar(e.clientX, e.clientY).r > NAME_BAND[1]) return
      // no words chosen as the wheel turns, and the wheel kept hold of outside the window; the focus leaves the control
      // that had it, as a press anywhere else takes it (2026-12-22: else Enter or Space pressed the Menu or Sound, not
      // the wheel)
      e.preventDefault()
      const f = document.activeElement as HTMLElement | null
      if (f && f !== document.body) f.blur?.()
      hand = grip(null, e.clientX, e.clientY, e.target)
      try {
        ;(e.target as Element).setPointerCapture?.(e.pointerId)
      } catch {
        // the press is over already
      }
    }
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !hand || hand.touch !== null) return
      const h = hand
      hand = null
      if (h.as) letGo(h, e.timeStamp, e.type === 'pointercancel')
      hoverAt(e.clientX, e.clientY, e.target)
    }
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      mouse = { x: e.clientX, y: e.clientY }
      // the button let go of where the window did not hear it
      if (hand && hand.touch === null && !(e.buttons & 1)) return onPointerUp(e)
      if (hand && hand.touch === null) follow(hand, e.clientX, e.clientY, e.timeStamp)
      else hoverAt(e.clientX, e.clientY, e.target)
    }
    const onClick = (e: MouseEvent) => {
      const p = press
      press = null
      // a drag let go of is no click, not even a button's (a tap after it is its own, and a key's click is the key's)
      if (dragged && e.detail > 0) {
        dragged = false
        e.preventDefault()
        e.stopPropagation()
        return
      }
      // a finger's tap was taken as it lifted; a double click is one choice; a press not heard here, or one that moved
      // away, is no click
      if (performance.now() - touchEnded < 800 || e.detail > 1 || isControl(e.target)) return
      if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) >= TAP) return
      tap(e.clientX, e.clientY)
    }
    const onBlur = () => {
      const h = hand
      if (h?.touch !== null) return
      hand = null
      if (h.as) letGo(h, performance.now(), true)
    }
    const onLeave = () => {
      mouse = null
      unhover()
    }

    // the mouse wheel and a trackpad: one story a gesture. A gesture begins with a wheel event after 160 ms without
    // one, marked as each event comes in (2026-12-22: marked only once its deltas had passed Observer's tolerance, a
    // gentle trackpad swipe, a few pixels a frame at first, never turned the wheel)
    const onWheelEvent = () => {
      const t = performance.now()
      if (t - s.lastWheel > 160) s.streamUsed = false
      s.lastWheel = t
    }
    const step = (dir: number) => {
      if (s.streamUsed) return
      s.streamUsed = true
      fns.current.request(dir)
    }
    const obs = Observer.create({
      target: window,
      type: 'wheel',
      wheelSpeed: -1,
      tolerance: 12,
      preventDefault: true,
      onUp: () => step(1),
      onDown: () => step(-1),
      onLeft: () => step(1),
      onRight: () => step(-1),
    })
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      const t = e.target as HTMLElement | null
      if (t?.closest?.('input, textarea, select, [contenteditable]')) return
      const control = !!t?.closest?.('button, a')
      if (e.key === 'Escape' && s.up) {
        e.preventDefault()
        return please((f) => f.keep())
      }
      let dir = 0
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !control)) dir = 1
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') dir = -1
      else if (e.key === 'Home') {
        e.preventDefault()
        return please((f) => f.home())
      } else if (e.key === 'Enter' && !control && s.pos > 0) {
        e.preventDefault()
        return please((f) => f.enter(activeOf(st.current.pos)))
      }
      if (!dir) return
      e.preventDefault()
      fns.current.request(dir)
    }
    addEventListener('keydown', onKey)
    addEventListener('wheel', onWheelEvent, { capture: true, passive: true })
    addEventListener('touchstart', onTouchStart, { passive: true })
    addEventListener('touchmove', onTouchMove, { passive: false })
    addEventListener('touchend', onTouchEnd)
    addEventListener('touchcancel', onTouchEnd)
    addEventListener('pointerdown', onPointerDown)
    addEventListener('pointermove', onPointerMove, { passive: true })
    addEventListener('pointerup', onPointerUp)
    addEventListener('pointercancel', onPointerUp)
    addEventListener('click', onClick, true)
    addEventListener('blur', onBlur)
    html.addEventListener('pointerleave', onLeave)
    return () => {
      obs.kill()
      removeEventListener('keydown', onKey)
      removeEventListener('wheel', onWheelEvent, { capture: true })
      removeEventListener('touchstart', onTouchStart)
      removeEventListener('touchmove', onTouchMove)
      removeEventListener('touchend', onTouchEnd)
      removeEventListener('touchcancel', onTouchEnd)
      removeEventListener('pointerdown', onPointerDown)
      removeEventListener('pointermove', onPointerMove)
      removeEventListener('pointerup', onPointerUp)
      removeEventListener('pointercancel', onPointerUp)
      removeEventListener('click', onClick, true)
      removeEventListener('blur', onBlur)
      html.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(raf)
      window.clearTimeout(look)
      s.queued = 0
      hoverAgain.current = null
      html.classList.remove('ed-grabbing')
      unhover()
      // a hand on the wheel as the home page stops answering it (a dialog opened over it): the wheel goes back to its
      // story, and its move ends
      const h = hand
      hand = null
      const w = wheel()
      if (h?.as === 'drag' && w && h.move === s.move) {
        const back = homeRot(s.pos)
        if (s.pos > 0) fns.current.tell(s.pos)
        gsap.to(w.pose, {
          rot: nearTurn(back, w.pose.rot),
          duration: live.current.motion ? 0.3 : 0,
          ease: 'power2.out',
          overwrite: true,
          onUpdate: () => w.apply(),
          onComplete: () => {
            w.pose.rot = back
            w.apply()
            fns.current.end(h.move)
          },
        })
      }
    }
  }, [view, up, paused, please, flag, heartIn])

  // Phones, in a story: a touch at the foot brings the whole wheel up (lift; the artist, 2026-12-23: "the wheel is still
  // not very Intuitive using my thumb. Maybe … on touch, the wheel comes back up to its original position"; his approved
  // mockup), at once, and the same finger goes on turning it there (the gestures' effect above, which takes it over). The
  // foot of the screen is the wheel's own (`.ed-rim`): the browser takes no part there (on his iPhone it took a thumb's arc
  // for a scroll). A touch on Pause or Read on, or on a story's end where that shows there, is theirs until it slides.
  useEffect(() => {
    const rim = picksRef.current?.querySelector<HTMLElement>('.ed-rim')
    if (view !== 'story' || up || !phone || paused || !rim) return
    const s = st.current
    /** a finger the wheel has not come up for yet: it is on a button, or a move cannot give way */
    let wait: (Finger & { own: HTMLElement | null; moved: boolean }) | null = null
    /** What the page has at (x, y) for a tap: Pause or Read on, or a story's end where the paper is away. */
    const ownAt = (x: number, y: number) => {
      const there = document.elementsFromPoint(x, y)
      const say = there.find((n) => n.closest('.ed-say'))?.closest<HTMLElement>('.ed-say')
      if (say) return say
      const away = footRef.current?.classList.contains('is-away') || flags.current.has('is-over')
      return (away && there.find((n) => n.closest('.ed-reading'))?.closest<HTMLElement>('button, a, label, input')) || null
    }
    const pickAt = (x: number, y: number) => {
      const b = document.elementsFromPoint(x, y).find((n) => n.classList.contains('ed-pick')) as HTMLElement | undefined
      const k = Number(b?.dataset.pick ?? -1)
      return k === s.story ? -1 : k
    }
    const mine = (e: TouchEvent) => [...e.changedTouches].find((t) => t.identifier === wait?.touch)
    const onStart = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault()
      const t = e.changedTouches[0]
      const x = t.clientX
      const y = t.clientY
      const own = ownAt(x, y)
      const finger = { touch: t.identifier, x, y, t: e.timeStamp, pick: own ? -1 : pickAt(x, y) }
      wait = own || !fns.current.lift(finger) ? { ...finger, own, moved: false } : null
    }
    const onMove = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault()
      const t = mine(e)
      if (!wait || !t) return
      if (Math.hypot(t.clientX - wait.x, t.clientY - wait.y) > 7) wait.moved = true
      if (wait.own && !wait.moved) return
      const { touch, x, y, t: t0, pick } = wait
      if (fns.current.lift({ touch, x, y, t: t0, pick })) wait = null
    }
    const onEnd = (e: TouchEvent) => {
      if (!wait || !mine(e)) return
      if (e.cancelable) e.preventDefault()
      const { own, moved } = wait
      wait = null
      if (e.type === 'touchcancel') return
      if (own && !moved) own.click()
      // touched while the next story's colour covered the screen: up as soon as that one is there
      else please((f) => f.lift(null))
    }
    // a mouse
    const onClick = (e: MouseEvent) => {
      const own = ownAt(e.clientX, e.clientY)
      if (own) own.click()
      else please((f) => f.lift(null))
    }
    rim.addEventListener('touchstart', onStart, { passive: false })
    rim.addEventListener('touchmove', onMove, { passive: false })
    rim.addEventListener('touchend', onEnd, { passive: false })
    rim.addEventListener('touchcancel', onEnd)
    rim.addEventListener('click', onClick)
    return () => {
      rim.removeEventListener('touchstart', onStart)
      rim.removeEventListener('touchmove', onMove)
      rim.removeEventListener('touchend', onEnd)
      rim.removeEventListener('touchcancel', onEnd)
      rim.removeEventListener('click', onClick)
    }
  }, [view, up, phone, paused, please])

  // The screen's size: the frames, the wheel's place; the wheel made again when the layout changes.
  useEffect(() => {
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        frames.current = { home: measure('home'), story: measure('story') }
        setVars()
        const ph = frames.current.home.phone
        if (ph !== live.current.phone) return setPhone(ph)
        const w = wheelRef.current
        const s = st.current
        if (!w) return
        // a move under way goes on to its end, and the wheel is put in this frame's place then (end)
        if (s.busy) {
          s.stale = true
          return
        }
        // the arrival's wheel rising (no move): it stands in this frame's place, not rising on to the old one's
        // (2026-12-22: a phone turned as it rose left it below the screen, or over the title, until the first swipe)
        if (live.current.view === 'home') gsap.killTweensOf(w.pose, 'y')
        Object.assign(w.pose, fns.current.free() ? homePose(s.pos) : storyPose(s.story, w.pose.rot))
        w.apply(true)
        placePicks()
      })
    }
    addEventListener('resize', on)
    return () => {
      removeEventListener('resize', on)
      cancelAnimationFrame(raf)
    }
    // reads refs only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The wheel's names as targets where a story opens without a move (a link straight into it), once its faces are in
  // (their boxes are the faces'), and wherever the layout changes.
  useEffect(() => {
    if (view === 'story' && typed) placePicks()
    // reads refs only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, typed, phone, shown])

  // DEV: the edition's own state for QA (where it is, the move under way, the wheel), as the director's is
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __edition?: unknown }
    w.__edition = {
      get st() {
        return st.current
      },
      get live() {
        return live.current
      },
      get wheel() {
        return wheelRef.current
      },
      get flags() {
        return [...flags.current]
      },
      fns,
    }
    return () => {
      delete w.__edition
    }
  }, [])

  // Nothing left running.
  useEffect(
    () => () => {
      const s = st.current
      s.tl?.kill()
      window.clearTimeout(s.countTimer)
      window.clearTimeout(s.hintTimer)
      window.clearTimeout(s.nightTimer)
      window.clearTimeout(s.restTimer)
      window.clearTimeout(s.inertTimer)
    },
    [],
  )

  const cur = STORIES[activeOf(pos)]
  const cls = ['ed', phone ? 'is-phone' : '', view === 'story' && !up ? 'is-story' : 'is-home', up ? 'is-up' : '', ground === 'paper' ? '' : `is-g-${ground}`, typed ? 'is-typed' : '', motion ? 'motion' : 'still', ...flags.current]
    .filter(Boolean)
    .join(' ')

  return (
    <div ref={edRef} className={cls}>
      <h1 className="sr-only">Niels Nielsen, BECOMING: an interactive autobiography</h1>
      {ground !== 'black' && (
        <div key={ground} className={`ed-ground is-${ground}`} style={ground === 'night' ? { backgroundImage: `url(${GROUND_NIGHT})` } : undefined} aria-hidden="true" />
      )}
      <div className="ed-wheel" ref={wheelHost} />
      {!phone && <div className="ed-wheel ed-wheel-night" ref={nightRef} aria-hidden="true" />}

      {/* The home page: A1 the arrival, A2 a story at the top of the wheel */}
      <div className="ed-home" ref={homeRef} inert={view !== 'home' && !up}>
        <div className="ed-a1" ref={a1Ref}>
          <p className={phone ? 'ed-lab ed-a1-kick' : 'ed-h6 ed-a1-kick'}>
            {phone ? (
              <>
                An interactive autobiography
                <br />
                Niels Nielsen
              </>
            ) : (
              'An interactive autobiography\u2003·\u2003Niels Nielsen'
            )}
          </p>
          <svg className="ed-board" viewBox={`0 0 ${B.w} ${B.h}`} aria-hidden="true">
            {fit && <g dangerouslySetInnerHTML={{ __html: construction({ cx: B.cx, width: fit.width, cap: fit.cap, base: fit.base, x0: B.x0, x1: B.x1, r: B.r }) }} />}
            {fit && (
              <text className="ed-a1-title" x={B.cx} y={fit.base} fontSize={fit.size} textAnchor="middle">
                BECOMING
              </text>
            )}
          </svg>
          <p className="ed-a1-welcome">
            {WELCOME[0]} {WELCOME[1]}
          </p>
        </div>

        <div className="ed-a2" ref={a2Ref} style={{ ['--tone' as string]: cur.tone }}>
          <p className="ed-lab">
            The stories{'\u2002·\u2002'}
            <span ref={countRef} />
            {' / 12'}
          </p>
          <h2 ref={nameRef} className={`ed-a2-name${cur.name.length > 15 ? ' is-long' : ''}`}>
            {cur.name.toUpperCase()}
          </h2>
          <p ref={lineRef} className="ed-a2-line">
            {typeset(cur.line)}
          </p>
          <button
            className="ed-lab ed-go"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              const at = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
              please((f) => f.enter(activeOf(st.current.pos), null, true, at))
            }}
          >
            {up && activeOf(pos) === shown ? 'Keep reading' : 'Enter the story'}
          </button>
        </div>

        <p className="ed-lab ed-hint" ref={hintRef} aria-hidden="true">
          {phone ? 'Swipe' : 'Scroll'} to turn the wheel
        </p>
        <p className="sr-only">Scroll, swipe or use the arrow keys to turn the wheel of stories.</p>
        <p className="sr-only" aria-live="polite">
          {pos > 0 ? `${cur.n} of 12, ${cur.name}` : ''}
        </p>
      </div>

      {view === 'story' && (
        <div className="ed-reading" ref={storyRef}>
          {shown === BELIEVE ? (
            <Story phone={phone} motion={motion} root={root} entering={entering} beat={beat} onWhere={onWhere} onNext={onNext} onNight={onNight} onZone={zoneTo} hold={paused || menuOpen || up} />
          ) : (
            <Tale
              key={shown}
              index={shown}
              phone={phone}
              motion={motion}
              root={root}
              entering={entering}
              beat={beat}
              onWhere={onWhere}
              onNext={onNext}
              onNight={onNight}
              onZone={zoneTo}
              onOver={onOver}
              onStudio={onStudio}
              hold={paused || menuOpen || up}
            />
          )}
        </div>
      )}
      {/* The wheel beside a story takes a tap or a click where its names stand (placePicks; nothing drawn), and on phones a
          finger's slide along it */}
      <nav className="ed-picks" ref={picksRef} inert={up} aria-label="The wheel of stories">
        {view === 'story' &&
          [(shown + 11) % 12, shown, (shown + 1) % 12].map((k) => (
            <button
              key={k}
              type="button"
              className="ed-pick"
              data-pick={k}
              aria-label={
                k === shown
                  ? `Back to the wheel of stories, at ${STORIES[k].n}, ${STORIES[k].name}`
                  : `${k === (shown + 1) % 12 ? 'Next' : 'Previous'} story: ${STORIES[k].n}, ${STORIES[k].name}`
              }
              // its name lights in its colour under the mouse, as on the home page's wheel. Over and out, not enter and
              // leave: React makes those from the browser's out events, and after a turn under a still mouse (the
              // spread's nodes taken away from under it) the browser sends only an over (2026-12-22: the name then
              // stayed unlit until the mouse left it and came back)
              onPointerOver={(e) => {
                if (e.pointerType === 'mouse') wheelRef.current?.setHover(k)
              }}
              onPointerOut={() => wheelRef.current?.setHover(-1)}
              onClick={(e) => {
                // a double click is one choice (without motion a move is over before its second click)
                if (e.detail > 1) return
                if (k === shown) return please((f) => f.toWheel())
                const r = e.currentTarget.getBoundingClientRect()
                const at = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
                please((f) => f.turn(k, at))
              }}
            />
          ))}
        {view === 'story' && phone && <div className="ed-rim" aria-hidden="true" />}
      </nav>
      <div className="ed-cover" ref={coverRef} aria-hidden="true" />

      <div className="ed-veil" aria-hidden="true" />
      <div className="ed-zveil" aria-hidden="true" />
      {phone && <div ref={footRef} className="ed-footveil" aria-hidden="true" />}

      <div className="ed-top">
        <a
          className="ed-mark"
          href={`${location.pathname}${location.search}`}
          aria-label="BECOMING, the home page"
          onClick={(e) => {
            e.preventDefault()
            please((f) => f.home())
          }}
        >
          <Reveal detail="Mobile" cut="bar" play={markPlay} motion={motion} glow />
        </a>
        <div className="ed-ctl">
          {!phone && onExhibition && (
            <button className="is-quiet" onClick={onExhibition}>
              Exhibition<span className="sr-only">: return to the immersive edition</span>
            </button>
          )}
          <button
            data-sound-control=""
            className={sound === 'on' ? undefined : 'is-quiet'}
            aria-pressed={sound === 'on'}
            onClick={() => (sound === 'on' ? audio.disable() : sound === 'tap' ? audio.retry() : void audio.enable())}
          >
            {sound === 'on' ? 'Sound on' : sound === 'tap' ? 'Tap for sound' : 'Sound off'}
          </button>
          <button onClick={onMenu} aria-expanded={menuOpen} aria-haspopup="dialog">
            Menu
          </button>
        </div>
      </div>
    </div>
  )
}
