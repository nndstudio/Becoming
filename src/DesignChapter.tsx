/**
 * Chapter III — The Creative Soul: Beyond the Interface (the artist's
 * handoff, 2026-12-11). The document for content/design.ts: his narrative
 * verbatim, one passage per beat; his signature typography per scene, each
 * statement with its own choreography; the brands as monumental type that
 * link to the organizations' current sites; his case studies on NNdesign.co;
 * the architecture of his disciplines; an original, conceptual design system
 * to touch; the directory by industry; and the gateway, NN DESIGN.
 *
 * The exhibition (his direction approved 2026-12-24) lays these words over a
 * world of code that answers the hand (gl/code/world.ts, design/hand.ts), and
 * adds his Pirates of the Caribbean site and his tools. `Brands`, `Case`,
 * `Disciplines`, `Directory` and `Gateway` are the editorial edition's too:
 * the exhibition's own versions of the first two are apart, below.
 *
 * Every external link opens in a new tab, so the visitor keeps their place.
 * Interface demonstrations are original and say so: no employer's or
 * government's files, screens or data.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { SystemDemo } from './SystemDemo'
import { Arrow } from './Arrow'
import { caseOf, CHAPTER_III, DESIGN_SCENE_STARTS, DESIGN_STEPS, exhibitBeat, orgOf, stopsOf, type CaseStudy } from './content/design'
import { SKILLS, SNIP } from './content/craft'
import { act, hand, useHand } from './design/hand'
import './design/design.css'

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const
const NEW_TAB = ' (opens in a new tab)'
const OPEN = CHAPTER_III.opening
const pad = (n: number) => String(n).padStart(2, '0')
const wordsOf = (t: string) => t.split(/\s+/).length

/**
 * The phrase at the heart of each paragraph (the artist, 2026-12-11: "More
 * impact on words, phrasing and how it's styled so each phrase and sentence
 * comes to life"): exact substrings of his text, lit in gold italic as they
 * arrive. Styling only: every word stays his, in order.
 */
const EMPHASIS: Record<number, string[]> = {
  0: ['a single medium'],
  1: ['listen', 'see', 'understand'],
  2: ['creative curiosity'],
  3: ['how it made someone feel', 'remarkably intuitive'],
  4: ['empathy, curiosity, observation'],
  5: ['a human being'],
  6: ['increasingly important'],
  7: ['fifteen years'],
  8: ['entirely different creative challenge'],
  9: ['personality', 'audience', 'language'],
  10: ['what made each experience unique'],
  11: ['another dimension'],
  12: ['things that mattered'],
  13: ['designing with humanity in mind'],
  14: ['more than a technical requirement'],
  15: ['a responsibility'],
  16: ['invisible architecture'],
  22: ['greater than themselves'],
  23: ['order to complexity'],
  24: ['evolve alongside the people'],
  25: ['musical'],
  26: ['rhythm'],
  27: ['composition'],
  28: ['movement'],
  29: ['atmosphere, personality and emotion'],
  30: ['began to disappear'],
  31: ['designing interfaces'],
  32: ['exploring experiences'],
  33: ['combined with imagination'],
  34: ['understood'],
  35: ['embraced'],
  36: ['the desire to explore'],
  37: ['beyond the familiar'],
  38: ['a work of art'],
  39: ['stop'],
  44: ['did not disappear'],
  45: ['a part of myself'],
  46: ['my imagination remained alive'],
  47: ['BECOMING'],
  55: ['exist together'],
  56: ['no client brief'],
  57: ['No corporate identity'],
  58: ['someone else’s expectations'],
  59: ['deeply personal'],
  60: ['a single, living expression'],
  61: ['what I can do'],
  62: ['who I am'],
  63: ['still fascinated'],
}

/**
 * A paragraph that comes to life: each sentence on its own line, its words
 * arriving one after another out of a blur, the heart of it lit as it lands.
 * The words are spans in reading order, so it reads as one sentence aloud.
 */
