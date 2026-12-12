/**
 * The navigation (the artist, 2026-12-11: "a sacred geometry interface using
 * only typography … a very very intense hud UI"; "as user hover over each
 * section, have a note play and the marker has pulse on it as well").
 *
 * Opens when the opening ends (or is skipped), and from the Menu. Every
 * chapter is a marker on the outer ring of a figure drawn in hairlines only:
 * Metatron's cube from the Fruit of Life, a hexagram, a dial of degrees, a
 * ring of words. Hovering (or focusing) a chapter plays its note, in the
 * playing song's key, and its marker pulses; clicking locks it, and the
 * readout shows its name and its song; Enter (or a second click) goes in.
 * Scroll, swipe or the arrow keys turn the lock round the ring. haunted
 * plays underneath (manifest NAV_MUSIC).
 *
 * DOM and SVG only (no three.js). The site's own top bar stays above it.
 * Reduced motion: nothing turns or pulses; the lock moves at once.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CHAPTERS } from './content/story'
import { NAV_MUSIC, sceneMusic } from './content/manifest'
import MUSIC_MAP from './content/music-map.json'
import { sealWeave } from './solomon'
import { audio } from './audio/engine'
import { director, go, on } from './director/director'
import { inputHold } from './director/input'
import sigUrl from './assets/brand/nnart-logo.webp'
import emblemUrl from './assets/brand/nndesign-emblem.webp'
import { STUDIO_URL } from './content/story'
import { NNDESIGN_URL } from './content/design'

const N = CHAPTERS.length
const pad = (n: number) => String(n).padStart(2, '0')
const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
/** The ring of words: the artist's own words for himself (Artist. Musician. Designer.; ART. MUSIC. DESIGN.). */
/** The construction's stages, named as they draw (as in the opening): numeral, name, moment (s). */
const CONSTRUCTION: [string, string, number][] = [
  ['I', 'PUNCTUM', 0.3],
  ['II', 'VESICA PISCIS', 0.9],
  ['III', 'SEED OF LIFE', 1.0],
  ['IV', 'FLOWER OF LIFE', 1.5],
  ['V', 'METATRON', 2.2],
  ['VI', 'SEAL OF SOLOMON', 3.0],
  ['VII', 'DIAL · 360°', 3.4],
  ['VIII', 'SPIRAL · φ', 4.0],
]
const RING_WORDS = 'ARTIST · MUSICIAN · DESIGNER · BECOMING · ART · MUSIC · DESIGN · FAITH · BECOMING · ARTIST · MUSICIAN · DESIGNER · '

/** Chapters the visitor has been to this visit (the readout's VISITED). */
const visited = new Set<number>()
on('arrive', (i) => visited.add(i))

type Song = { title: string; artist: string; key?: string; bpm?: number; length?: string }
function songOf(i: number): Song | null {
  const m = sceneMusic(i)
  if (!m) return null
  const file = m.src?.split('/').pop() ?? ''
  const map = (MUSIC_MAP as Record<string, { root: number; mode: string; bpm: number; seconds: number }>)[file]
  if (!map) return { title: m.title, artist: m.artist }
  const s = Math.round(map.seconds)
  return {
    title: m.title,
    artist: m.artist,
    key: `${KEYS[map.root]} ${map.mode}`,
    bpm: Math.round(map.bpm),
    length: `${Math.floor(s / 60)}:${pad(s % 60)}`,
  }
}

/** The angle of chapter k on the ring, in degrees clockwise from the top. */
const angleOf = (k: number) => (360 / N) * k

type Layout = { w: number; h: number; phone: boolean; cx: number; cy: number; K: number; telemetry: boolean }
function layoutOf(w: number, h: number): Layout {
  const phone = w < 760 || w / h < 0.82
  if (phone) {
    const K = Math.min(w / 760, (h * 0.6 - 96) / 660)
    return { w, h, phone, K, cx: w / 2, cy: Math.max(100 + 330 * K, h * 0.35), telemetry: false }
  }
  const telemetry = w >= 1280 && h >= 760
  const panel = Math.min(420, w * 0.3)
  const left = telemetry ? 250 : 36
  const right = w - panel - 56
  const K = Math.max(0.42, Math.min((right - left) / 860, (h - 230) / 700, Math.min(w / 1440, h / 900) * 0.95))
  return { w, h, phone, K, cx: (left + right) / 2, cy: h * 0.52, telemetry }
}

