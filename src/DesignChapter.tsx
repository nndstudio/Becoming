/**
 * Chapter III — The Creative Soul: Beyond the Interface (the artist's
 * handoff, 2026-12-11). The document for content/design.ts: his narrative
 * verbatim, one passage per beat; his signature typography per scene, each
 * statement with its own choreography; the brands as monumental type that
 * link to the organizations' current sites; his case studies on NNdesign.co;
 * the architecture of his disciplines; an original, conceptual design system
 * to touch; the directory by industry; and the gateway, NN DESIGN.
 *
 * Every external link opens in a new tab, so the visitor keeps their place.
 * Interface demonstrations are original and say so: no employer's or
 * government's files, screens or data.
 */
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { caseOf, CHAPTER_III, DESIGN_SCENE_STARTS, DESIGN_STEPS, exhibitBeat, orgOf, type CaseStudy } from './content/design'

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const
const NEW_TAB = ' (opens in a new tab)'
const OPEN = CHAPTER_III.opening
const pad = (n: number) => String(n).padStart(2, '0')
const wordsOf = (t: string) => t.split(/\s+/).length

interface Props {
  section: { 'data-chapter': string; className: string; inert: boolean | undefined; style: CSSProperties; id: string }
  gl: boolean
  /** The chapter's beat in view (0 when elsewhere). */
  beat: number
}

export function DesignChapter({ section, gl, beat }: Props) {
  const step = DESIGN_STEPS[beat] ?? DESIGN_STEPS[0]
  const sceneId = CHAPTER_III.scenes[step.scene].id
  const ref = useRef<HTMLElement>(null)
  // The pointer, for the dimensional pieces (the architecture ring, the gateway).
  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--px', ((e.clientX / innerWidth) * 2 - 1).toFixed(3))
    el.style.setProperty('--py', ((e.clientY / innerHeight) * 2 - 1).toFixed(3))
  }
  const now = (b: number) => !gl || beat === b
  const cls = (base: string, b: number) => `${base}${now(b) ? ' is-current' : ''}`
  const inert = (b: number) => (gl && beat !== b ? true : undefined)

  return (
    <section {...section} ref={ref} onPointerMove={gl ? onMove : undefined} aria-labelledby="ch3-title" data-scene={gl ? sceneId : undefined}>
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
          <span className="ch3-link-arrow" aria-hidden="true">↗</span>
          <span className="ch3-link-cap">{OPEN.link.caption}</span>
          <span className="sr-only">{NEW_TAB}</span>
        </a>
      </header>

      {CHAPTER_III.scenes.map((s, k) => {
        const card = DESIGN_SCENE_STARTS[k]
        const here = !gl || (step.scene === k && step.kind !== 'title')
        return (
          <article key={s.id} id={`design-${s.id}`} data-place={s.id} className={`dz dz-${k + 1}${here ? ' is-current' : ''}`} inert={gl && !here ? true : undefined} aria-labelledby={`dz-${s.id}-title`}>
            <header className={cls('dz-card', card)} data-movement={card}>
              <p className="eyeline dz-label" data-wipe="">
                {pad(k + 1)} / <span id={`dz-${s.id}-title`}>{s.title}</span>
              </p>
              <p className="dz-signature" style={{ '--len': Math.max(...s.signature.map((l) => l.length)) } as CSSProperties}>
                {s.signature.map((line, j) => (
                  <span key={j} className={`dz-sig dz-sig-${j + 1}`} data-wipe="" style={{ '--i': j } as CSSProperties}>
                    <span className="dz-sig-in">{line}</span>
                  </span>
                ))}
              </p>
            </header>

            {s.passages.map((ps, j) => {
              const b = card + 1 + j
              const list = ps.length > 2 && ps.every((i) => wordsOf(CHAPTER_III.paragraphs[i]) <= 3)
              return (
                <div key={j} className={`${cls('dz-passage', b)}${list ? ' is-list' : ''}`} data-movement={b} inert={inert(b)}>
                  {ps.map((i, n) => {
                    const text = CHAPTER_III.paragraphs[i]
                    return (
                      <p key={i} data-split="" className={wordsOf(text) <= 9 ? 'is-statement' : undefined} style={list ? ({ '--i': n } as CSSProperties) : undefined}>
                        {text}
                      </p>
                    )
                  })}
                </div>
              )
            })}

            {(s.exhibits ?? []).map((e, j) => {
              const b = exhibitBeat(k, j)
              const [kind, id = ''] = e.split(':')
              const props = { className: cls(`dz-exhibit dz-${kind}`, b), 'data-movement': b, inert: inert(b) }
              if (kind === 'brands') return <Brands key={e} {...props} group={id} />
              if (kind === 'case') return <Case key={e} {...props} study={caseOf(id)!} />
              if (kind === 'disciplines') return <Disciplines key={e} {...props} />
              if (kind === 'system') return <SystemDemo key={e} {...props} />
              if (kind === 'directory') return <Directory key={e} {...props} />
              if (kind === 'gateway') return <Gateway key={e} {...props} />
              return null
            })}
          </article>
        )
      })}
    </section>
  )
}

