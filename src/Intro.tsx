/**
 * 00 — The opening (the artist's direction, 2026-12-10: "the intro is
 * extremely weak … more visceral"). A cold open, cut like a trailer:
 *
 *   Gate       black, one string of light. Touching it plucks it, starts the
 *              sound and the film (browsers allow sound only from a gesture)
 *   Entering   black; sacred geometry (the navigation's language: a dial,
 *              Metatron's cube, the Flower of Life, a hexagram) draws itself
 *              in light round YOU ARE ENTERING / BECOMING NN (the artist,
 *              2026-12-12: "darker more intense … sacred geometry … Remove
 *              all Sedona images … you are entering becoming NN using bold
 *              font style"); it flares and the montage cuts in
 *   Montage    the artist's works full-bleed, cut on synthesised hits, under
 *              ARTIST. MUSICIAN. DESIGNER. (from the approved line "I am an
 *              artist, a musician and a designer")
 *   Arizona    two of the artist's Arizona paintings, alive
 *   BECOMING   slams over the living colour portrait; the Awakening follows
 *
 * DOM only (no three.js here). Driven by the film clock (film/film.ts), so the
 * playback control, skip and QA seeking all hold. No more than three cuts a
 * second and a single soft flare (photosensitivity); the geometry stays with
 * the film, turning a notch on every cut. Reduced motion keeps the cuts and
 * words, the geometry drawn whole and still, and drops zooms.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { ARTWORKS, ART_BASE, WELCOME, type ArtworkId } from './content/story'
import { motionOf } from './content/motion'
import { film } from './film/film'
import { audio } from './audio/engine'
import { director, subscribe } from './director/director'

const BASE = import.meta.env.BASE_URL

type Shot = { at: number; art?: ArtworkId; pos?: string }
type Word = { from: number; to: number; text: string; kind: 'enter' | 'role' | 'line' | 'title' }

/** The cut list (seconds on the film clock). Cuts at least 0.34 s apart. */
export const SHOTS: Shot[] = [
  { at: 0.35 }, // black: the geometry draws itself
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
  { from: 0.9, to: 5.45, text: 'BECOMING NN', kind: 'enter' },
  { from: 5.6, to: 8.05, text: 'Artist.', kind: 'role' },
  { from: 8.15, to: 10.0, text: 'Musician.', kind: 'role' },
  { from: 10.1, to: 12.85, text: 'Designer.', kind: 'role' },
  { from: 13.0, to: 16.0, text: 'An interactive autobiography', kind: 'line' },
  { from: 16.7, to: 99, text: 'BECOMING', kind: 'title' },
]
const TAGLINE = 18.6
const RISERS = [{ at: 3.1, seconds: 2.4 }, { at: 10.6, seconds: 2.25 }]
const FLASH = 0.35

const indexAt = <T,>(list: T[], key: (x: T) => number, t: number) => {
  let i = -1
  for (let k = 0; k < list.length; k++) if (key(list[k]) <= t) i = k
  return i
}

/** Where the geometry stands: drawing round the words, behind the cuts, round the title. */
const stageOf = (t: number) => (t < 5.6 ? 'enter' : t < 16.35 ? 'cut' : 'title')

// Metatron's cube: the thirteen circles of the Fruit of Life (centre, six at
// r, six at 2r), every centre joined to every other.
const R = 26
const FRUIT = [[0, 0], ...[0, 1, 2, 3, 4, 5].map((k) => [R * Math.cos((k * Math.PI) / 3 - Math.PI / 2), R * Math.sin((k * Math.PI) / 3 - Math.PI / 2)]), ...[0, 1, 2, 3, 4, 5].map((k) => [2 * R * Math.cos((k * Math.PI) / 3 - Math.PI / 2), 2 * R * Math.sin((k * Math.PI) / 3 - Math.PI / 2)])]
const CUBE = FRUIT.flatMap((a, i) => FRUIT.slice(i + 1).map((b) => [a, b]))
const SEED = [[0, 0], ...[0, 1, 2, 3, 4, 5].map((k) => [13 * Math.cos((k * Math.PI) / 3), 13 * Math.sin((k * Math.PI) / 3)])]
const tri = (r: number, a: number) => [0, 1, 2].map((k) => `${(r * Math.cos(a + (k * 2 * Math.PI) / 3)).toFixed(2)},${(r * Math.sin(a + (k * 2 * Math.PI) / 3)).toFixed(2)}`).join(' ')
const f2 = (n: number) => n.toFixed(2)

