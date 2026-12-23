/**
 * The House of Light: the way into both worlds (the artist, 2026-12-19: "it will be the entering of this world we've
 * created so it needs to be beyond imagination"; its design approved, then its film, "Approve the film", 2026-12-22).
 * Doors drawn in sacred geometry stand shut on black water with a seam of light between them; the visitor touches the
 * light, his Indie grooves begins, and everything after follows the song: the doors draw aside, his works light window
 * by window on its beats, the hush holds BECOMING, and the drop carries the visitor through the rose into the wheel,
 * black in the exhibition, white in the edition. The wheel is the page's own, already standing under this canvas.
 *
 *   full   the whole way in, 33 s from the touch (the first visit, and Opening film on the ring)
 *   short  the doors, then straight to the drop, 6 s (a visitor who has been through)
 *   still  the doors, BECOMING, the wheel: three stills that dissolve (motion off, or a machine too slow to move)
 *
 * Skip stands from the first moment, and Escape does the same. The clock is the song's own; with the sound off, or
 * where it cannot start, the picture keeps time by itself.
 */
import { useEffect, useRef, useState } from 'react'
import { audio } from '../audio/engine'
import { WELCOME } from '../content/story'
import { INDIE_GROOVES } from '../content/manifest'
import { inputHold } from '../director/input'
import { markToday, NIGHT } from '../mark/turn'
import drawings from '../mark/drawings.json'
import { AFTER, doors, DROP, hall, score, SHORT_FROM, smooth, STILL_AT, STILL_FROM } from './score'
import { HouseScene } from './scene'
import './house.css'

/** The visitor has been through, or chose not to wait: the shorter way in next time. */
const remember = () => {
  try {
    localStorage.setItem(SEEN, '1')
  } catch {
    // private mode: the whole way in again next time
  }
}

export type HouseKind = 'full' | 'short' | 'still'
export interface Ring {
  x: number
  y: number
  r: number
  /** Degrees the ring is turned from its first story at the top. */
  turn: number
}

const SEEN = 'becoming.house'
/** The way in for this visitor: whole once, then the shorter one; stills with motion off. `?house=` for QA. */
export function houseKind(motion: boolean): HouseKind {
  const q = new URLSearchParams(location.search).get('house')
  if (q === 'full' || q === 'short' || q === 'still') return q
  if (!motion) return 'still'
  // the review preview (VITE_HOUSE=full) always plays the whole way in
  if (import.meta.env.VITE_HOUSE === 'full') return 'full'
  try {
    return localStorage.getItem(SEEN) ? 'short' : 'full'
  } catch {
    return 'full'
  }
}

/** Before the drop, the wheel's page may begin to arrive under the canvas (seconds of the song). */
const WHEEL_AT = DROP - 0.95
const STILL_HOLD = 4.4

