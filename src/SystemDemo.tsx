/**
 * Chapter III's design system, to touch (the artist, 2026-12-11: "This
 * section need to be truly interactive. user can click on different aspects
 * of the UI including interactive states etc. also want to include
 * accessibility / wcag / AA / AAA … show that the site passes and add it to
 * this section as proof").
 *
 * An original system made for BECOMING, not a client's. Five views:
 *   Foundations    colour, spacing and type tokens; pick one to inspect it
 *   Components     real components; click or focus any part to inspect it
 *   States         one component held in each of its states, measured
 *   Responsive     a page that reflows in a frame from 320 to 1280 px
 *   Accessibility  an audit of this page, run live in the visitor's browser
 * The inspector measures what it shows (a11y.ts): size, contrast, name and
 * role, from the live element. Nothing is asserted that is not measured;
 * what a browser cannot measure is listed apart as reviewed.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type SyntheticEvent } from 'react'
import { audit, backgroundOf, fmt, grade, hex, isLargeText, nameOf, parse, PANEL, ratio, REVIEWED, textOf, toHex, type Check, type RGB } from './a11y'

type ExhibitProps = { className: string; 'data-movement': number; inert: boolean | undefined }
type Row = { k: string; v: string; ok?: boolean | null; level?: string }
type Spec = { title: string; note?: string; rows: Row[] }

const TOKENS = [
  { name: 'ink', v: '#0b0d12', role: 'Ground' },
  { name: 'paper', v: '#eef0f4', role: 'Text on ink' },
  { name: 'signal', v: '#6f93ff', role: 'Links and selection' },
  { name: 'pigment', v: '#ff5ca8', role: 'Emphasis' },
  { name: 'gold', v: '#f2a93b', role: 'Primary action' },
  { name: 'calm', v: '#58c4d0', role: 'Focus and success' },
  { name: 'alert', v: '#ff8f8f', role: 'Errors' },
]
const SPACE = [4, 8, 12, 16, 24, 32, 48, 64]
const TYPE = [
  { px: 12, use: 'Caption' },
  { px: 16, use: 'Body' },
  { px: 20, use: 'Lead' },
  { px: 28, use: 'Heading 3' },
  { px: 40, use: 'Heading 2' },
  { px: 64, use: 'Display' },
]
const TABS = ['Foundations', 'Components', 'States', 'Responsive', 'Accessibility']
const STATES: Record<string, string[]> = {
  Button: ['Default', 'Hover', 'Focus', 'Active', 'Loading', 'Disabled'],
  Field: ['Default', 'Focus', 'Filled', 'Error', 'Disabled'],
  Switch: ['Off', 'On', 'Focus', 'Disabled'],
  Link: ['Default', 'Hover', 'Focus', 'Visited'],
}
const PRESETS = [
  { label: 'Phone', w: 360 },
  { label: 'Tablet', w: 768 },
  { label: 'Desktop', w: 1280 },
]
const INK = hex('#0b0d12')
const PAPER = hex('#eef0f4')

const ROLE: Record<string, string> = { BUTTON: 'button', A: 'link', INPUT: 'textbox', LABEL: 'label' }
const roleOf = (el: Element) => el.getAttribute('role') ?? (el instanceof HTMLInputElement && el.type === 'checkbox' ? 'checkbox' : ROLE[el.tagName] ?? el.tagName.toLowerCase())
const mark = (ok: boolean | null | undefined) => (ok === true ? '✓' : ok === false ? '✗' : '')

/** Measure a live element: name and role, size against the target sizes, text contrast on its background. */
function measure(el: HTMLElement, sys: Element | null, title: string, extra: Row[] = [], note?: string): Spec {
  const r = el.getBoundingClientRect()
  const control = el.matches('button, a, input, [role="switch"], [role="tab"], label') ? el : (el.querySelector('button, a, input') as HTMLElement | null)
  const target = control?.matches('input[type="checkbox"]') ? (control.closest('label') as HTMLElement) : control
  const tr = target?.getBoundingClientRect() ?? r
  const textEl = (el.querySelector('[data-text]') as HTMLElement | null) ?? el
  const inactive = (control as HTMLButtonElement | null)?.disabled || el.matches('.st-disabled') || !!el.querySelector(':disabled')
  const bg = backgroundOf(textEl, sys)
  const fg = textOf(textEl, bg, sys)
  const cr = ratio(fg, bg)
  const large = isLargeText(textEl)
  const g = grade(cr, large)
  const rows: Row[] = [
    { k: 'Role', v: control ? roleOf(control) : roleOf(el) },
    { k: 'Name', v: control ? `“${nameOf(control) || '—'}”` : '—', ok: control ? !!nameOf(control) : null, level: 'A' },
    { k: 'Size', v: `${Math.round(tr.width)} × ${Math.round(tr.height)} px` },
  ]
  if (control) {
    const m = Math.min(tr.width, tr.height)
    rows.push({ k: 'Target 24 px', v: '2.5.8', ok: inactive ? null : m >= 23.5, level: 'AA' })
    rows.push({ k: 'Target 44 px', v: '2.5.5', ok: inactive ? null : m >= 43.5, level: 'AAA' })
  }
  if (inactive) rows.push({ k: 'Contrast', v: 'Inactive: exempt (1.4.3)', ok: null })
  else {
    rows.push({ k: 'Text', v: `${toHex(fg)} on ${toHex(bg)}` })
    rows.push({ k: `Contrast${large ? ' (large)' : ''}`, v: fmt(cr), ok: g.AA, level: 'AA' })
    rows.push({ k: 'Enhanced', v: large ? '4.5:1' : '7:1', ok: g.AAA, level: 'AAA' })
  }
  return { title, note, rows: [...rows, ...extra] }
}