// The letter's module (viewBox 0..100), after Tory's Champ fleury (1529) and Pacioli's De divina proportione
// (1509): the square divided ten by ten (Tory: Apollo and the nine Muses make the height of the I), its
// lines running past the square with a cross-tick where they leave it; over it the circle, the diagonals,
// the centre cross, and Pacioli's small compass circles at the feet that set the serifs.
/** A word set letter by letter, each in its own cell (as Tory sets each capital in its own square). */
const Cells = ({ word }: { word: string }) => (
  <>
    {[...word].map((c, i) => (
      <span key={i} className="ie-c">
        {c}
      </span>
    ))}
  </>
)
// Each letter's own figure from the tradition, drawn over Tory's square (viewBox 0..100), in letter order:
// B E C O M I N G, then N N (the artist, 2026-12-12: "each letter should have its own sacred geometry design").
const ring = (cx: number, cy: number, r: number) => `M${f2(cx - r)} ${f2(cy)}a${f2(r)} ${f2(r)} 0 1 0 ${f2(2 * r)} 0a${f2(r)} ${f2(r)} 0 1 0 ${f2(-2 * r)} 0`
const poly = (pts: number[][], close = true) => 'M' + pts.map(([x, y]) => `${f2(x)} ${f2(y)}`).join('L') + (close ? 'Z' : '')
const PHI = (1 + Math.sqrt(5)) / 2
const FIGURES: { name: string; d: string[] }[] = [
  // B: the vesica piscis, two circles each through the other's centre, one for each bowl.
  { name: 'vesica piscis', d: [ring(50, 100 / 3, 100 / 3), ring(50, 200 / 3, 100 / 3), poly([[50, 100 / 3], [50 + 28.87, 50], [50, 200 / 3], [50 - 28.87, 50]]), 'M50 0V100', poly([[50 - 28.87, 50], [50 + 28.87, 50]], false)] },
  // E: the Tetractys of Pythagoras, ten points in rows of four, three, two, one, laid along the arms.
  {
    name: 'tetractys',
    d: [
      poly([[18, 12.5], [82, 50], [18, 87.5]]),
      // the lattice that joins the ten points: rows parallel to each side of the triangle
      'M18 37.5L60.7 62.5M18 62.5L39.3 75M18 37.5L39.3 25M18 62.5L60.7 37.5M39.3 25V75M60.7 37.5V62.5M39.3 25L60.7 37.5M39.3 75L60.7 62.5',
      ...[[18, [12.5, 37.5, 62.5, 87.5]], [39.3, [25, 50, 75]], [60.7, [37.5, 62.5]], [82, [50]]].flatMap(([x, ys]) => (ys as number[]).map((y) => ring(x as number, y, 3.6))),
    ],
  },
  // C: the golden spiral, opening as the C opens.
  {
    name: 'golden spiral',
    d: [
      (() => {
        const b = Math.log(PHI) / (Math.PI / 2)
        const pts: number[][] = []
        for (let t = -5 * Math.PI; t <= 0.001; t += Math.PI / 40) {
          const r = 47 * Math.exp(b * t)
          pts.push([54 + r * Math.cos(t + Math.PI * 0.25), 50 + r * Math.sin(t + Math.PI * 0.25)])
        }
        return poly(pts, false)
      })(),
      ring(54, 50, 47 / PHI),
      // the golden rectangle and its whirling squares
      'M63.3 19V78.3M63.3 41.6H100M77.4 41.6V78.3M63.3 64.3H77.4',
    ],
  },
  // O: the Seed of Life, seven circles; the O is Tory's most ideal form.
  { name: 'seed of life', d: [ring(50, 50, 44), ring(50, 50, 22), ...[0, 1, 2, 3, 4, 5].map((k) => ring(50 + 22 * Math.cos((k * Math.PI) / 3), 50 + 22 * Math.sin((k * Math.PI) / 3), 22))] },
  // M: ad triangulum, the Gothic masons' equilateral triangles, peaks and valley.
  { name: 'ad triangulum', d: [poly([[0, 100], [50, 13.4], [100, 100]]), poly([[0, 13.4], [100, 13.4], [50, 100]]), poly([[25, 56.7], [75, 56.7], [50, 100]]), poly([[25, 56.7], [50, 13.4], [75, 56.7]])] },
  // I: Tory's I, its height in ten (Apollo and the nine Muses), in the double square, the 1:2 of the
  // Holy of Holies, with its diagonals.
  { name: 'ten measures', d: ['M50 -6V106', poly([[27, 4], [73, 4], [73, 96], [27, 96]]), 'M27 4L73 96M73 4L27 96M27 50H73', ...[5, 15, 25, 35, 45, 55, 65, 75, 85, 95].map((y) => ring(50, y, 2.6))] },
  // N: ad quadratum, the square turning within the square along the diagonal.
  { name: 'ad quadratum', d: [poly([[50, 0], [100, 50], [50, 100], [0, 50]]), poly([[25, 25], [75, 25], [75, 75], [25, 75]]), poly([[50, 25], [75, 50], [50, 75], [25, 50]]), ring(50, 50, 35.36), 'M0 0L100 100'] },
  // G: Metatron's cube within the G's round.
  {
    name: 'metatron',
    d: (() => {
      const P = [[50, 50], ...[0, 1, 2, 3, 4, 5].map((k) => [50 + 21 * Math.cos((k * Math.PI) / 3 - Math.PI / 2), 50 + 21 * Math.sin((k * Math.PI) / 3 - Math.PI / 2)]), ...[0, 1, 2, 3, 4, 5].map((k) => [50 + 42 * Math.cos((k * Math.PI) / 3 - Math.PI / 2), 50 + 42 * Math.sin((k * Math.PI) / 3 - Math.PI / 2)])]
      return [P.map(([x, y]) => ring(x, y, 10.5)).join(''), P.flatMap((a, i) => P.slice(i + 1).map((b) => `M${f2(a[0])} ${f2(a[1])}L${f2(b[0])} ${f2(b[1])}`)).join('')]
    })(),
  },
  // N: Euclid's first proposition, two circles on one line giving the equilateral triangle.
  { name: 'euclid i.1', d: [ring(32, 62, 36), ring(68, 62, 36), poly([[32, 62], [68, 62], [50, 30.82]]), poly([[32, 62], [50, 93.18], [68, 62]], false)] },
  // N: the pentagram in its circle, every crossing in the golden ratio.
  {
    name: 'pentagram',
    d: (() => {
      const v = [0, 1, 2, 3, 4].map((k) => [50 + 48 * Math.cos(((-90 + 72 * k) * Math.PI) / 180), 52 + 48 * Math.sin(((-90 + 72 * k) * Math.PI) / 180)])
      const w = [0, 1, 2, 3, 4].map((k) => [50 + (48 / PHI / PHI) * Math.cos(((90 + 72 * k) * Math.PI) / 180), 52 + (48 / PHI / PHI) * Math.sin(((90 + 72 * k) * Math.PI) / 180)])
      return [ring(50, 52, 48), poly([v[0], v[2], v[4], v[1], v[3]]), poly(w)]
    })(),
  },
]

