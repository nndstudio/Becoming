/**
 * 00 — The opening (the artist's direction, 2026-12-10: "the intro is
 * extremely weak … more visceral"). A cold open, cut like a trailer:
 *
 *   Gate       black, one string of light. Touching it plucks it, starts the
 *              sound and the film (browsers allow sound only from a gesture)
 *   Sedona     an atmospheric photograph of Sedona's red rock (stock, by the
 *              artist's decision, credited on screen; never presented as the
 *              artist's own footage) in a film-print treatment: letterbox,
 *              grain, gate weave, light leak, a slate; a Polaroid drops in.
 *              Replaced by the artist's own Sedona clips when supplied
 *   Montage    the artist's works full-bleed, cut on synthesised hits, under
 *              ARTIST. MUSICIAN. DESIGNER. (from the approved line "I am an
 *              artist, a musician and a designer")
 *   Arizona    two of the artist's Arizona paintings, alive
 *   BECOMING   slams over the living colour portrait; the Awakening follows
 *
 * DOM only (no three.js here). Driven by the film clock (film/film.ts), so the
 * playback control, skip and QA seeking all hold. No more than three cuts a
 * second and a single white flash (photosensitivity); reduced motion keeps
 * the cuts and words but drops zooms, weave and grain.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { ARTWORKS, ART_BASE, WELCOME, type ArtworkId } from './content/story'
import { OPENING_PHOTOS } from './content/manifest'
import { motionOf } from './content/motion'
import { film } from './film/film'
import { audio } from './audio/engine'
import { director, subscribe } from './director/director'

const BASE = import.meta.env.BASE_URL

type Shot = { at: number; art?: ArtworkId; photo?: keyof typeof OPENING_PHOTOS; pos?: string }
type Word = { from: number; to: number; text: string; kind: 'name' | 'role' | 'line' | 'title' }

/** The cut list (seconds on the film clock). Cuts at least 0.34 s apart. */
export const SHOTS: Shot[] = [
  { at: 0.35, photo: 'butte', pos: '50% 62%' },
  { at: 5.6, art: 'n28', pos: '50% 42%' },
  { at: 6.15, art: 'n35', pos: '50% 38%' },
  { at: 6.65, art: 'n18', pos: '50% 46%' },
  { at: 7.1, art: 'king', pos: '50% 30%' },
  { at: 7.6, art: 'n25', pos: '50% 50%' },
  { at: 8.15, art: 'ink', pos: '50% 60%' },
  { at: 8.7, art: 'n26', pos: '50% 40%' },
  { at: 9.2, art: 'nirvana', pos: '50% 40%' },
  { at: 9.65, art: 'n27', pos: '40% 40%' },
  { at: 10.1, art: 'ornament', pos: '50% 40%' },
  { at: 10.5, art: 'n33', pos: '50% 50%' },
  { at: 10.9, art: 'n36', pos: '50% 38%' },
  { at: 11.3, art: 'n30', pos: '50% 30%' },
  { at: 11.7, art: 'n13', pos: '50% 35%' },
  { at: 12.1, art: 'n29', pos: '50% 40%' },
  { at: 12.5, art: 'lion', pos: '50% 35%' },
  { at: 12.9 }, // black
  { at: 13.3, art: 'az02', pos: '50% 60%' },
  { at: 14.8, art: 'az03', pos: '50% 60%' },
  { at: 16.1 }, // black: the breath before the title
  { at: 16.35, art: 'color', pos: '50% 35%' },
]
export const WORDS: Word[] = [
  { from: 0.9, to: 5.45, text: 'Niels Nielsen', kind: 'name' },
  { from: 5.6, to: 8.05, text: 'Artist.', kind: 'role' },
  { from: 8.15, to: 10.0, text: 'Musician.', kind: 'role' },
  { from: 10.1, to: 12.85, text: 'Designer.', kind: 'role' },
  { from: 13.0, to: 16.0, text: 'An interactive autobiography', kind: 'line' },
  { from: 16.7, to: 99, text: 'BECOMING', kind: 'title' },
]
const POLAROID = { from: 2.9, to: 5.5 }
const TAGLINE = 18.6
const RISER = { at: 10.6, seconds: 2.25 }
const FLASH = 0.35

const indexAt = <T,>(list: T[], key: (x: T) => number, t: number) => {
  let i = -1
  for (let k = 0; k < list.length; k++) if (key(list[k]) <= t) i = k
  return i
}

/** Timecode as a slate shows it: hh:mm:ss:ff at 24 fps. */
const timecode = (t: number) => {
  const f = Math.floor((t % 1) * 24)
  const s = Math.floor(t)
  const p = (n: number) => String(n).padStart(2, '0')
  return `01:00:${p(s)}:${p(f)}`
}