function Phrase({ i, at = 0 }: { i: number; at?: number }) {
  const text = CHAPTER_III.paragraphs[i]
  const marks = EMPHASIS[i] ?? []
  // Mark the emphasised ranges, first occurrence of each.
  const ranges: [number, number][] = []
  for (const m of marks) {
    const k = text.indexOf(m)
    if (k >= 0) ranges.push([k, k + m.length])
  }
  const sentences = text.match(/[^.!?]+[.!?]+["’”]?\s*|[^.!?]+$/g) ?? [text]
  let pos = 0
  let w = 0
  return (
    <>
      {sentences.map((sentence, si) => {
        const start = pos
        pos += sentence.length
        // Words, keeping the spaces, each knowing whether it falls inside a mark.
        const parts = sentence.split(/(\s+)/)
        let off = start
        return (
          <span key={si} className="dz-s" style={{ '--s': si } as CSSProperties}>
            {parts.map((part, pi) => {
              const here = off
              off += part.length
              if (!part.trim()) return part
              const em = ranges.some(([a, b]) => here >= a && here < b)
              const n = w++
              return (
                <span key={pi} className={`dz-w${em ? ' is-em' : ''}`} style={{ '--w': n + at } as CSSProperties}>
                  {part}
                </span>
              )
            })}
          </span>
        )
      })}
    </>
  )
}

interface Props {
  section: { 'data-chapter': string; className: string; inert: boolean | undefined; style: CSSProperties; id: string }
  gl: boolean
  /** The chapter's beat in view (0 when elsewhere). */
  beat: number
}

/** His signatures as they are set in the exhibition: his words, his order, their lines broken to stand large; the line in gold. */
const SET: Record<string, { lines: string[]; gold?: number }> = {
  automotive: { lines: ['Precision.', 'Movement.', 'Experience.'], gold: 1 },
  culture: { lines: ['Each brand', 'had its own', 'personality.'], gold: 2 },
  humanity: { lines: ['Behind every', 'interface is a', 'human being.'], gold: 2 },
  convergence: { lines: ['Three creative', 'languages. One', 'imagination.'], gold: 2 },
  beyond: { lines: ['Beyond', 'the interface.'], gold: 1 },
}
const BRAND_ON = ['Lexus', 'Mazda', 'Harley-Davidson']
const FROM = 'His design, from his portfolio at NNdesign.co.'
const PIRATES = 'Pirates of the Caribbean: On Stranger Tides.'
const ROOM = ['Parks', 'Activities', 'Games']

/** What the hand can do at a beat, said once, quietly. */
const HINT: Record<string, string> = {
  title: 'Drag to turn the emblem', mark: 'Drag to turn the emblem', beyond: 'Drag to turn the emblem', langs: 'Touch the strings', strings: 'Touch the strings', drive: 'Hold to accelerate', brands: 'Tap for the next design',
  rooms: 'Drag to turn the compass', human: 'Press and hold to see behind it', craft: 'Choose one. The emblem is made again in it.', one: 'Touch the painting',
}

/** The space between the words, given to the visitor's hand: a tap, a press, a drag sideways. Up and down still moves the story. */
function Hands() {
  const at = useRef<{ x: number; y: number; last: number; t: number; hold: number; away: boolean } | null>(null)
  const let_go = (e: ReactPointerEvent) => {
    const p = at.current
    if (!p) return
    at.current = null
    window.clearTimeout(p.hold)
    hand.down = false
    act({ press: false })
    if (e.type === 'pointerup' && !p.away && e.timeStamp - p.t < 350) act({ tap: true })
  }
  return (
    <div
      className="dx-hands"
      aria-hidden="true"
      onPointerDown={(e) => {
        if (!e.isPrimary) return
        e.currentTarget.setPointerCapture(e.pointerId)
        hand.down = true
        at.current = { x: e.clientX, y: e.clientY, last: e.clientX, t: e.timeStamp, away: false, hold: window.setTimeout(() => at.current && !at.current.away && act({ press: true }), 360) }
      }}
      onPointerMove={(e) => {
        const p = at.current
        if (!p) return
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) p.away = true
        const across = Math.abs(e.clientX - p.x) > Math.abs(e.clientY - p.y)
        if (p.away && across) act({ drag: e.clientX - p.last })
        p.last = e.clientX
      }}
      onPointerUp={let_go}
      onPointerCancel={let_go}
    />
  )
}

/** Large lines rising out of their own masks. */
function Big({ lines, gold, lit, className = '' }: { lines: string[]; gold?: number; lit?: number; className?: string }) {
  return (
    <p className={`dx-big ${className}`} style={{ '--len': Math.max(...lines.map((l) => l.length)), '--lines': lines.length } as CSSProperties}>
      {lines.map((l, i) => (
        <span key={l} className={`dx-line${i === gold ? ' is-gold' : ''}${lit === undefined ? '' : i === lit ? ' is-lit' : ' is-dim'}`} style={{ '--i': i } as CSSProperties}>
          <span className="dx-in">{l}</span>{' '}
        </span>
      ))}
    </p>
  )
}
/** Music, art, design: the line lit is the one the world is showing. */
function Languages({ lines }: { lines: string[] }) {
  return <Big lines={lines} lit={useHand('lang')} className="is-long" />
}

/** The Lexus page's circuit, driven: his figures for it, and the corner at hand. */
function Circuit({ on }: { on: boolean }) {
  const turn = useHand('turn')
  const miles = useRef<HTMLElement>(null)
  useEffect(() => {
    hand.miles = on ? miles.current : null
    return () => void (hand.miles = null)
  }, [on])
  return (
    <div className={`dx-hud${on ? ' is-on' : ''}`} aria-hidden="true">
      <p className="dx-turn" key={turn}>{turn}</p>
      <dl>
        <div>
          <dt ref={miles}>0.000</dt>
          <dd>miles of 2.238</dd>
        </div>
        <div>
          <dt>11</dt>
          <dd>turns</dd>
        </div>
        <div>
          <dt>180 ft</dt>
          <dd>elevation change</dd>
        </div>
      </dl>
    </div>
  )
}

/** The brand whose screen is showing, large, beside his words on each brand's own language. */
function BrandOn() {
  const k = useHand('brand')
  return (
    <div className="dx-big dx-brand-on" aria-hidden="true" data-unspoken="">
      {BRAND_ON[k].replace('-', '-\n').split('\n').map((l, i) => (
        <span key={k + l} className="dx-line" style={{ '--i': i } as CSSProperties}>
          <span className="dx-in">{l}</span>
        </span>
      ))}
    </div>
  )
}

/** The brands of an industry: each lights as the code draws its name, or shows his own screen of it. */
function Names({ group, on, ...p }: ExhibitProps & { group: string; on: boolean }) {
  const names = CHAPTER_III.brandMoments[group] ?? []
  const lit = useHand('name')
  return (
    <div {...p} style={{ '--lines': names.length, '--len': Math.max(...names.map((n) => n.length)) } as CSSProperties}>
      <p className="eyeline" data-wipe="">
        {GROUP_LABEL[group]} · current websites
      </p>
      <ul className="dx-names">
        {names.map((name, i) => {
          const o = orgOf(name)
          const choose = () => on && act({ name: i })
          return (
            <li key={name} className={on && lit === i ? 'is-lit' : ''} style={{ '--i': i } as CSSProperties} onPointerEnter={(e) => e.pointerType === 'mouse' && choose()} onFocus={choose}>
              {o?.url ? (
                <a href={o.url} {...ext} aria-label={`${o.name}: current website${NEW_TAB}`}>
                  {name}
                </a>
              ) : (
                <span>{name}</span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** One of his case studies, over his own screen of it, full height. */
function Study({ study, ...p }: ExhibitProps & { study: CaseStudy }) {
  return (
    <div {...p}>
      <p className="eyeline" data-wipe="">
        Case study · {study.industry}
      </p>
      <h3 className="dz-case-name" data-split="">
        {study.name}
      </h3>
      <p className="dz-case-title" data-wipe="">
        {study.title}
      </p>
      <p className="dz-case-about" data-wipe="">
        {study.about}
      </p>
      {(study.work || study.id === 'mazda') && (
        <p className="dz-note" data-wipe="">
          {study.workNote ?? FROM}
        </p>
      )}
      {study.id === 'cdc' && (
        <p className="dz-note" data-wipe="">
          Shown without its interfaces: internal systems stay private.
        </p>
      )}
      <a className="dz-case-link" href={study.url} {...ext} data-wipe="" aria-label={`View the ${study.name} case study on NNdesign.co${NEW_TAB}`}>
        View the case study <span aria-hidden="true"><Arrow /></span>
      </a>
    </div>
  )
}

/** His Pirates of the Caribbean site for Disney: its three rooms, turned by its own compass. */
function Pirates(p: ExhibitProps) {
  const room = useHand('room')
  return (
    <div {...p}>
      <h3 className="sr-only">{PIRATES}</h3>
      <p className="dx-credit">
        {PIRATES}
        <br />
        Disney Entertainment. Web design, UX design. {FROM}
      </p>
      <ul className="dx-rooms">
        {ROOM.map((r, k) => (
          <li key={r}>
            <button type="button" aria-pressed={room === k} onClick={() => act({ room: k })}>
              {r}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** What he works in, by his own word: choose one, and his emblem is made again in it. */
function Skills({ on, ...p }: ExhibitProps & { on: boolean }) {
  const chosen = useHand('skill')
  const snip = SNIP[chosen] ?? ''
  let n = 0
  return (
    <div {...p} data-own-keys="">
      <h3 className="sr-only">Code, platforms, motion and 3D</h3>
      <div className="dx-skills">
        {SKILLS.map(([head, list]) => (
          <div key={head}>
            <h4 className="eyeline">{head}</h4>
            <ul>
              {list.map((k) => (
                <li key={k} style={{ '--i': n++ } as CSSProperties}>
                  <button type="button" aria-pressed={on && chosen === k} onClick={() => act({ skill: k })}>
                    {k}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <pre className="dx-snip" key={chosen} aria-hidden="true">
        {snip.split('\n').map((l, i) => (
          <span key={i} style={{ '--i': i } as CSSProperties}>
            {l + '\n'}
          </span>
        ))}
      </pre>
    </div>
  )
}

export function DesignChapter({ section, gl, beat }: Props) {
  const step = DESIGN_STEPS[beat] ?? DESIGN_STEPS[0]
  const sceneId = CHAPTER_III.scenes[step.scene].id
  const ref = useRef<HTMLElement>(null)
  const here = section.className.includes('is-on')
  // The pointer, for the dimensional pieces (the architecture ring, the gateway).
  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--px', ((e.clientX / innerWidth) * 2 - 1).toFixed(3))
    el.style.setProperty('--py', ((e.clientY / innerHeight) * 2 - 1).toFixed(3))
  }
  // Where this beat's words begin: on phones the world ends there.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !gl) return
    hand.touched = 0
    const measure = () => {
      const now = el.querySelector<HTMLElement>(beat === 0 ? '.ch3-head' : '.dz.is-current > .is-current')
      if (!now) return
      hand.top = Math.min(0.74, Math.max(beat === 0 ? 0.12 : 0.3, now.getBoundingClientRect().top / innerHeight))
      act({ words: true })
    }
    measure()
    let id = 0
    const later = () => {
      window.clearTimeout(id)
      id = window.setTimeout(measure, 200)
    }
    void document.fonts?.ready.then(later)
    window.addEventListener('resize', later)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('resize', later)
    }
  }, [beat, gl])
  const now = (b: number) => !gl || beat === b
  const cls = (base: string, b: number) => `${base}${now(b) ? ' is-current' : ''}`
  const inert = (b: number) => (gl && beat !== b ? true : undefined)
  const hint = HINT[step.view]

  return (
    <section {...section} ref={ref} onPointerMove={gl ? onMove : undefined} aria-labelledby="ch3-title" data-scene={gl ? sceneId : undefined} data-view={gl ? step.view.split(':')[0] : undefined}>
      {gl && <Hands />}
      {/* The opening, as the artist drew it (his mock-up, 2026-12-11). */}
      <header className={cls('ch3-head', 0)} data-movement="0">
        <p className="ch3-crumb" data-wipe="">
          {OPEN.crumb.map((c, j) => (
            <span key={j}>
              {j > 0 && <span aria-hidden="true"> / </span>}
              {c}
            </span>
          ))}
        </p>
        <h2 id="ch3-title" className="ch3-words" aria-label={`${OPEN.words.join(' ')} ${CHAPTER_III.subtitle}`}>
          {OPEN.words.map((w, j) => (
            <span key={w} className="ch3-word" style={{ '--i': j } as CSSProperties}>
              <span className="ch3-word-in">{w}</span>
            </span>
          ))}
        </h2>
        <p className="ch3-tagline">{CHAPTER_III.tagline}</p>
        <dl className="ch3-stats">
          {OPEN.stats.map((st, j) => (
            <div key={st.label} style={{ '--i': j } as CSSProperties}>
              <dt>{st.value}</dt>
              <dd>{st.label}</dd>
            </div>
          ))}
        </dl>
        <p className="ch3-line">{OPEN.line}</p>
        <a className="ch3-link" href={OPEN.link.url} {...ext} tabIndex={gl && beat !== 0 ? -1 : undefined}>
          <span className="ch3-link-name">{OPEN.link.label}</span>
          <span className="ch3-link-arrow" aria-hidden="true"><Arrow /></span>
          <span className="ch3-link-cap">{OPEN.link.caption}</span>
          <span className="sr-only">{NEW_TAB}</span>
        </a>
      </header>

      {CHAPTER_III.scenes.map((s, k) => {
        const card = DESIGN_SCENE_STARTS[k]
        const here = !gl || (step.scene === k && step.kind !== 'title')
        const set = SET[s.id]
        return (
          <article key={s.id} id={`design-${s.id}`} data-place={s.id} className={`dz dz-${k + 1}${here ? ' is-current' : ''}`} inert={gl && !here ? true : undefined} aria-labelledby={`dz-${s.id}-title`}>
            <header className={cls('dz-card', card)} data-movement={card}>
              <p className="eyeline dz-label" data-wipe="">
                {pad(k + 1)} / <span id={`dz-${s.id}-title`}>{s.title}</span>
              </p>
              {k === 0 ? <Languages lines={s.signature} /> : <Big lines={set?.lines ?? s.signature} gold={set?.gold} className={set ? '' : 'is-long'} />}
            </header>

            {s.passages.map((ps, j) => {
              const b = card + 1 + j
              const list = ps.length > 2 && ps.every((i) => wordsOf(CHAPTER_III.paragraphs[i]) <= 3)
              const brands = DESIGN_STEPS[b].view === 'brands'
              return (
                <div key={j} className={`${cls('dz-passage', b)}${list ? ' is-list' : ''}${brands ? ' is-brands' : ''}`} data-movement={b} inert={inert(b)}>
                  {brands && <BrandOn />}
                  {ps.map((i, n) => {
                    const text = CHAPTER_III.paragraphs[i]
                    const len = wordsOf(text)
                    const before = ps.slice(0, n).reduce((k, q) => k + wordsOf(CHAPTER_III.paragraphs[q]), 0)
                    return (
                      <p key={i} className={`dz-p ${len <= 9 ? 'is-statement' : len > 30 ? 'is-long' : 'is-mid'}`} style={{ '--i': n, '--p': n } as CSSProperties}>
                        <Phrase i={i} at={list ? n * 6 : before} />
                      </p>
                    )
                  })}
                  {brands && (
                    <p className="dx-credit" data-unspoken="">
                      {FROM}
                    </p>
                  )}
                </div>
              )
            })}

            {stopsOf(s).map((e) => {
              const b = exhibitBeat(k, e)
              const [kind, id = ''] = e.split(':')
              const props = { className: cls(`dz-exhibit dz-${kind === 'brands' ? 'names' : kind}`, b), 'data-movement': b, inert: inert(b) }
              if (kind === 'brands') return <Names key={e} {...props} group={id} on={beat === b} />
              if (kind === 'case') return <Study key={e} {...props} study={caseOf(id)!} />
              if (kind === 'pirates') return <Pirates key={e} {...props} />
              if (kind === 'skills') return <Skills key={e} {...props} on={beat === b} />
              if (kind === 'disciplines') return <Disciplines key={e} {...props} />
              if (kind === 'system') return <SystemDemo key={e} {...props} />
              if (kind === 'directory') return <Directory key={e} {...props} />
              if (kind === 'gateway') return <Gateway key={e} {...props} />
              return null
            })}
          </article>
        )
      })}
      {gl && <Circuit on={here && step.view === 'drive'} />}
      {gl && here && hint && (
        <p className="dx-hint" key={beat} aria-hidden="true">
          {hint}
        </p>
      )}
    </section>
  )
}

export type ExhibitProps = { className: string; 'data-movement': number; inert: boolean | undefined }

const GROUP_LABEL: Record<string, string> = { automotive: 'Automotive', fashion: 'Fashion, apparel and retail', culture: 'Entertainment and lifestyle', humanity: 'Healthcare, insurance, energy and public service' }

/** The brands as monumental type, one after another, each a link to the organization's current site. */
export function Brands({ group, ...p }: ExhibitProps & { group: string }) {
  const names = CHAPTER_III.brandMoments[group] ?? []
  return (
    <div {...p} style={{ '--n': names.length } as CSSProperties}>
      <p className="eyeline" data-wipe="">
        {GROUP_LABEL[group]} · current websites
      </p>
      <ul className="dz-brand-list" data-wipe="">
        {names.map((name, i) => {
          const o = orgOf(name)
          return (
            <li key={name} style={{ '--i': i } as CSSProperties}>
              {o?.url ? (
                <a href={o.url} {...ext} aria-label={`${o.name}: current website${NEW_TAB}`}>
                  {name}
                </a>
              ) : (
                <span>{name}</span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** One of his case studies, its contribution as he described it, and the way to it. */
export function Case({ study, ...p }: ExhibitProps & { study: CaseStudy }) {
  return (
    <div {...p}>
      <p className="eyeline" data-wipe="">
        Case study · {study.industry}
      </p>
      <h3 className="dz-case-name" data-split="">
        {study.name}
      </h3>
      <p className="dz-case-title" data-wipe="">
        {study.title}
      </p>
      <p className="dz-case-about" data-wipe="">
        {study.about}
      </p>
      {study.work && (
        <figure className={`dz-work dz-work-${study.work.length}`} data-wipe="">
          <div className="dz-work-frames">
            {study.work.map((w) => (
              <img key={w.src} src={`${import.meta.env.BASE_URL}${w.src}`} width={w.w} height={w.h} alt={w.alt} loading="lazy" decoding="async" />
            ))}
          </div>
          <figcaption>{study.workNote}</figcaption>
        </figure>
      )}
      {study.id === 'mazda' && <Comparison />}
      {study.id === 'cdc' && (
        <p className="dz-note" data-wipe="">
          Shown without its interfaces: internal systems stay private.
        </p>
      )}
      <a className="dz-case-link" href={study.url} {...ext} data-wipe="" aria-label={`View the ${study.name} case study on NNdesign.co${NEW_TAB}`}>
        View the case study <span aria-hidden="true"><Arrow /></span>
      </a>
    </div>
  )
}

/**
 * The comparison interaction, reconstructed as a concept: three abstract
 * vehicles, any two compared. No Mazda interface, imagery or data: the
 * attributes are relative bars, not specifications.
 */
const VEHICLES = [
  { id: 'a', name: 'Vehicle A', v: [0.62, 0.8, 0.45, 0.7] },
  { id: 'b', name: 'Vehicle B', v: [0.85, 0.55, 0.7, 0.5] },
  { id: 'c', name: 'Vehicle C', v: [0.5, 0.95, 0.9, 0.62] },
]
const ATTRS = ['Efficiency', 'Space', 'Capability', 'Comfort']
function Comparison() {
  const [pair, setPair] = useState<[number, number]>([0, 1])
  const pick = (k: number) => setPair(([a, b]) => (k === a || k === b ? [a, b] : [b, k]))
  return (
    <figure className="dz-compare" data-wipe="" data-own-keys="">
      <figcaption>A conceptual reconstruction of the comparison interaction. Not Mazda’s interface or data.</figcaption>
      <div className="dz-compare-pick" role="group" aria-label="Choose two vehicles to compare">
        {VEHICLES.map((v, k) => (
          <button key={v.id} aria-pressed={pair.includes(k)} onClick={() => pick(k)}>
            <svg viewBox="0 0 120 40" aria-hidden="true">
              <path d={k === 0 ? 'M6 30 L14 20 Q30 10 52 10 L78 10 Q92 12 104 22 L114 24 L114 30 Z' : k === 1 ? 'M6 30 L10 22 Q24 16 40 14 L56 8 L84 8 Q98 12 110 22 L114 30 Z' : 'M6 30 L8 16 Q10 8 24 8 L86 8 Q100 9 106 18 L114 22 L114 30 Z'} />
              <circle cx="30" cy="31" r="6" />
              <circle cx="90" cy="31" r="6" />
            </svg>
            {v.name}
          </button>
        ))}
      </div>
      <table className="dz-compare-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Attribute</span>
            </th>
            <th scope="col">{VEHICLES[pair[0]].name}</th>
            <th scope="col">{VEHICLES[pair[1]].name}</th>
          </tr>
        </thead>
        <tbody>
          {ATTRS.map((a, i) => (
            <tr key={a}>
              <th scope="row">{a}</th>
              {pair.map((k) => (
                <td key={k}>
                  <span className="dz-bar" style={{ '--v': VEHICLES[k].v[i] } as CSSProperties} role="img" aria-label={`${Math.round(VEHICLES[k].v[i] * 10)} of 10`} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

/** The architecture of imagination: his disciplines as a slowly turning structure in depth, not a list of cards. */
export function Disciplines(p: ExhibitProps) {
  const n = CHAPTER_III.disciplines.length
  return (
    <div {...p}>
      <h3 className="dz-disc-title" data-split="">
        The Architecture of Imagination
      </h3>
      <div className="dz-ring-stage" data-wipe="">
        <ul className="dz-ring" style={{ '--n': n } as CSSProperties} aria-label="Disciplines">
          {CHAPTER_III.disciplines.map((d, i) => (
            <li key={d} style={{ '--i': i } as CSSProperties}>
              {d}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** Every organization, by industry; current sites and historical projects told apart; the disclosure he wrote. */
export function Directory(p: ExhibitProps) {
  const [k, setK] = useState(0)
  const id = useId()
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const groups = CHAPTER_III.directory
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const n = (k + d + groups.length) % groups.length
    setK(n)
    tabRefs.current[n]?.focus()
  }
  const g = groups[k]
  const live = g.orgs.filter((o) => o.url).length
  return (
    <div {...p} data-own-keys="">
      <h3 className="dz-dir-title" aria-label="The work, by industry">
        <span className="dz-dir-title-a" aria-hidden="true">
          The work,
        </span>{' '}
        <em className="dz-dir-title-b" aria-hidden="true">
          by industry
        </em>
      </h3>
      <div className="dz-dir" data-wipe="">
        <div className="dz-dir-nav" role="tablist" aria-label="Industries" aria-orientation="vertical" onKeyDown={onKey}>
          {groups.map((x, n) => (
            <button key={x.id} ref={(el) => void (tabRefs.current[n] = el)} role="tab" id={`${id}-t${n}`} aria-selected={k === n} aria-controls={`${id}-p`} tabIndex={k === n ? 0 : -1} onClick={() => setK(n)} style={{ '--i': n } as CSSProperties}>
              <span className="dz-dir-n" aria-hidden="true">
                {pad(n + 1)}
              </span>
              <span className="dz-dir-l">{x.label}</span>
              <span className="dz-dir-c" aria-label={`${x.orgs.length} organizations`}>
                {x.orgs.length}
              </span>
            </button>
          ))}
        </div>
        <div className="dz-dir-panel" role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${k}`} key={g.id} data-own-scroll="">
          <p className="dz-dir-head" aria-hidden="true">
            <span className="dz-dir-ghost">{g.label}</span>
            <span className="dz-dir-meta">
              {pad(k + 1)} / {pad(groups.length)} · {g.orgs.length} {g.orgs.length === 1 ? 'organization' : 'organizations'}
              {live > 0 && ` · ${live} live`}
            </span>
          </p>
          <ul>
            {g.orgs.map((o, i) => (
              <li key={o.name} style={{ '--i': i } as CSSProperties}>
                <span className="dz-dir-i" aria-hidden="true">
                  {pad(i + 1)}
                </span>
                {o.url ? (
                  <a href={o.url} {...ext} aria-label={`${o.name}: current website${NEW_TAB}`}>
                    <span className="dz-dir-name">{o.name}</span> <span className="dz-dir-arrow" aria-hidden="true"><Arrow /></span>
                  </a>
                ) : (
                  <span className="dz-hist">
                    <span className="dz-dir-name">{o.name}</span>
                  </span>
                )}
                <small>{o.url ? 'Current website' : o.status}</small>
              </li>
            ))}
          </ul>
          <p className="dz-cases">
            <span className="dz-k">Case studies on NNdesign.co</span>
            {CHAPTER_III.caseStudies.map((c) => (
              <a key={c.id} href={c.url} {...ext} aria-label={`${c.name}, ${c.title}: case study${NEW_TAB}`}>
                {c.name} <span aria-hidden="true"><Arrow /></span>
              </a>
            ))}
          </p>
        </div>
        <p className="dz-disclosure">{CHAPTER_III.disclosure}</p>
      </div>
    </div>
  )
}

/** The gateway: NN DESIGN. as a monumental, dimensional link to his professional site. */
export function Gateway(p: ExhibitProps) {
  const gw = CHAPTER_III.gateway
  return (
    <div {...p}>
      <a className="dz-gate-mark" href={gw.primary.url} {...ext} aria-label={`NN Design: ${gw.primary.label}${NEW_TAB}`}>
        <span className="dz-gate-nn" data-wipe="">
          NN
        </span>
        <span className="dz-gate-design" data-wipe="">
          DESIGN.
        </span>
      </a>
      <p className="dz-gate-statement" data-split="">
        {gw.statement}
      </p>
      <div className="dz-gate-links" data-wipe="">
        <a href={gw.primary.url} {...ext} className="is-primary">
          {gw.primary.label} <span aria-hidden="true">→</span>
          <span className="sr-only">{NEW_TAB}</span>
        </a>
        <a href={gw.secondary.url} {...ext}>
          {gw.secondary.label} <span aria-hidden="true">→</span>
          <span className="sr-only">{NEW_TAB}</span>
        </a>
      </div>
    </div>
  )
}