function Module({ n }: { n: number }) {
  const fig = FIGURES[n % FIGURES.length]
  return (
    <svg className="ie-module" viewBox="0 0 100 100" aria-hidden="true" data-figure={fig.name}>
      {fig.d.map((d, j) => (
        <path key={j} className="ie-m-fig" d={d} pathLength="1" style={{ ['--j' as string]: j }} />
      ))}
    </svg>
  )
}

/** The opening's sacred geometry: hairlines of light, drawn line by line (--d is each line's moment). */
function Sacred({ stage, kick }: { stage: string; kick: number }) {
  return (
    <svg className={`intro-sacred is-${stage}`} viewBox="-100 -100 200 200" aria-hidden="true" style={{ ['--k' as string]: kick }}>
      <g className="is-dial">
        <circle r="97" pathLength="1" style={{ ['--d' as string]: 0 }} />
        <circle className="is-dash" r="91" />
        {Array.from({ length: 72 }, (_, i) => {
          const a = (i * Math.PI) / 36
          const r2 = i % 6 === 0 ? 84 : 88.5
          return <line key={i} className="is-tick" x1={f2(97 * Math.cos(a))} y1={f2(97 * Math.sin(a))} x2={f2(r2 * Math.cos(a))} y2={f2(r2 * Math.sin(a))} style={{ ['--d' as string]: (i % 36) / 36 }} />
        })}
      </g>
      <g className="is-cube">
        {FRUIT.map(([x, y], i) => (
          <circle key={i} cx={f2(x)} cy={f2(y)} r={R / 2} pathLength="1" style={{ ['--d' as string]: 0.2 + i * 0.05 }} />
        ))}
        {CUBE.map(([a, b], i) => (
          <line key={i} x1={f2(a[0])} y1={f2(a[1])} x2={f2(b[0])} y2={f2(b[1])} pathLength="1" style={{ ['--d' as string]: 0.5 + (i % 13) * 0.07 }} />
        ))}
      </g>
      <g className="is-star">
        <polygon points={tri(2 * R, -Math.PI / 2)} pathLength="1" style={{ ['--d' as string]: 1.3 }} />
        <polygon points={tri(2 * R, Math.PI / 2)} pathLength="1" style={{ ['--d' as string]: 1.45 }} />
      </g>
      <g className="is-seed">
        {SEED.map(([x, y], i) => (
          <circle key={i} cx={f2(x)} cy={f2(y)} r="13" pathLength="1" style={{ ['--d' as string]: 0.1 + i * 0.08 }} />
        ))}
      </g>
      <circle className="is-core" r="3.2" />
    </svg>
  )
}