type ExhibitProps = { className: string; 'data-movement': number; inert: boolean | undefined }

const GROUP_LABEL: Record<string, string> = { automotive: 'Automotive', fashion: 'Fashion, apparel and retail', culture: 'Entertainment and lifestyle', humanity: 'Healthcare, insurance, energy and public service' }

/** The brands as monumental type, one after another, each a link to the organization's current site. */
function Brands({ group, ...p }: ExhibitProps & { group: string }) {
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
function Case({ study, ...p }: ExhibitProps & { study: CaseStudy }) {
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
        View the case study <span aria-hidden="true">↗</span>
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
function Disciplines(p: ExhibitProps) {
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

/**
 * An original design system, assembled from its tokens and then touched: a
 * concept made for BECOMING, not a client's system. Foundations (colour,
 * spacing, type), components (buttons, input, tabs, switch), states (focus
 * made visible) and a responsive grid the visitor resizes.
 */
const TOKENS = [
  { name: 'ink', v: '#0b0d12' },
  { name: 'paper', v: '#eef0f4' },
  { name: 'signal', v: '#3d6bff' },
  { name: 'pigment', v: '#e7137d' },
  { name: 'gold', v: '#f2a93b' },
  { name: 'calm', v: '#58c4d0' },
]
const SPACE = [4, 8, 12, 16, 24, 32, 48, 64]
const TYPE = [12, 16, 20, 28, 40, 64]
const TABS = ['Foundations', 'Components', 'Responsive']
function SystemDemo(p: ExhibitProps) {
  const [tab, setTab] = useState(0)
  const [focus, setFocus] = useState(false)
  const [email, setEmail] = useState('')
  const [tried, setTried] = useState(false)
  const [on, setOn] = useState(true)
  const [cols, setCols] = useState(4)
  const [pressed, setPressed] = useState(0)
  const id = useId()
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const onTabKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const k = (tab + d + TABS.length) % TABS.length
    setTab(k)
    tabRefs.current[k]?.focus()
  }
  const invalid = tried && !/^\S+@\S+\.\S+$/.test(email)
  return (
    <div {...p} data-own-keys="">
      <div className="dz-sys-head">
        <h3 data-split="">Order within complexity.</h3>
        <p className="dz-note" data-wipe="">
          An original design system made for BECOMING to show the craft: not a client’s or a government’s system.
        </p>
      </div>
      <div className={`dz-sys${focus ? ' show-focus' : ''}`} data-wipe="">
        <div className="dz-tabs" role="tablist" aria-label="The system" onKeyDown={onTabKey}>
          {TABS.map((t, k) => (
            <button key={t} ref={(el) => void (tabRefs.current[k] = el)} role="tab" id={`${id}-t${k}`} aria-selected={tab === k} aria-controls={`${id}-p${k}`} tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)}>
              {t}
            </button>
          ))}
          <label className="dz-switch dz-focus-toggle">
            <input type="checkbox" role="switch" checked={focus} onChange={(e) => setFocus(e.target.checked)} />
            <span aria-hidden="true" />
            Show focus states
          </label>
        </div>

        <div role="tabpanel" id={`${id}-p0`} aria-labelledby={`${id}-t0`} hidden={tab !== 0} className="dz-panel dz-found">
          <ul className="dz-swatches" aria-label="Colour tokens">
            {TOKENS.map((t, i) => (
              <li key={t.name} style={{ '--c': t.v, '--i': i } as CSSProperties}>
                <span className="dz-swatch" />
                <code>color.{t.name}</code>
              </li>
            ))}
          </ul>
          <ul className="dz-space" aria-label="Spacing scale">
            {SPACE.map((s, i) => (
              <li key={s} style={{ '--s': `${s}px`, '--i': i } as CSSProperties}>
                <span />
                <code>{s}</code>
              </li>
            ))}
          </ul>
          <ul className="dz-scale" aria-label="Type scale">
            {TYPE.map((s, i) => (
              <li key={s} style={{ '--fs': `${s}px`, '--i': i } as CSSProperties}>
                Aa<code>{s}</code>
              </li>
            ))}
          </ul>
        </div>

        <div role="tabpanel" id={`${id}-p1`} aria-labelledby={`${id}-t1`} hidden={tab !== 1} className="dz-panel dz-comp">
          <div className="dz-row">
            <button className="dz-btn is-primary" onClick={() => setPressed((n) => n + 1)}>
              Primary
            </button>
            <button className="dz-btn">Secondary</button>
            <button className="dz-btn" disabled>
              Disabled
            </button>
            {pressed > 0 && (
              <span className="dz-feedback" role="status">
                Pressed {pressed} {pressed === 1 ? 'time' : 'times'}
              </span>
            )}
          </div>
          <form
            className="dz-field"
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              setTried(true)
            }}
          >
            <label htmlFor={`${id}-email`}>Email</label>
            <span className="dz-hint" id={`${id}-hint`}>
              A demonstration: nothing is sent or kept.
            </span>
            <div className="dz-input-row">
              <input id={`${id}-email`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={invalid} aria-describedby={`${id}-hint${invalid ? ` ${id}-err` : ''}`} autoComplete="off" />
              <button className="dz-btn is-primary" type="submit">
                Check
              </button>
            </div>
            {invalid && (
              <span className="dz-error" id={`${id}-err`} role="alert">
                Enter an email address like name@example.com.
              </span>
            )}
            {tried && !invalid && (
              <span className="dz-ok" role="status">
                Looks right.
              </span>
            )}
          </form>
          <label className="dz-switch">
            <input type="checkbox" role="switch" checked={on} onChange={(e) => setOn(e.target.checked)} />
            <span aria-hidden="true" />
            Motion {on ? 'on' : 'off'}
          </label>
        </div>

        <div role="tabpanel" id={`${id}-p2`} aria-labelledby={`${id}-t2`} hidden={tab !== 2} className="dz-panel dz-resp">
          <label className="dz-range">
            Columns: {cols}
            <input type="range" min={1} max={6} value={cols} onChange={(e) => setCols(+e.target.value)} />
          </label>
          <div className="dz-grid" style={{ '--cols': cols } as CSSProperties} aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} style={{ '--i': i } as CSSProperties} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Every organization, by industry; current sites and historical projects told apart; the disclosure he wrote. */