export function Intro({ active, motion, entered, onEnter }: { active: boolean; motion: boolean; entered: boolean; onEnter: () => void }) {
  const [shot, setShot] = useState(-1)
  const [word, setWord] = useState(-1)
  const [polaroid, setPolaroid] = useState(false)
  const [tagline, setTagline] = useState(false)
  const [held, setHeld] = useState(director.paused)
  const tc = useRef<HTMLSpanElement>(null)
  const last = useRef(0)

  useEffect(() => subscribe(() => setHeld(director.paused)), [])

  // The clock: state changes only at cuts; the timecode is written directly.
  useEffect(() => {
    if (!active || !entered) return
    let raf = 0
    last.current = film.seconds()
    const frame = () => {
      raf = requestAnimationFrame(frame)
      const t = film.seconds()
      const prev = last.current
      last.current = t
      const s = indexAt(SHOTS, (x) => x.at, t)
      const w = WORDS.findIndex((x) => t >= x.from && t < x.to)
      setShot(s)
      setWord(w)
      setPolaroid(t >= POLAROID.from && t < POLAROID.to)
      setTagline(t >= TAGLINE)
      if (tc.current) tc.current.textContent = timecode(t)
      // Sound cues fire when the clock crosses them in play (not on a seek).
      const crossed = (at: number) => prev < at && t >= at && t - prev < 0.5
      if (crossed(FLASH)) audio.impact(1.1)
      for (const x of SHOTS) if (x.at > FLASH && crossed(x.at)) audio.tick(x.art ? 0.7 : 0.3)
      for (const x of WORDS) if (crossed(x.from)) audio.impact(x.kind === 'title' ? 1.3 : x.kind === 'line' ? 0.4 : 0.9)
      if (crossed(POLAROID.from)) audio.tick(1)
      if (crossed(RISER.at)) audio.riser(RISER.seconds)
      if (crossed(16.35)) audio.impact(1.2)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [active, entered])

  const sources = useMemo(
    () =>
      SHOTS.map((s, i) => {
        if (s.photo) return { src: BASE + OPENING_PHOTOS[s.photo].src, video: null }
        if (!s.art) return null
        // A clip only where the shot holds long enough to see it move.
        const holds = (SHOTS[i + 1]?.at ?? 99) - s.at >= 1.2
        const m = motion && holds ? motionOf(s.art) : null
        return { src: ART_BASE + ARTWORKS[s.art].file, video: m?.src ? BASE + m.src : null }
      }),
    [motion],
  )

  // While the gate waits, warm every picture, so no cut lands on an empty frame.
  useEffect(() => {
    if (!active) return
    for (const x of sources) if (x) new Image().src = x.src
    new Image().src = BASE + OPENING_PHOTOS.cliff.src
  }, [active, sources])

  const cur = SHOTS[shot]
  const isPhoto = !!cur?.photo
  const w = WORDS[word]
  // The page's first-gesture listener (App) has already started the sound.
  const enter = () => {
    audio.pluck(82.41, 0.9, 0.3)
    onEnter()
  }

  return (
    <div className={`opening${active ? '' : ' is-leaving'}${entered ? ' is-entered' : ''}${held ? ' is-held' : ''}${isPhoto ? ' is-photo' : ''}`} aria-hidden={!entered}>
      {!entered && (
        <div className="intro-gate">
          <div className="intro-gate-head">
            <p className="intro-gate-eyeline">Niels Nielsen · Becoming</p>
            <p className="intro-welcome">
              <span>{WELCOME[0]}</span> <span>{WELCOME[1]}</span>
            </p>
          </div>
          <button className="intro-string" onClick={enter} aria-label="Begin, with sound">
            <span className="intro-string-line" />
          </button>
          <p className="intro-gate-cue">Touch the string to begin · sound on</p>
        </div>
      )}
      {entered && (
        <>
          <div className="intro-frame">
            {SHOTS.map((s, i) => {
              const src = sources[i]
              if (!src) return null
              const on = i === shot
              // Mount the current cut and the next two (preloaded), no more.
              if (i < shot || i > shot + 2) return null
              return (
                <div key={i} className={`intro-shot${on ? ' is-on' : ''}${s.photo ? ' is-photo' : ''}`} style={{ ['--pos' as string]: s.pos ?? '50% 50%' }}>
                  {src.video && on ? (
                    <video src={src.video} poster={src.src} autoPlay muted loop playsInline />
                  ) : (
                    <img src={src.src} alt="" decoding="async" />
                  )}
                </div>
              )
            })}
            <div className="intro-grain" />
            <div className="intro-leak" />
          </div>
          {shot === 0 && <div className="intro-flash" />}
          <div className="intro-bars" />
          <div className="intro-slate">
            <span>{isPhoto ? 'Sedona, Arizona' : 'Becoming'}</span>
            <span>Reel 01 · Sc {Math.max(1, shot + 1)} · Tk 1</span>
            <span ref={tc}>01:00:00:00</span>
          </div>
          <figure className={`intro-polaroid${polaroid ? ' is-on' : ''}`}>
            <img src={BASE + OPENING_PHOTOS.cliff.src} alt="" decoding="async" />
            <figcaption>Sedona</figcaption>
          </figure>
          {w && (
            <p key={word} className={`intro-word intro-word-${w.kind}`}>
              {w.kind === 'title' ? [...w.text].map((c, i) => <span key={i} style={{ ['--i' as string]: i }}>{c}</span>) : w.text}
            </p>
          )}
          {tagline && <p className="intro-tagline">A life told through art, sound and faith.</p>}
          {isPhoto && (
            <p className="intro-credit">
              Atmospheric photographs of Sedona, not the artist’s footage: {OPENING_PHOTOS.butte.credit}; {OPENING_PHOTOS.cliff.credit}
            </p>
          )}
        </>
      )}
    </div>
  )
}