export function Intro({ active, motion, entered, onEnter }: { active: boolean; motion: boolean; entered: boolean; onEnter: () => void }) {
  const [shot, setShot] = useState(-1)
  const [word, setWord] = useState(-1)
  const [tagline, setTagline] = useState(false)
  const [held, setHeld] = useState(director.paused)
  const last = useRef(0)

  useEffect(() => subscribe(() => setHeld(director.paused)), [])

  // The clock: state changes only at cuts.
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
      setTagline(t >= TAGLINE)
      // Sound cues fire when the clock crosses them in play (not on a seek).
      const crossed = (at: number) => prev < at && t >= at && t - prev < 0.5
      if (crossed(FLASH)) audio.impact(1.1)
      for (const x of SHOTS) if (x.at > FLASH && crossed(x.at)) audio.tick(x.art ? 0.7 : 0.3)
      for (const x of WORDS) if (crossed(x.from)) audio.impact(x.kind === 'title' ? 1.3 : x.kind === 'line' ? 0.4 : 0.9)
      // BECOMING NN: written in outline, then two slices of signal and the lock (CSS times, from 0.9 s).
      if (crossed(2.65)) audio.tick(0.45)
      if (crossed(2.75)) audio.tick(0.6)
      if (crossed(2.95)) audio.impact(1.2)
      for (const r of RISERS) if (crossed(r.at)) audio.riser(r.seconds)
      if (crossed(16.35)) audio.impact(1.2)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [active, entered])

  const sources = useMemo(
    () =>
      SHOTS.map((s, i) => {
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
  }, [active, sources])

  const w = WORDS[word]
  const stage = stageOf(SHOTS[shot]?.at ?? 0)
  // The dial turns a notch on every cut of the montage.
  const kick = Math.max(0, shot - 1)
  // The page's first-gesture listener (App) has already started the sound.
  const enter = () => {
    audio.pluck(82.41, 0.9, 0.3)
    onEnter()
  }

  return (
    <div className={`opening${active ? '' : ' is-leaving'}${entered ? ' is-entered' : ''}${held ? ' is-held' : ''} is-${stage}`} aria-hidden={!entered}>
      {!entered && (
        <div className="intro-gate">
          <Sacred stage="gate" kick={0} />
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
                <div key={i} className={`intro-shot${on ? ' is-on' : ''}`} style={{ ['--pos' as string]: s.pos ?? '50% 50%' }}>
                  {src.video && on ? (
                    <video src={src.video} poster={src.src} autoPlay muted loop playsInline />
                  ) : (
                    <img src={src.src} alt="" decoding="async" />
                  )}
                </div>
              )
            })}
            <div className="intro-shade" />
          </div>
          <Sacred stage={stage} kick={kick} />
          {shot === 0 && <div className="intro-flash" />}
          <div className="intro-bars" />
          {w && (
            <p key={word} className={`intro-word intro-word-${w.kind}`}>
              {w.kind === 'enter' ? (
                <>
                  <span className="intro-enter-lead">
                    You are entering
                  </span>
                  <span className="intro-enter-name">
                    {w.text.split(' ').map((word, k) => (
                      // The word as a hairline outline, two slices of signal, and the solid white it locks into.
                      <span key={k} className="intro-enter-word" style={{ ['--w' as string]: k }}>
                        <span className="ie-outline">
                          <Cells word={word} />
                        </span>
                        <span className="ie-slice ie-a" aria-hidden="true">
                          <Cells word={word} />
                        </span>
                        <span className="ie-slice ie-b" aria-hidden="true">
                          <Cells word={word} />
                        </span>
                        <span className="ie-fill" aria-hidden="true">
                          <Cells word={word} />
                        </span>
                        {/* Each letter constructed as the Renaissance masters built capitals (Alberti, Pacioli's De divina
                            proportione 1509, Tory's Champ fleury 1529): in a square and its circle, by ruler and compass. */}
                        <span className="ie-geo" aria-hidden="true">
                          {[...word].map((c, i) => (
                            <span key={i} className="ie-c" style={{ ['--l' as string]: i + k * 8 }}>
                              {c}
                              <Module n={i + k * 8} />
                            </span>
                          ))}
                        </span>
                        <i className="ie-head" />
                        {/* Construction lines, as the navigation draws them: cap line, baseline, a scale of ticks. */}
                        <i className="ie-rule ie-cap" />
                        <i className="ie-rule ie-base" />
                        <i className="ie-ticks" />
                      </span>
                    ))}
                  </span>
                </>
              ) : w.kind === 'title' ? (
                [...w.text].map((c, i) => <span key={i} style={{ ['--i' as string]: i }}>{c}</span>)
              ) : (
                w.text
              )}
            </p>
          )}
          {tagline && <p className="intro-tagline">A life told through art, sound and faith.</p>}
        </>
      )}
    </div>
  )
}