export function House({
  kind,
  white,
  covered,
  ring,
  onReady,
  onWheel,
  onDrop,
  onDone,
}: {
  kind: HouseKind
  /** Into the edition: the wheel stands on white paper. */
  white: boolean
  /** The curtain (his logo being drawn) still covers the doors. */
  covered: boolean
  /** Where the page's wheel stands. */
  ring: () => Ring | null
  /** The doors stand (or never will: onDrop follows). */
  onReady: () => void
  onWheel: () => void
  /** The wheel takes the page; `skipped`: the visitor did not wait for the song. */
  onDrop: (skipped: boolean) => void
  onDone: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const [touched, setTouched] = useState(false)
  const cb = useRef({ ring, onReady, onWheel, onDrop, onDone })
  cb.current = { ring, onReady, onWheel, onDrop, onDone }
  const act = useRef({ touch: () => {}, skip: () => {}, covered })
  act.current.covered = covered

  // The page behind waits: no gesture, no focus, nothing read out until the wheel takes it.
  useEffect(() => {
    const el = box.current!
    const held: HTMLElement[] = []
    const hold = () => {
      for (const x of el.parentElement?.children ?? [])
        if (x instanceof HTMLElement && x !== el && x !== paper.current && !x.inert && !x.classList.contains('curtain')) {
          x.inert = true
          held.push(x)
        }
    }
    hold()
    // what loads later waits too (the edition's own page)
    const more = new MutationObserver(hold)
    more.observe(el.parentElement!, { childList: true })
    inputHold.on = true
    el.focus({ preventScroll: true })
    let freed = false
    const free = () => {
      if (freed) return
      freed = true
      more.disconnect()
      held.forEach((x) => (x.inert = false))
      inputHold.on = false
    }
    el.addEventListener('house-free', free)
    return free
  }, [])

  useEffect(() => {
    const el = box.current!
    const canvas = document.createElement('canvas')
    canvas.className = 'house-light'
    canvas.setAttribute('aria-hidden', 'true')
    el.prepend(canvas)
    let raf = 0
    let over = false
    const timers: number[] = []
    const later = (f: () => void, ms: number) => void timers.push(window.setTimeout(f, ms))

    let way = kind
    let phase: 'doors' | 'moving' | 'after' | 'out' = 'doors'
    /** The song's second, and the doors' own before the touch (-3: dark, -1: waiting). */
    let s = -3
    let from = 0
    let time = 0
    let last = 0
    let since = 0
    let wheel = false
    let behind = false
    let late = 0
    let odd = false

    const free = () => el.dispatchEvent(new Event('house-free'))
    const arrive = () => {
      if (!wheel) cb.current.onWheel()
      wheel = true
    }
    const done = () => {
      if (over) return
      over = true
      cancelAnimationFrame(raf)
      cb.current.onDone()
    }
    /** Straight to the wheel: Skip, Escape, or the house cannot be shown. */
    const leave = (skipped: boolean) => {
      if (phase === 'out' || phase === 'after' || over) return
      phase = 'out'
      cancelAnimationFrame(raf)
      free()
      arrive()
      cb.current.onDrop(skipped)
      el.classList.add('is-out')
      later(done, 650)
    }

    let scene: HouseScene
    try {
      scene = new HouseScene(canvas, `seal-${NIGHT ? 'white-' : ''}${markToday(drawings.marks.length) + 1}`, white)
    } catch {
      const id = window.setTimeout(() => {
        cb.current.onReady()
        leave(true)
      }, 0)
      timers.push(id)
      act.current.skip = () => leave(true)
      return () => {
        timers.forEach((t) => window.clearTimeout(t))
        canvas.remove()
      }
    }
    const tall = () => scene.tall
    const lost = (e: Event) => {
      e.preventDefault()
      // a canvas that has lost its context may stand black over the page (iPhone): it goes at once
      canvas.style.display = 'none'
      if (phase === 'after') return done()
      leave(true)
    }
    canvas.addEventListener('webglcontextlost', lost)

    void scene.load(() => {
      if (over) return
      scene.draw(doors(-3, 0, tall()))
      cb.current.onReady()
    }).then(async () => {
      if (over) return
      if (scene.failed) {
        cb.current.onReady()
        leave(true)
        return
      }
      // timed while his logo is still being drawn over it; the doors have the canvas again before anyone sees
      if (phase !== 'doors') return
      const ms = await scene.measure(hall(14.4, 3, tall()), () => phase === 'doors')
      if (ms === null || over) return
      if (scene.still && way !== 'still' && !new URLSearchParams(location.search).has('house')) {
        way = 'still'
        audio.enterOn(INDIE_GROOVES, STILL_FROM)
      }
      el.dataset.ms = ms.toFixed(1)
      scene.draw(doors(s, time, tall()))
    })

    act.current.touch = () => {
      if (phase !== 'doors' || act.current.covered) return
      // touched while the doors are still dark: the light comes up with the song
      if (s < -2.4) canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' })
      phase = 'moving'
      from = way === 'short' ? SHORT_FROM : way === 'still' ? STILL_FROM : 0
      s = from
      since = 0
      last = 0
      setTouched(true)
      audio.enter()
    }
    act.current.skip = () => {
      remember()
      leave(true)
    }
    const key = (e: KeyboardEvent) => {
      if (phase === 'after' || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'Escape') act.current.skip()
      else if ((e.key === 'Enter' || e.key === ' ') && !(e.target as Element | null)?.closest?.('button')) act.current.touch()
      else return
      e.preventDefault()
    }
    addEventListener('keydown', key)

    /** The song's second now: its own clock, followed smoothly; it waits a little for the song, and for the pictures. */
    const step = (dt: number) => {
      since += dt
      const a = audio.enterTime()
      if (!scene.ready) {
        behind = true
        s = Math.min(from + 0.9, s + dt)
        if (since > 12) leave(true)
        return
      }
      if (behind) {
        behind = false
        if (a !== null) audio.enterSeek(s)
        s += dt
        return
      }
      if (a === null) {
        const wait = audio.enabled && !audio.blocked && since < 2
        s = wait ? Math.min(from + 0.35, s + dt) : s + dt
        return
      }
      const err = a - s
      if (Math.abs(err) < 1) s += dt * Math.max(0.4, Math.min(1.8, 1 + err * 3))
      else if (err > 0) s = a
      else {
        audio.enterSeek(s)
        s += dt
      }
    }

    /** On white the paper opens from the wheel's centre: a sheet between the page and the light, gone in a second. */
    const uncover = (e: number, at: Ring) => {
      const p = paper.current
      if (!white || !p || p.hidden) return
      const stops = []
      let most = 0
      for (let q = 0; q <= 8; q += 0.4) {
        const a = 1 - smooth(0, 0.55, e * 1.5 - 0.1 - q * 0.36)
        most = Math.max(most, a)
        stops.push(`rgba(245,244,238,${a.toFixed(3)}) ${(q * at.r).toFixed(0)}px`)
      }
      p.style.background = `radial-gradient(circle at ${at.x}px ${at.y}px,${stops.join(',')})`
      if (most < 0.004) p.hidden = true
    }

    const drop = () => {
      phase = 'after'
      remember()
      free()
      arrive()
      cb.current.onDrop(false)
      el.classList.add('is-after')
      // by the clock too, should the frames stop: the light never stays over the page
      later(done, (AFTER + 2) * 1000)
      if (white && way !== 'still') {
        paper.current!.hidden = false
        el.classList.add('is-white')
      }
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (!scene.doorReady) return
      const dt = last ? Math.min(0.25, (now - last) / 1000) : 0
      last = now
      if (phase === 'doors') {
        if (act.current.covered) return
        const moving = way !== 'still'
        const was = s
        s = Math.min(-1, s + dt)
        if (moving) time += dt
        odd = !odd
        // waiting, the doors only breathe: half the frames are enough
        if (s < -1 || was < -1 || (moving && odd)) scene.draw(doors(s, time, tall()))
        return
      }
      if (way === 'still') {
        const before = since
        since += dt
        if (!scene.ready) return
        if (before < 1.2) {
          const m = Math.min(1, since / 1.1)
          if (m < 1) scene.draw(doors(-1, 0, tall()))
          scene.draw(hall(STILL_AT, 3, tall()), m)
        }
        if (since > STILL_HOLD) {
          drop()
          phase = 'out'
          el.classList.add('is-out')
          cancelAnimationFrame(raf)
          later(done, 900)
        }
        return
      }
      time += dt
      step(dt)
      if ((phase as string) === 'out') return
      // frames run late: a smaller picture
      late = dt > 0.027 ? late + 1 : Math.max(0, late - 0.5)
      if (late > 14 && scene.lighter()) late = 0
      if (s >= WHEEL_AT) arrive()
      if (s < DROP) {
        const { shot, over: next, mix } = score(s, time, tall(), way === 'short')
        scene.draw(shot)
        if (next) scene.draw(next, mix)
        return
      }
      if (phase === 'moving') drop()
      const at = cb.current.ring()
      const e = s - DROP
      if (!at || e > AFTER) return done()
      scene.after(e, white, at)
      uncover(e, at)
    }
    raf = requestAnimationFrame(frame)

    const resize = () => {
      if (!scene.doorReady || phase === 'out') return
      scene.resize()
      if (phase === 'doors') scene.draw(doors(s, time, tall()))
    }
    addEventListener('resize', resize)

    if (import.meta.env.DEV || new URLSearchParams(location.search).has('house'))
      Object.assign(window, {
        __house: {
          scene,
          at: () => ({ s, phase, way, time, ready: scene.ready, size: [canvas.width, canvas.height] }),
          /** One picture at the song's second `x`, held. */
          show(x: number, w = way) {
            cancelAnimationFrame(raf)
            const { shot, over: next, mix } = score(x, x + 3, tall(), w === 'short')
            scene.draw(shot)
            if (next) scene.draw(next, mix)
          },
          drop,
          after: (e: number) => {
            const r = cb.current.ring()
            if (r) {
              scene.after(e, white, r)
              if (white && paper.current) paper.current.hidden = false
              uncover(e, r)
            }
          },
        },
      })

    return () => {
      over = true
      cancelAnimationFrame(raf)
      timers.forEach((t) => window.clearTimeout(t))
      removeEventListener('keydown', key)
      removeEventListener('resize', resize)
      canvas.removeEventListener('webglcontextlost', lost)
      scene.dispose()
      canvas.remove()
    }
    // the way is chosen as it opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // the song this opens on, asked for ahead so it answers the touch
  useEffect(() => {
    audio.enterOn(INDIE_GROOVES, kind === 'short' ? SHORT_FROM : kind === 'still' ? STILL_FROM : 0)
  }, [kind])

  return (
    <>
      <div ref={paper} className="house-paper" aria-hidden="true" hidden />
      <div ref={box} className={`house${touched ? ' is-touched' : ''}${covered ? ' is-covered' : ''}`} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Welcome to BECOMING NN">
        <button className="house-touch" onClick={() => act.current.touch()} disabled={touched} aria-label="Touch the light: enter, with sound">
          <span className="house-cue">Touch the light</span>
        </button>
        <p className="house-words is-first">{WELCOME[0]}</p>
        <p className="house-words is-second">{WELCOME[1]}</p>
        <button className="house-skip" onClick={() => act.current.skip()}>
          Skip
        </button>
      </div>
    </>
  )
}