function Inspector({ spec }: { spec: Spec | null }) {
  return (
    <aside className="dz-insp" aria-live="polite" aria-label="Inspector">
      <p className="dz-insp-k">Inspector</p>
      {spec ? (
        <>
          <h4 className="dz-insp-t">{spec.title}</h4>
          {spec.note && <p className="dz-insp-note">{spec.note}</p>}
          <dl>
            {spec.rows.map((r, i) => (
              <div key={i} className={r.ok === false ? 'is-miss' : r.ok ? 'is-ok' : ''}>
                <dt>
                  {r.k}
                  {r.level && <span className="dz-lv">{r.level}</span>}
                </dt>
                <dd>
                  {r.v} <b aria-hidden="true">{mark(r.ok)}</b>
                  {r.ok !== undefined && r.ok !== null && <span className="sr-only">{r.ok ? ', passes' : ', fails'}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="dz-insp-note">Choose anything to measure it.</p>
      )}
    </aside>
  )
}

export function SystemDemo(p: ExhibitProps) {
  const [tab, setTab] = useState(0)
  const [focus, setFocus] = useState(false)
  const [spec, setSpec] = useState<Spec | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [tried, setTried] = useState(false)
  const [on, setOn] = useState(true)
  const [agree, setAgree] = useState(false)
  const [pressed, setPressed] = useState(0)
  const [comp, setComp] = useState('Button')
  const [state, setState] = useState('Default')
  const [w, setW] = useState(768)
  const [checks, setChecks] = useState<Check[] | null>(null)
  const [ranAt, setRanAt] = useState('')
  const id = useId()
  const sysRef = useRef<HTMLDivElement>(null)
  const specimen = useRef<HTMLDivElement>(null)
  const frameBox = useRef<HTMLDivElement>(null)
  const [avail, setAvail] = useState(600)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const pick = (k: number) => {
    setTab(k)
    setSpec(null)
    setToken(null)
  }
  const onTabKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const k = (tab + d + TABS.length) % TABS.length
    pick(k)
    tabRefs.current[k]?.focus()
  }
  const invalid = tried && !/^\S+@\S+\.\S+$/.test(email)

  // Components: whatever is clicked or focused is measured.
  const inspectEvent = (e: SyntheticEvent) => {
    const el = (e.target as Element).closest('[data-spec]') as HTMLElement | null
    if (!el) return
    window.requestAnimationFrame(() => setSpec(measure(el, sysRef.current, el.dataset.spec!, [{ k: 'Tokens', v: el.dataset.tokens ?? '—' }])))
  }

  // States: the specimen is held in the state and measured once it has settled.
  useLayoutEffect(() => {
    if (tab !== 2 || !specimen.current) return
    const el = specimen.current.firstElementChild as HTMLElement | null
    if (!el) return
    const t = window.setTimeout(() => {
      const extra: Row[] = []
      if (state === 'Focus') {
        const ring = parse(getComputedStyle(el.matches('.dz-switch') ? (el.querySelector('span') as Element) : el.querySelector('input') ?? el).outlineColor)
        const width = parseFloat(getComputedStyle(el.matches('.dz-switch') ? (el.querySelector('span') as Element) : el.querySelector('input') ?? el).outlineWidth)
        if (ring) {
          const cr = ratio(ring.c, PANEL)
          extra.push({ k: 'Focus ring', v: `${toHex(ring.c)}, ${width}px` })
          extra.push({ k: 'Ring contrast', v: `${fmt(cr)} (1.4.11)`, ok: cr >= 3, level: 'AA' })
          extra.push({ k: 'Focus appearance', v: '2px or more at 3:1 (2.4.13)', ok: cr >= 3 && width >= 2, level: 'AAA' })
        }
      }
      if (state === 'Error') extra.push({ k: 'Error identified', v: 'In text, not colour alone (3.3.1)', ok: !!el.querySelector('[role="alert"]'), level: 'A' })
      if (state === 'Loading') extra.push({ k: 'Busy', v: 'aria-busy announced', ok: el.querySelector('[aria-busy="true"]') !== null, level: 'A' })
      setSpec(measure(el, sysRef.current, `${comp} · ${state}`, extra))
    }, 320)
    return () => window.clearTimeout(t)
  }, [tab, comp, state])

  // Responsive: the frame scales to the space it has.
  useEffect(() => {
    const el = frameBox.current
    if (!el) return
    const ro = new ResizeObserver(() => setAvail(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [tab])

  const run = useCallback(() => {
    const sys = sysRef.current
    const ring = parse(sys ? getComputedStyle(sys).getPropertyValue('--focus').trim() || '#8fe0ea' : '#8fe0ea')
    setChecks(audit(ring?.c ?? (hex('#8fe0ea') as RGB)))
    setRanAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }))
  }, [])
  useEffect(() => {
    if (tab !== 4) return
    const t = window.setTimeout(run, 120)
    return () => window.clearTimeout(t)
  }, [tab, run])

  const tokenSpec = (t: (typeof TOKENS)[number]): Spec => {
    const c = hex(t.v)
    const onInk = ratio(c, INK)
    const onPaper = ratio(c, PAPER)
    return {
      title: `color.${t.name}`,
      note: t.role,
      rows: [
        { k: 'Value', v: t.v.toUpperCase() },
        { k: 'On ink', v: fmt(onInk), ok: grade(onInk).AA, level: 'AA' },
        { k: 'On ink, enhanced', v: '7:1', ok: grade(onInk).AAA, level: 'AAA' },
        { k: 'On paper', v: fmt(onPaper), ok: grade(onPaper).AA, level: 'AA' },
        { k: 'As a border on ink', v: '3:1 (1.4.11)', ok: onInk >= 3, level: 'AA' },
      ],
    }
  }

  const scale = Math.min(1, avail / w)
  const cols = Math.max(1, Math.floor((w - 32 + 12) / (150 + 12)))
  const levels = checks
    ? (['A', 'AA', 'AAA'] as const).map((l) => {
        const of = checks.filter((c) => c.level === l)
        return { l, pass: of.filter((c) => c.pass).length, of: of.length }
      })
    : []
  const aaAll = levels.length > 0 && levels[0].pass === levels[0].of && levels[1].pass === levels[1].of

  return (
    <div {...p} data-own-keys="">
      <div className="dz-sys-head">
        <h3 data-split="">Order within complexity.</h3>
        <p className="dz-note" data-wipe="">
          An original design system made for BECOMING to show the craft: not a client’s or a government’s system.
        </p>
      </div>
      <div ref={sysRef} className={`dz-sys${focus ? ' show-focus' : ''}`} data-wipe="">
        <div className="dz-tabs" role="tablist" aria-label="The system" onKeyDown={onTabKey}>
          {TABS.map((t, k) => (
            <button key={t} ref={(el) => void (tabRefs.current[k] = el)} role="tab" id={`${id}-t${k}`} aria-selected={tab === k} aria-controls={`${id}-p${k}`} tabIndex={tab === k ? 0 : -1} onClick={() => pick(k)}>
              {t}
            </button>
          ))}
          <label className="dz-switch dz-focus-toggle">
            <input type="checkbox" role="switch" checked={focus} onChange={(e) => setFocus(e.target.checked)} />
            <span aria-hidden="true" />
            Show focus
          </label>
        </div>

        <div className="dz-body" data-own-scroll="">
          {/* Foundations */}
          <div role="tabpanel" id={`${id}-p0`} aria-labelledby={`${id}-t0`} hidden={tab !== 0} className="dz-panel dz-found dz-split">
            <div>
              <p className="dz-k">Colour</p>
              <ul className="dz-swatches" aria-label="Colour tokens">
                {TOKENS.map((t, i) => (
                  <li key={t.name} style={{ '--c': t.v, '--i': i } as CSSProperties}>
                    <button
                      className="dz-swatch-btn"
                      aria-pressed={token === t.name}
                      onClick={() => {
                        setToken(t.name)
                        setSpec(tokenSpec(t))
                      }}
                    >
                      <span className="dz-swatch" aria-hidden="true" />
                      <code>{t.name}</code>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="dz-k">Spacing</p>
              <ul className="dz-space" aria-label="Spacing scale">
                {SPACE.map((s, i) => (
                  <li key={s} style={{ '--s': `${s}px`, '--i': i } as CSSProperties}>
                    <button
                      aria-pressed={token === `s${s}`}
                      aria-label={`space ${s}`}
                      onClick={() => {
                        setToken(`s${s}`)
                        setSpec({ title: `space.${s}`, note: s <= 8 ? 'Inside components' : s <= 24 ? 'Between related things' : 'Between sections', rows: [{ k: 'Value', v: `${s}px` }, { k: 'In rem', v: `${s / 16}rem` }, { k: 'Grid', v: s % 4 === 0 ? 'On the 4px grid' : 'Off grid', ok: s % 4 === 0 }] })
                      }}
                    >
                      <span aria-hidden="true" />
                      <code>{s}</code>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="dz-k">Type</p>
              <ul className="dz-scale" aria-label="Type scale">
                {TYPE.map((t, i) => (
                  <li key={t.px} style={{ '--fs': `${t.px}px`, '--i': i } as CSSProperties}>
                    <button
                      aria-pressed={token === `t${t.px}`}
                      aria-label={`${t.use}, ${t.px} pixels`}
                      onClick={() => {
                        setToken(`t${t.px}`)
                        setSpec({
                          title: `type.${t.use.toLowerCase().replace(/\s/g, '-')}`,
                          note: `${t.px}px Bodoni Moda / Space Grotesk`,
                          rows: [
                            { k: 'Size', v: `${t.px}px · ${t.px / 16}rem` },
                            { k: 'Line height', v: t.px >= 28 ? '1.1' : '1.5' },
                            { k: 'Counts as large text', v: t.px >= 24 ? 'Yes: 3:1 suffices' : 'No: 4.5:1 needed', ok: null },
                            { k: 'Paper on ink', v: fmt(ratio(PAPER, INK)), ok: grade(ratio(PAPER, INK), t.px >= 24).AAA, level: 'AAA' },
                          ],
                        })
                      }}
                    >
                      Aa<code>{t.px}</code>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <Inspector spec={tab === 0 ? spec : null} />
          </div>

          {/* Components */}
          <div role="tabpanel" id={`${id}-p1`} aria-labelledby={`${id}-t1`} hidden={tab !== 1} className="dz-panel dz-comp dz-split">
            <div onClickCapture={inspectEvent} onFocusCapture={inspectEvent}>
              <div className="dz-row">
                <span data-spec="Primary button" data-tokens="gold · ink · space.12/20">
                  <button className="dz-btn is-primary" onClick={() => setPressed((n) => n + 1)}>
                    Primary
                  </button>
                </span>
                <span data-spec="Secondary button" data-tokens="paper · line · space.12/20">
                  <button className="dz-btn">Secondary</button>
                </span>
                <span data-spec="Disabled button" data-tokens="paper at 38%">
                  <button className="dz-btn" disabled>
                    Disabled
                  </button>
                </span>
                {pressed > 0 && (
                  <span className="dz-feedback" role="status">
                    Pressed {pressed} {pressed === 1 ? 'time' : 'times'}
                  </span>
                )}
              </div>
              <form
                className="dz-field"
                noValidate
                data-spec="Text field"
                data-tokens="paper · line · alert · space.12/14"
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
              <div className="dz-row">
                <span data-spec="Switch" data-tokens="calm · paper">
                  <label className="dz-switch">
                    <input type="checkbox" role="switch" checked={on} onChange={(e) => setOn(e.target.checked)} />
                    <span aria-hidden="true" />
                    Motion {on ? 'on' : 'off'}
                  </label>
                </span>
                <span data-spec="Checkbox" data-tokens="calm · paper">
                  <label className="dz-check">
                    <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                    <span aria-hidden="true" />
                    Remember me
                  </label>
                </span>
                <span data-spec="Link" data-tokens="signal · underline">
                  <a className="dz-a" href="#design-system" onClick={(e) => e.preventDefault()}>
                    A link
                  </a>
                </span>
                <span data-spec="Tag" data-tokens="pigment at 18% · paper" className="dz-tag" tabIndex={0}>
                  <span data-text="">Tag</span>
                </span>
              </div>
            </div>
            <Inspector spec={tab === 1 ? spec : null} />
          </div>

          {/* States */}
          <div role="tabpanel" id={`${id}-p2`} aria-labelledby={`${id}-t2`} hidden={tab !== 2} className="dz-panel dz-states dz-split">
            <div>
              <div className="dz-seg" role="group" aria-label="Component">
                {Object.keys(STATES).map((c) => (
                  <button
                    key={c}
                    aria-pressed={comp === c}
                    onClick={() => {
                      setComp(c)
                      setState(STATES[c][0])
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="dz-chips" role="group" aria-label="State">
                {STATES[comp].map((s) => (
                  <button key={s} aria-pressed={state === s} onClick={() => setState(s)}>
                    {s}
                  </button>
                ))}
              </div>
              <div className="dz-stage" ref={specimen} key={comp}>
                {comp === 'Button' && (
                  <span className={`dz-spec st-${state.toLowerCase()}`}>
                    <button className={`dz-btn is-primary st-${state.toLowerCase()}`} disabled={state === 'Disabled'} aria-busy={state === 'Loading' ? true : undefined} tabIndex={-1}>
                      {state === 'Loading' && <i className="dz-spin" aria-hidden="true" />}
                      {state === 'Loading' ? 'Saving' : 'Save changes'}
                    </button>
                  </span>
                )}
                {comp === 'Field' && (
                  <span className={`dz-spec dz-field st-${state.toLowerCase()}`}>
                    <label htmlFor={`${id}-sf`}>Email</label>
                    <input id={`${id}-sf`} readOnly tabIndex={-1} value={state === 'Filled' || state === 'Error' ? (state === 'Error' ? 'name@example' : 'name@example.com') : ''} disabled={state === 'Disabled'} aria-invalid={state === 'Error'} />
                    {state === 'Error' && (
                      <span className="dz-error" role="alert">
                        Enter an email address like name@example.com.
                      </span>
                    )}
                  </span>
                )}
                {comp === 'Switch' && (
                  <span className={`dz-spec st-${state.toLowerCase()}`}>
                    <label className={`dz-switch st-${state.toLowerCase()}`}>
                      <input type="checkbox" role="switch" readOnly tabIndex={-1} checked={state === 'On'} disabled={state === 'Disabled'} />
                      <span aria-hidden="true" />
                      Notifications
                    </label>
                  </span>
                )}
                {comp === 'Link' && (
                  <span className={`dz-spec st-${state.toLowerCase()}`}>
                    <a className={`dz-a st-${state.toLowerCase()}`} href="#design-system" tabIndex={-1} onClick={(e) => e.preventDefault()}>
                      Read the case study
                    </a>
                  </span>
                )}
              </div>
              <p className="dz-fine">Held in each state for inspection; the components above respond to the real pointer and keyboard too.</p>
            </div>
            <Inspector spec={tab === 2 ? spec : null} />
          </div>

          {/* Responsive */}
          <div role="tabpanel" id={`${id}-p3`} aria-labelledby={`${id}-t3`} hidden={tab !== 3} className="dz-panel dz-resp">
            <div className="dz-resp-bar">
              <div className="dz-seg" role="group" aria-label="Device">
                {PRESETS.map((d) => (
                  <button key={d.label} aria-pressed={w === d.w} onClick={() => setW(d.w)}>
                    {d.label}
                  </button>
                ))}
              </div>
              <label className="dz-range">
                <span>
                  Width: <b>{w}px</b> · {cols} {cols === 1 ? 'column' : 'columns'} · {w < 600 ? 'menu' : 'navigation'}
                </span>
                <input type="range" min={320} max={1280} step={8} value={w} onChange={(e) => setW(+e.target.value)} />
              </label>
            </div>
            <div className="dz-frame-box" ref={frameBox} style={{ height: `${Math.round(300 * Math.max(scale, 0.55))}px` }}>
              <div className="dz-frame" style={{ width: `${w}px`, transform: `scale(${scale})` } as CSSProperties} aria-hidden="true">
                <div className="dz-mini-nav">
                  <i className="dz-mini-logo" />
                  {w < 600 ? (
                    <i className="dz-mini-burger" />
                  ) : (
                    <span>
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                </div>
                <div className="dz-mini-hero">
                  <i style={{ width: w < 600 ? '86%' : '54%' }} />
                  <i style={{ width: w < 600 ? '64%' : '38%' }} />
                </div>
                <div className="dz-mini-cards">
                  {Array.from({ length: 6 }, (_, i) => (
                    <span key={i} style={{ '--i': i } as CSSProperties} />
                  ))}
                </div>
              </div>
            </div>
            <p className="dz-fine">
              The same page from 320 to 1280 px: columns reflow, the navigation folds into a menu, nothing scrolls sideways (WCAG 1.4.10 Reflow, AA).
            </p>
          </div>

          {/* Accessibility */}
          <div role="tabpanel" id={`${id}-p4`} aria-labelledby={`${id}-t4`} hidden={tab !== 4} className="dz-panel dz-a11y">
            <div className="dz-a11y-head">
              <div className={`dz-badge${aaAll ? ' is-pass' : ''}`} aria-hidden="true">
                <b>{aaAll ? 'AA' : '—'}</b>
                <span>WCAG 2.2</span>
              </div>
              <div>
                <p className="dz-a11y-sum" role="status">
                  {!checks
                    ? 'Auditing this page…'
                    : aaAll
                      ? `This page passes every Level A and AA check measured here, and ${levels[2].pass} of ${levels[2].of} at AAA.`
                      : `${checks.filter((c) => !c.pass && c.level !== 'AAA').length} Level A or AA checks need attention.`}
                </p>
                <p className="dz-levels">
                  {levels.map((x) => (
                    <span key={x.l} className={x.pass === x.of ? 'is-ok' : ''}>
                      {x.l} <b>{x.pass}</b>/{x.of}
                    </span>
                  ))}
                </p>
              </div>
              <button className="dz-btn" onClick={run}>
                Run again
              </button>
            </div>
            {checks && (
              <ul className="dz-checks">
                {checks.map((c) => (
                  <li key={c.id} className={c.pass ? 'is-ok' : 'is-miss'}>
                    <span className="dz-ck" aria-hidden="true">
                      {c.pass ? '✓' : '✗'}
                    </span>
                    <span className="dz-lv">{c.level}</span>
                    <span className="dz-ck-t">
                      <b>
                        {c.sc} {c.title}
                      </b>
                      <span className="sr-only">{c.pass ? ': passes. ' : ': fails. '}</span>
                      <span className="dz-ck-d">{c.detail}</span>
                      {!c.pass && !!c.misses?.length && <span className="dz-ck-m">{c.misses.join(' · ')}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="dz-k">Built in and reviewed (not measurable in a browser)</p>
            <ul className="dz-reviewed">
              {REVIEWED.map((r) => (
                <li key={r.sc + r.text}>
                  <span className="dz-lv">{r.level}</span> {r.sc} {r.text}
                </li>
              ))}
            </ul>
            <p className="dz-fine">
              Measured now, in your browser, on this page at {typeof window !== 'undefined' ? innerWidth : ''} px{ranAt ? `, at ${ranAt}` : ''}. These are the checks a browser can make; full conformance also needs review by people using assistive technology.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