export function Navigator({ open, motion, soundOn, onClose }: { open: boolean; motion: boolean; soundOn: boolean; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const spectrum = useRef<HTMLCanvasElement>(null)
  const exhale = useRef<SVGCircleElement>(null)
  const [size, setSize] = useState(() => ({ w: innerWidth, h: innerHeight }))
  const [sel, setSel] = useState(() => (director.to > 0 ? director.to : 1))
  const [pulse, setPulse] = useState<{ k: number; n: number } | null>(null)
  const [leaving, setLeaving] = useState(false)
  const turned = useRef(angleOf(sel))
  const lastNote = useRef({ k: -1, t: 0 })

  // Open: the lock on the chapter in view (or the Awakening), haunted, the film's gestures held.
  useLayoutEffect(() => {
    if (!open) return
    const start = director.to > 0 ? director.to : 1
    setSel(start)
    turned.current = angleOf(start)
    setLeaving(false)
    inputHold.on = true
    if (director.to === 0) visited.add(0) // the opening has just played
    const t = window.setTimeout(() => root.current?.querySelector<HTMLButtonElement>(`[data-k="${start}"]`)?.focus({ preventScroll: true }), 60)
    // Leaving by another way (the Menu, a deep link): close.
    const off = on('change', () => onClose())
    return () => {
      window.clearTimeout(t)
      off()
      inputHold.on = false
    }
  }, [open, onClose])

  // haunted, as soon as there is sound.
  useEffect(() => {
    if (open && soundOn) audio.playSong(NAV_MUSIC)
  }, [open, soundOn])

  useEffect(() => {
    const onResize = () => setSize({ w: innerWidth, h: innerHeight })
    addEventListener('resize', onResize)
    return () => removeEventListener('resize', onResize)
  }, [])

  const L = useMemo(() => layoutOf(size.w, size.h), [size])

  /** A chapter sounds and its marker pulses (hover, focus, lock). */
  const sound = useCallback((k: number, velocity = 0.5) => {
    const now = performance.now()
    if (lastNote.current.k === k && now - lastNote.current.t < 160) return
    lastNote.current = { k, t: now }
    audio.navNote(k, velocity)
    setPulse((p) => ({ k, n: (p?.n ?? 0) + 1 }))
  }, [])

  const lock = useCallback(
    (k: number, velocity = 0.65) => {
      const j = ((k % N) + N) % N
      // Turn the shortest way round.
      const target = angleOf(j)
      let d = target - (turned.current % 360)
      d = ((d + 540) % 360) - 180
      turned.current += d
      setSel(j)
      sound(j, velocity)
    },
    [sound],
  )

  const enter = useCallback(
    (k: number) => {
      if (leaving) return
      const go_ = () => {
        onClose()
        if (k === director.to && k === 0) {
          // The opening again: from its first frame.
          go(1, { instant: true })
          go(0, { instant: true })
        } else go(k, { origin: { x: 0.5, y: 0.5 } })
      }
      audio.navNote(k, 0.8)
      if (!motion) return go_()
      setLeaving(true)
      window.setTimeout(go_, 620)
    },
    [leaving, motion, onClose],
  )

  // Keys: arrows turn the lock, Enter goes in, 1–9 jump, Escape begins the story.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return
      const onNode = e.target instanceof HTMLElement && e.target.closest('[data-k]')
      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          lock(sel + 1)
          break
        case 'ArrowLeft':
        case 'ArrowUp':
          lock(sel - 1)
          break
        case 'Enter':
          if (onNode || (e.target instanceof HTMLElement && e.target.closest('button, a'))) return
          enter(sel)
          break
        case 'Escape':
          enter(1)
          break
        default:
          if (/^[1-9]$/.test(e.key) && +e.key <= N) lock(+e.key - 1)
          else return
      }
      e.preventDefault()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open, sel, lock, enter])

  // Focus follows the lock, so keyboard and screen readers stay on it.
  useEffect(() => {
    if (!open) return
    const el = root.current?.querySelector<HTMLButtonElement>(`[data-k="${sel}"]`)
    if (el && root.current?.contains(document.activeElement) && document.activeElement !== el) el.focus({ preventScroll: true })
  }, [sel, open])

  // Scroll and swipe turn the lock round the ring.
  useEffect(() => {
    const el = root.current
    if (!open || !el) return
    let acc = 0
    let quiet = 0
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const now = performance.now()
      if (now < quiet) return
      acc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX
      if (Math.abs(acc) >= 50) {
        lock(sel + (acc > 0 ? 1 : -1))
        acc = 0
        quiet = now + 240
      }
    }
    let sx = 0
    let sy = 0
    const onStart = (e: TouchEvent) => {
      sx = e.touches[0].clientX
      sy = e.touches[0].clientY
    }
    const onEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0]
      const dx = t.clientX - sx
      const dy = t.clientY - sy
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return
      lock(sel + ((Math.abs(dx) > Math.abs(dy) ? -dx : dy) > 0 ? 1 : -1))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchend', onEnd, { passive: true })
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchend', onEnd)
    }
  }, [open, sel, lock])

  // The music, live: the spectrum, and the figure's glow breathing with it.
  // The whole page breathes (the artist, 2026-12-11: "make the entire page
  // 'Breath'"): one breath every 16 beats of the playing song (about seven
  // seconds), on its beat grid, else every seven seconds; in over two fifths,
  // out over the rest. --br (0..1) swells the layers at their own depths and
  // the light at the centre; out, a ring of light leaves the core.
  useEffect(() => {
    if (!open) return
    let raf = 0
    const t0 = performance.now()
    const ease = (x: number) => x * x * (3 - 2 * x)
    const draw = () => {
      raf = requestAnimationFrame(draw)
      const lv = audio.levels
      root.current?.style.setProperty('--lvl', (motion ? Math.min(1, lv.rms * 3) : 0).toFixed(3))
      if (motion) {
        const b = audio.beats()
        const phase = b !== null ? (((b / 16) % 1) + 1) % 1 : ((performance.now() - t0) / 7000) % 1
        const br = phase < 0.4 ? ease(phase / 0.4) : 1 - ease((phase - 0.4) / 0.6)
        root.current?.style.setProperty('--br', Math.min(1, br + Math.min(0.12, lv.rms * 0.3)).toFixed(4))
        const ring = exhale.current
        if (ring) {
          const out = phase < 0.4 ? 0 : (phase - 0.4) / 0.6
          ring.setAttribute('r', String(L.K * (60 + out * 420)))
          ring.style.opacity = String(phase < 0.4 ? 0 : Math.sin(out * Math.PI) * 0.55 * (1 - out * 0.5))
        }
      }
      const c = spectrum.current
      if (!c) return
      const g = c.getContext('2d')
      if (!g) return
      const w = (c.width = c.clientWidth * devicePixelRatio)
      const h = (c.height = c.clientHeight * devicePixelRatio)
      const bins = audio.spectrum()
      const n = 48
      g.clearRect(0, 0, w, h)
      for (let i = 0; i < n; i++) {
        const v = bins.length ? bins[Math.floor(Math.pow(i / n, 1.6) * bins.length * 0.7)] / 255 : 0
        const bh = Math.max(1, v * h)
        g.fillStyle = i % 8 === 0 ? 'rgba(205,185,138,.95)' : 'rgba(241,236,224,.45)'
        g.fillRect((i * w) / n, h - bh, (w / n) * 0.55, bh)
      }
      if (!motion) cancelAnimationFrame(raf)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [open, motion, L.K])

  if (!open) return null

  const { cx, cy, K, phone } = L
  const R1 = 200 * K
  const R2 = 226 * K
  const R3 = 262 * K
  const R4 = 300 * K
  const r0 = 40 * K * (phone ? 1 : 1.05)
  const song = songOf(sel)
  const ch = CHAPTERS[sel]
  const seen = Array.from(visited).filter((i) => i < N).length

  // Fruit of Life → Metatron's cube: thirteen centres, every pair joined.
  const centres: [number, number][] = [[0, 0]]
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2
    centres.push([Math.cos(a) * 2 * r0, Math.sin(a) * 2 * r0])
    centres.push([Math.cos(a) * 4 * r0, Math.sin(a) * 4 * r0])
  }
  const lines: string[] = []
  for (let i = 0; i < centres.length; i++)
    for (let j = i + 1; j < centres.length; j++) lines.push(`M${centres[i][0]} ${centres[i][1]}L${centres[j][0]} ${centres[j][1]}`)
  const tri = (flip: number) =>
    [0, 1, 2]
      .map((i) => {
        const a = ((Math.PI * 2) / 3) * i - (Math.PI / 2) * flip
        return `${Math.cos(a) * 4 * r0} ${Math.sin(a) * 4 * r0}`
      })
      .join('L')

  const ticks: string[] = []
  const major: string[] = []
  for (let d = 0; d < 360; d += 2) {
    const a = (d * Math.PI) / 180
    const len = d % 30 === 0 ? 14 : d % 10 === 0 ? 8 : 4
    const p = `M${Math.sin(a) * R3} ${-Math.cos(a) * R3}L${Math.sin(a) * (R3 - len * K)} ${-Math.cos(a) * (R3 - len * K)}`
    ;(d % 30 === 0 ? major : ticks).push(p)
  }

  // The construction (the artist, 2026-12-12: "add this to our home page navigation … as detailed as the
  // animation"): the opening's sequence, drawn over the figure as it opens, then kept, breathing with it.
  const u = r0
  const at = (r: number, deg: number) => `${(r * Math.cos((deg * Math.PI) / 180)).toFixed(2)} ${(r * Math.sin((deg * Math.PI) / 180)).toFixed(2)}`
  const seedOf = [0, 1, 2, 3, 4, 5].map((k) => at(u, k * 60 - 90))
  const flowerOf = [...[0, 1, 2, 3, 4, 5].map((k) => at(u * Math.sqrt(3), k * 60 - 60)), ...[0, 1, 2, 3, 4, 5].map((k) => at(2 * u, k * 60 - 90))]
  const hexagon = `M${[0, 1, 2, 3, 4, 5].map((k) => at(4 * u, k * 60 - 90)).join('L')}Z`
  const twelve = `M${Array.from({ length: 12 }, (_, i) => at(R1 - 10 * K, ((i * 5) % 12) * 30 - 90)).join('L')}Z`
  const deg1: string[] = []
  for (let d = 0; d < 360; d++) {
    const r2 = R3 + (d % 10 === 0 ? 20 : 15) * K
    deg1.push(`M${at(R3 + 12 * K, d)}L${at(r2, d)}`)
  }
  const spiral = (() => {
    const b = Math.log(1.618034) / (Math.PI / 2)
    const end = Math.log(R4 * 0.98) / b
    const pts: string[] = []
    for (let th = 0; th <= end; th += 0.08) pts.push(at(Math.exp(b * th), (th * 180) / Math.PI - 90))
    return `M${pts.join('L')}`
  })()
  const seal = sealWeave(4 * u, 6 * K + 2)
  const dt = (d: number, t?: number) => ({ ['--d' as string]: d, ...(t ? { ['--t' as string]: t } : {}) })

  return (
    <div
      ref={root}
      className={`nav-hud${phone ? ' is-phone' : ''}${motion ? ' is-motion' : ''}${leaving ? ' is-leaving' : ''}`}
      role="region"
      aria-label="Choose a chapter"
      data-own-keys=""
      style={{ ['--cx' as string]: `${cx}px`, ['--cy' as string]: `${cy}px`, ['--K' as string]: K }}
    >
      <div className="nav-ghost" aria-hidden="true" key={`g${sel}`}>
        {ch.nav.toUpperCase()}
      </div>
      <div className="nav-ruler" aria-hidden="true" />
      <div className="nav-breath" aria-hidden="true" />

      <svg className="nav-figure" width={L.w} height={L.h} aria-hidden="true">
        <defs>
          <filter id="nav-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <path id="nav-words" d={`M${-R2 + 12 * K} 0a${R2 - 12 * K} ${R2 - 12 * K} 0 1 1 ${2 * (R2 - 12 * K)} 0a${R2 - 12 * K} ${R2 - 12 * K} 0 1 1 ${-2 * (R2 - 12 * K)} 0`} />
        </defs>
        <g transform={`translate(${cx} ${cy})`}>
          {motion && <circle ref={exhale} r={0} className="nav-exhale" filter="url(#nav-glow)" />}
          <g className="nav-in nav-geo">
            {centres.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={r0} className={i < 7 ? 'is-seed' : ''} />
            ))}
            <path d={lines.join('')} className="nav-lines" />
            <path d={`M${tri(1)}Z M${tri(-1)}Z`} className="nav-star" filter="url(#nav-glow)" />
            <circle r={2 * r0} className="nav-inner" />
          </g>
          <g className="nav-build">
            <defs>
              <mask id="nav-build-sweep" maskUnits="userSpaceOnUse" x={-R4} y={-R4} width={2 * R4} height={2 * R4}>
                <circle className="sd" r={R3 + 16 * K} stroke="#fff" strokeWidth={14 * K} pathLength="1" transform="rotate(-90)" style={dt(3.4, 1)} />
              </mask>
            </defs>
            <g className="nb-deg" mask="url(#nav-build-sweep)">
              <path d={deg1.join('')} />
            </g>
            <path className="sd nb-twelve" d={twelve} pathLength="1" style={dt(3.3, 1.2)} />
            <path className="sd nb-spiral" d={spiral} pathLength="1" style={dt(4, 1.4)} />
            <path className="sd nb-trace" d={lines.join('')} pathLength="1" style={dt(2.2, 1.1)} />
            <path className="sd nb-trace is-star" d={`M${tri(1)}Z M${tri(-1)}Z`} pathLength="1" style={dt(3, 0.8)} />
            <path className="sd nb-hex" d={hexagon} pathLength="1" style={dt(3.1, 0.9)} />
            <circle className="sd nb-seal" r={4 * u + 6 * K} pathLength="1" style={dt(3.0, 0.9)} />
            <circle className="sd nb-seal" r={4 * u + 10 * K} pathLength="1" style={dt(3.08, 0.9)} />
            <g className="nb-weave" style={dt(3.6)}>
              {[seal.a, seal.b, seal.over].map((d, i) => (
                <g key={i}>
                  <path className="sb-wide" d={d} />
                  <path className="sb-core" d={d} />
                </g>
              ))}
            </g>
            {flowerOf.map((c, i) => {
              const [x, y] = c.split(' ')
              return <circle key={i} className="sd nb-flower" cx={x} cy={y} r={u} pathLength="1" style={dt(1.4 + i * 0.05, 0.75)} />
            })}
            <circle className="sd nb-flower" r={3 * u} pathLength="1" style={dt(1.7, 1)} />
            <circle className="sd nb-flower" r={3 * u + 3 * K} pathLength="1" style={dt(1.8, 1)} />
            {seedOf.map((c, i) => {
              const [x, y] = c.split(' ')
              return <circle key={i} className="sd nb-seed" cx={x} cy={y} r={u} pathLength="1" style={dt(0.85 + i * 0.1, 0.7)} />
            })}
            <circle className="sd nb-trace is-first" r={u} pathLength="1" transform="rotate(-90)" style={{ ...dt(0.3, 0.7), ['--e' as string]: 'linear' }} />
            <path className="sd nb-vesica" d={`M0 0L0 ${-u}M${-u * 0.866} ${-u / 2}L${u * 0.866} ${-u / 2}`} pathLength="1" style={dt(0.9, 0.5)} />
            <g className="nb-compass">
              <line x1="0" y1="0" x2="0" y2={-u} />
              <circle cy={-u} r={2.2 * K + 1} />
            </g>
          </g>
          <g className="nav-in nav-rings">
            <circle r={R1} className="r1" />
            <circle r={R2} className="r2" />
            <circle r={R3} className="r3" />
            <circle r={R4} className="r4" />
            <circle r={R4 + 8 * K} className="r5" />
          </g>
          <g className="nav-in nav-dial">
            <path d={ticks.join('')} className="nav-ticks" />
            <path d={major.join('')} className="nav-ticks is-major" />
            {!phone &&
              Array.from({ length: 12 }, (_, i) => {
                const a = (i * 30 * Math.PI) / 180
                return (
                  <text key={i} x={Math.sin(a) * (R3 - 26 * K)} y={-Math.cos(a) * (R3 - 26 * K) + 3} className="nav-deg">
                    {String(i * 30).padStart(3, '0')}
                  </text>
                )
              })}
          </g>
          <g className="nav-in nav-wordring">
            <text className="nav-ringtext" style={{ fontSize: `${(phone ? 8 : 9.5) * K * (phone ? 1.6 : 1)}px` }}>
              <textPath href="#nav-words">{RING_WORDS}</textPath>
            </text>
          </g>
          {/* The lock: a beam, a sweep and an arc, turned to the chapter. */}
          <g className="nav-lock" style={{ transform: `rotate(${turned.current}deg)` }}>
            <path d={`M0 0L${Math.sin(-0.5) * R4} ${-Math.cos(-0.5) * R4}A${R4} ${R4} 0 0 1 0 ${-R4}Z`} className="nav-sweep" />
            <path
              d={`M${Math.sin(-0.18) * (R4 + 14 * K)} ${-Math.cos(-0.18) * (R4 + 14 * K)}A${R4 + 14 * K} ${R4 + 14 * K} 0 0 1 ${Math.sin(0.18) * (R4 + 14 * K)} ${-Math.cos(0.18) * (R4 + 14 * K)}`}
              className="nav-arc"
              filter="url(#nav-glow)"
            />
            <line x1="0" y1="0" x2="0" y2={-(R4 + 40 * K)} className="nav-beam" filter="url(#nav-glow)" />
          </g>
          <text y={-r0 * 0.15} className="nav-core" style={{ fontSize: `${(phone ? 40 : 58) * K}px` }} filter="url(#nav-glow)" key={`c${sel}`}>
            {pad(sel + 1)}
          </text>
          <text y={r0 * 0.75} className="nav-core-sub" style={{ fontSize: `${(phone ? 6.5 : 8) * K * (phone ? 1.4 : 1)}px` }}>
            SELECTED
          </text>
        </g>
        {!phone && (
          <>
            <text x={cx + R4 * 0.62 + 70 * K} y={cy - R4 * 0.92} className="nav-micro is-gold">
              {`Δ ${String(angleOf(sel).toFixed(1)).padStart(5, '0')}°`}
            </text>
            <text x={cx - R4 - 60 * K} y={cy + R4 * 0.86} className="nav-micro is-end">
              {`R ${Math.round(R4)} / φ 1.618`}
            </text>
          </>
        )}
      </svg>
      <ol className="nav-construct" aria-hidden="true" style={{ top: `${cy + R4 + (phone ? 52 : 62) * K}px` }}>
        {CONSTRUCTION.map(([n, name, d]) => (
          <li key={n} style={{ ['--d' as string]: d }}>
            <b>{n}</b> {name}
          </li>
        ))}
      </ol>

      {/* The chapters: real buttons on the ring. */}
      <ol className="nav-nodes">
        {CHAPTERS.map((c, k) => {
          const a = (angleOf(k) * Math.PI) / 180
          const x = cx + Math.sin(a) * R4
          const y = cy - Math.cos(a) * R4
          const side = Math.sin(a) > 0.05 ? 'is-right' : Math.sin(a) < -0.05 ? 'is-left' : 'is-mid'
          const vert = Math.cos(a) > 0.5 ? 'is-top' : Math.cos(a) < -0.5 ? 'is-bottom' : ''
          return (
            <li key={c.id} style={{ left: x, top: y, ['--i' as string]: k }}>
              <button
                data-k={k}
                className={`nav-node ${side} ${vert}${k === sel ? ' is-sel' : ''}${visited.has(k) ? ' is-seen' : ''}`}
                aria-current={k === sel ? 'true' : undefined}
                aria-label={`${pad(k + 1)} ${c.nav}${visited.has(k) ? ', visited' : ''}${k === sel ? '. Selected: press again to enter' : ''}`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && sound(k)}
                onFocus={() => sound(k, 0.4)}
                onClick={() => (k === sel ? enter(k) : lock(k))}
              >
                <span className="nav-mark" aria-hidden="true">
                  {pulse?.k === k && motion && <i key={pulse.n} className="nav-pulse" />}
                </span>
                <span className="nav-label" aria-hidden="true">
                  <span className="nav-num">{pad(k + 1)}</span>
                  <span className="nav-name">{c.nav}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      {L.telemetry && (
        <div className="nav-telemetry" aria-hidden="true">
          <p className="nav-sys">BECOMING // NAVIGATION SYSTEM</p>
          <dl className="nav-read">
            <div>
              <dt>MODE</dt>
              <dd>EXPLORE</dd>
            </div>
            <div>
              <dt>CHAPTERS</dt>
              <dd>{pad(N)}</dd>
            </div>
            <div>
              <dt>VISITED</dt>
              <dd>
                {pad(seen)} / {pad(N)}
              </dd>
            </div>
          </dl>
          <ol className="nav-list">
            {CHAPTERS.map((c, k) => (
              <li key={c.id} className={k === sel ? 'is-sel' : visited.has(k) ? 'is-seen' : ''}>
                <span>{pad(k + 1)}</span> {c.nav}
                <i>{k === sel ? '▶' : visited.has(k) ? '●' : '○'}</i>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="nav-panel" aria-live="polite">
        <p className="nav-lockword">{phone ? `TARGET LOCK · ${pad(sel + 1)} / ${pad(N)}` : 'TARGET LOCK'}</p>
        <h2 className="nav-title" key={`t${sel}`}>
          {ch.nav}
        </h2>
        {!phone && <p className="nav-of">CHAPTER {pad(sel + 1)} / {pad(N)}</p>}
        {song &&
          (phone ? (
            <p className="nav-songline">{[song.title, song.key, song.bpm && `${song.bpm} BPM`].filter(Boolean).join(' · ')}</p>
          ) : (
            <dl className="nav-song">
              <div>
                <dt>SCORE</dt>
                <dd>{song.title}</dd>
              </div>
              <div>
                <dt>ARTIST</dt>
                <dd>{song.artist}</dd>
              </div>
              {song.key && (
                <div>
                  <dt>KEY</dt>
                  <dd>{song.key}</dd>
                </div>
              )}
              {song.bpm && (
                <div>
                  <dt>TEMPO</dt>
                  <dd>{song.bpm} BPM</dd>
                </div>
              )}
              {song.length && (
                <div>
                  <dt>LENGTH</dt>
                  <dd>{song.length}</dd>
                </div>
              )}
            </dl>
          ))}
        <button className="nav-enter" onClick={() => enter(sel)}>
          <span>Enter</span>
          <span aria-hidden="true">⏎</span>
          <span className="sr-only"> {ch.nav}</span>
        </button>
        {!phone && sel !== 1 && (
          <button className="nav-begin" onClick={() => enter(1)}>
            Or begin the story at the Awakening <span aria-hidden="true">▸</span>
          </button>
        )}
        {phone && <p className="nav-hint-phone" aria-hidden="true">TURN THE RING · TAP TO LOCK</p>}
      </div>

      {!phone && (
        <div className="nav-audio" aria-hidden="true">
          <p>AUDIO ▸ {NAV_MUSIC.title.toUpperCase()} · {NAV_MUSIC.artist.toUpperCase()}</p>
          <canvas ref={spectrum} />
        </div>
      )}

      {/* His sites, by their logos (the artist, 2026-12-11: "add my logo's maybe down bottom left of the
          navigation page and also on hover add a hover tone"): each plays its own note and lights in gold. */}
      <nav className="nav-brands" aria-label="Niels Nielsen's sites">
        {[
          // nnart.co's own logo, his signature (Perfect Pixel Design), as on nnart.co.
          { url: STUDIO_URL, logo: sigUrl, site: 'nnart.co', name: 'Niels Art Studio', k: 5, cls: 'is-sig' },
          // NNdesign's emblem (the artist's file, 2026-12-11), with the glitch it has on nndesign.co.
          { url: NNDESIGN_URL, logo: emblemUrl, site: 'nndesign.co', name: 'NN Design', k: 7, cls: 'is-emb' },
        ].map((b) => (
          <a
            key={b.site}
            className={`nav-brand ${b.cls}`}
            href={b.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${b.name}, ${b.site} (opens in a new tab)`}
            onPointerEnter={(e) => e.pointerType === 'mouse' && audio.navNote(b.k, 0.6)}
            onFocus={() => audio.navNote(b.k, 0.5)}
          >
            <span className="nav-brand-mark" aria-hidden="true" style={{ ['--logo' as string]: `url(${b.logo})` }}>
              <span className="nav-brand-logo" />
              {/* The signature is written again in gold ink. */}
              {b.cls === 'is-sig' && <span className="nav-brand-ink" />}
              {b.cls === 'is-emb' && (
                <>
                  <span className="nav-brand-ghost is-a" />
                  <span className="nav-brand-ghost is-b" />
                </>
              )}
            </span>
            <span className="nav-brand-site" aria-hidden="true">
              {b.site}
            </span>
          </a>
        ))}
      </nav>

      <div className="nav-foot" aria-hidden="true">
        <div className="nav-scrub">
          {CHAPTERS.map((c, k) => (
            <i key={c.id} className={k === sel ? 'is-sel' : visited.has(k) ? 'is-seen' : ''} />
          ))}
        </div>
        {!phone && <p className="nav-keys">SCROLL ▸ ROTATE&emsp;CLICK ▸ LOCK&emsp;⏎ ▸ ENTER&emsp;1–9 ▸ JUMP</p>}
      </div>
    </div>
  )
}