function Directory(p: ExhibitProps) {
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
  return (
    <div {...p} data-own-keys="">
      <h3 data-split="">The work, by industry</h3>
      <div className="dz-dir" data-wipe="">
        <div className="dz-dir-nav" role="tablist" aria-label="Industries" aria-orientation="vertical" onKeyDown={onKey}>
          {groups.map((x, n) => (
            <button key={x.id} ref={(el) => void (tabRefs.current[n] = el)} role="tab" id={`${id}-t${n}`} aria-selected={k === n} aria-controls={`${id}-p`} tabIndex={k === n ? 0 : -1} onClick={() => setK(n)}>
              {x.label}
            </button>
          ))}
        </div>
        <div className="dz-dir-panel" role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${k}`} key={g.id}>
          <ul>
            {g.orgs.map((o, i) => (
              <li key={o.name} style={{ '--i': i } as CSSProperties}>
                {o.url ? (
                  <a href={o.url} {...ext} aria-label={`${o.name}: current website${NEW_TAB}`}>
                    {o.name} <span aria-hidden="true">↗</span>
                  </a>
                ) : (
                  <span className="dz-hist">{o.name}</span>
                )}
                <small>{o.url ? 'Current website' : o.status}</small>
              </li>
            ))}
          </ul>
          <p className="dz-cases">
            Case studies on NNdesign.co:{' '}
            {CHAPTER_III.caseStudies.map((c, i) => (
              <span key={c.id}>
                {i > 0 && ' · '}
                <a href={c.url} {...ext} aria-label={`${c.name}, ${c.title}: case study${NEW_TAB}`}>
                  {c.name}
                </a>
              </span>
            ))}
          </p>
        </div>
      </div>
      <p className="dz-disclosure" data-wipe="">
        {CHAPTER_III.disclosure}
      </p>
    </div>
  )
}

/** The gateway: NN DESIGN. as a monumental, dimensional link to his professional site. */
function Gateway(p: ExhibitProps) {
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
