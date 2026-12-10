/**
 * The watercolour studio (the artist's idea, 2026-12-10: "a flat drawing of
 * artwork outlined and visitor could use a brush … to add watercolor
 * strokes on the artwork").
 *
 * The pages are the artist's own line works, whole and untouched: the
 * visitor paints on white paper beneath them, and the work is laid over the
 * paint in multiply, as ink over a wash. Unpainted, the page is exactly the
 * work. Every paint is read from one of his colour works
 * (docs/qa/watercolours.py). The brush lays thin, layered, ragged-edged
 * glazes (deformed polygons at a few per cent, after Tyler Hobbs's
 * watercolour method) that bloom outward while wet and darken where they
 * overlap. Nothing leaves the browser unless the visitor keeps or shares
 * the painting, which carries the artist's credit.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { ARTWORKS, ART_BASE, type ArtworkId } from './content/story'
import { SHARE_URL } from './content/story'
import PAINTS from './content/watercolours.json'

/** The artist's line works: ink on paper, light grounds, room to paint. */
export const PAGES = ['n05', 'n34', 'n11', 'ink'] as const satisfies readonly ArtworkId[]
export type PageId = (typeof PAGES)[number]

const SIZES = [
  { label: 'Fine', r: 7 },
  { label: 'Round', r: 16 },
  { label: 'Wash', r: 34 },
]
const UNDO = 10

type Pt = [number, number]

function gauss() {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 0.75
}

/** One recursive pass: every edge gains a midpoint pushed out at random. */
function deform(poly: Pt[], depth: number, variance: number): Pt[] {
  let p = poly
  for (let d = 0; d < depth; d++) {
    const out: Pt[] = []
    for (let i = 0; i < p.length; i++) {
      const a = p[i]
      const b = p[(i + 1) % p.length]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      const ang = Math.random() * Math.PI * 2
      const k = gauss() * variance * len * 0.5
      out.push(a, [(a[0] + b[0]) / 2 + Math.cos(ang) * k, (a[1] + b[1]) / 2 + Math.sin(ang) * k])
    }
    p = out
    variance *= 0.6
  }
  return p
}

function blob(x: number, y: number, r: number): Pt[] {
  const n = 9
  const base: Pt[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const rr = r * (0.85 + Math.random() * 0.3)
    base.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr])
  }
  return deform(base, 2, 0.9)
}

function fill(ctx: CanvasRenderingContext2D, poly: Pt[]) {
  ctx.beginPath()
  ctx.moveTo(poly[0][0], poly[0][1])
  for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1])
  ctx.closePath()
  ctx.fill()
}

interface Dab {
  x: number
  y: number
  base: Pt[]
  born: number
}

const canvasOf = (w = 1, h = 1) => Object.assign(document.createElement('canvas'), { width: w, height: h })

/** Paper grain: soft blotchy value noise, tiled, where the pigment settles unevenly. */
let grain: HTMLCanvasElement | null = null
function grainTile() {
  if (grain) return grain
  const n = 256
  grain = canvasOf(n, n)
  const g = grain.getContext('2d')!
  const img = g.createImageData(n, n)
  const field = new Float32Array(n * n)
  for (const [cells, amp] of [[8, 0.5], [16, 0.3], [64, 0.2]] as const) {
    const grid = Array.from({ length: (cells + 1) * (cells + 1) }, () => Math.random())
    const at = (i: number, j: number) => grid[(j % cells) * (cells + 1) + (i % cells)]
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const fx = (x / n) * cells
        const fy = (y / n) * cells
        const i = Math.floor(fx)
        const j = Math.floor(fy)
        const u = (fx - i) * (fx - i) * (3 - 2 * (fx - i))
        const v = (fy - j) * (fy - j) * (3 - 2 * (fy - j))
        const top = at(i, j) * (1 - u) + at(i + 1, j) * u
        const bot = at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u
        field[y * n + x] += (top * (1 - v) + bot * v) * amp
      }
  }
  for (let i = 0; i < n * n; i++) {
    img.data[i * 4 + 3] = Math.max(0, Math.min(255, (field[i] - 0.35) * 420))
  }
  g.putImageData(img, 0, 0)
  return grain
}

/**
 * The wash: the paper (what is seen), the paper as it was before this
 * stroke, and the stroke itself, wet. While wet the stroke is soft and
 * blooms outward; when it dries the pigment settles into the grain and
 * gathers at its edge (the rim a real wash leaves), and glazes over what
 * was there.
 */
class Wash {
  base = canvasOf()
  wet = canvasOf()
  tmp = canvasOf()
  rim = canvasOf()
  small = canvasOf()
  dabs: Dab[] = []
  open = false
  down = false
  dryAt = 0
  color = '#000000'
  constructor(public paper: HTMLCanvasElement) {}

  size(w: number, h: number, keep: boolean) {
    this.settle()
    const old = keep ? cloneOf(this.paper) : null
    for (const c of [this.paper, this.base, this.wet, this.tmp, this.rim]) {
      c.width = w
      c.height = h
    }
    this.small.width = Math.max(1, Math.round(w / 14))
    this.small.height = Math.max(1, Math.round(h / 14))
    this.blank()
    if (old) {
      this.paper.getContext('2d')!.drawImage(old, 0, 0, w, h)
      this.base.getContext('2d')!.drawImage(old, 0, 0, w, h)
    }
  }
  blank() {
    for (const c of [this.paper, this.base]) {
      const g = c.getContext('2d')!
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
      g.fillStyle = '#ffffff'
      g.fillRect(0, 0, c.width, c.height)
    }
    this.wet.getContext('2d')!.clearRect(0, 0, this.wet.width, this.wet.height)
    this.dabs = []
    this.open = false
  }
  /** A new stroke: the last one dries at once. Returns the paper before it (for undo). */
  begin(color: string) {
    this.settle()
    this.open = true
    this.down = true
    this.color = color
    return cloneOf(this.base)
  }
  dab(x: number, y: number, r: number, pressure: number) {
    const g = this.wet.getContext('2d')!
    const base = blob(x, y, r)
    g.globalCompositeOperation = 'source-over'
    g.fillStyle = this.color
    // Layer upon thin layer, each edge torn its own way.
    for (let l = 0; l < 4; l++) {
      g.globalAlpha = 0.1 + 0.08 * pressure
      fill(g, deform(base, 2, 0.6))
    }
    g.globalAlpha = 1
    this.dabs.push({ x, y, base, born: performance.now() / 1000 })
    if (this.dabs.length > 500) this.dabs.splice(0, this.dabs.length - 500)
  }
  end(water: number) {
    this.down = false
    this.dryAt = performance.now() / 1000 + 0.45 + water * 0.9
  }
  /** One frame: bloom, show the wet stroke, and dry it when its time comes. */
  frame(water: number) {
    if (!this.open) return
    const now = performance.now() / 1000
    const g = this.wet.getContext('2d')!
    g.fillStyle = this.color
    let budget = 60
    for (let i = this.dabs.length - 1; i >= 0 && budget > 0; i--) {
      const d = this.dabs[i]
      const age = now - d.born
      if (age > 0.4 + water * 1.4) break
      budget--
      const grow = 1 + age * (0.15 + 0.55 * water)
      g.globalAlpha = 0.02 + 0.03 * water
      fill(g, deform(d.base.map(([x, y]) => [d.x + (x - d.x) * grow, d.y + (y - d.y) * grow] as Pt), 1, 0.6))
    }
    g.globalAlpha = 1
    if (!this.down && now > this.dryAt) this.settle()
    else this.show(false)
  }
  private show(dry: boolean) {
    const { paper, base, wet, tmp, rim, small } = this
    const t = tmp.getContext('2d')!
    t.globalCompositeOperation = 'copy'
    t.drawImage(wet, 0, 0)
    // The grain: pigment thins where the paper rises.
    t.globalCompositeOperation = 'destination-out'
    t.globalAlpha = dry ? 0.42 : 0.2
    const pat = t.createPattern(grainTile(), 'repeat')!
    t.fillStyle = pat
    t.fillRect(0, 0, tmp.width, tmp.height)
    t.globalAlpha = 1
    t.globalCompositeOperation = 'source-over'
    const p = paper.getContext('2d')!
    p.globalCompositeOperation = 'copy'
    p.drawImage(base, 0, 0)
    p.globalCompositeOperation = 'multiply'
    p.globalAlpha = 0.62
    p.drawImage(tmp, 0, 0)
    if (dry) {
      // The rim: the stroke less a blurred copy of itself leaves its edge.
      const s = small.getContext('2d')!
      s.clearRect(0, 0, small.width, small.height)
      s.imageSmoothingQuality = 'high'
      s.drawImage(tmp, 0, 0, small.width, small.height)
      const r = rim.getContext('2d')!
      r.globalCompositeOperation = 'copy'
      r.drawImage(tmp, 0, 0)
      r.globalCompositeOperation = 'destination-out'
      r.imageSmoothingQuality = 'high'
      r.globalAlpha = 0.92
      r.drawImage(small, 0, 0, rim.width, rim.height)
      r.globalAlpha = 1
      r.globalCompositeOperation = 'source-over'
      // Twice: the pigment gathered at the edge is the wash's signature.
      p.globalAlpha = 0.85
      p.drawImage(rim, 0, 0)
      p.drawImage(rim, 0, 0)
    }
    p.globalAlpha = 1
    p.globalCompositeOperation = 'source-over'
  }
  /** Dry the stroke into the paper. */
  settle() {
    if (!this.open) return
    this.show(true)
    const b = this.base.getContext('2d')!
    b.globalCompositeOperation = 'copy'
    b.drawImage(this.paper, 0, 0)
    b.globalCompositeOperation = 'source-over'
    this.wet.getContext('2d')!.clearRect(0, 0, this.wet.width, this.wet.height)
    this.dabs = []
    this.open = false
  }
  restore(c: HTMLCanvasElement) {
    this.wet.getContext('2d')!.clearRect(0, 0, this.wet.width, this.wet.height)
    this.dabs = []
    this.open = false
    for (const t of [this.paper, this.base]) {
      const g = t.getContext('2d')!
      g.globalCompositeOperation = 'copy'
      g.drawImage(c, 0, 0, t.width, t.height)
      g.globalCompositeOperation = 'source-over'
    }
  }
}

export function Watercolour({ start, onClose }: { start?: PageId; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [page, setPage] = useState<PageId>(start ?? PAGES[0])
  const [paint, setPaint] = useState(0)
  const [size, setSize] = useState(1)
  const [water, setWater] = useState(0.6)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [undoCount, setUndoCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const art = ARTWORKS[page]
  const src = ART_BASE + art.file

  const s = useRef({ wash: null as Wash | null, undo: [] as HTMLCanvasElement[], down: false, last: null as Pt | null, raf: 0, dpr: 1, scale: 1, paint, size, water })
  s.current.paint = paint
  s.current.size = size
  s.current.water = water
  s.current.scale = brushScale(box.w)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    const back = document.activeElement as HTMLElement | null
    d.showModal()
    return () => back?.focus()
  }, [])

  // The page: as large as the screen allows below the tools, never beyond
  // twice its natural size (the viewer's rule for a work seen close).
  useEffect(() => {
    const fit = () => {
      const phone = window.innerWidth < 720
      const maxW = window.innerWidth - (phone ? 24 : 160)
      const maxH = window.innerHeight - (phone ? 260 : 250)
      const k = Math.min(maxW / art.width, maxH / art.height, 2)
      setBox({ w: Math.round(art.width * k), h: Math.round(art.height * k) })
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [art.width, art.height])

  // Fresh white paper for each page (and keep the painting across a resize).
  const paperFor = useRef('')
  useEffect(() => {
    const c = canvas.current
    if (!c || !box.w) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    s.current.dpr = dpr
    if (!s.current.wash || s.current.wash.paper !== c) s.current.wash = new Wash(c)
    s.current.wash.size(Math.round(box.w * dpr), Math.round(box.h * dpr), paperFor.current === page)
    if (paperFor.current !== page) {
      s.current.undo = []
      setUndoCount(0)
    }
    paperFor.current = page
  }, [box, page])

  // The wet stroke: blooming, then drying into the paper.
  useEffect(() => {
    const tick = () => {
      s.current.raf = requestAnimationFrame(tick)
      s.current.wash?.frame(s.current.water)
    }
    s.current.raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(s.current.raf)
  }, [])

  const dab = useCallback((x: number, y: number, pressure: number) => {
    const st = s.current
    st.wash?.dab(x, y, SIZES[st.size].r * st.scale * st.dpr * (0.75 + 0.5 * pressure), pressure)
  }, [])

  const at = (e: React.PointerEvent): Pt => {
    const rect = canvas.current!.getBoundingClientRect()
    const k = s.current.dpr
    return [(e.clientX - rect.left) * k, (e.clientY - rect.top) * k]
  }
  const pressureOf = (e: React.PointerEvent) => (e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5)

  const down = (e: React.PointerEvent) => {
    if (e.button > 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const w = s.current.wash
    if (!w) return
    s.current.undo.push(w.begin(PAINTS[s.current.paint].hex))
    if (s.current.undo.length > UNDO) s.current.undo.shift()
    setUndoCount(s.current.undo.length)
    s.current.down = true
    const p = at(e)
    s.current.last = p
    dab(p[0], p[1], pressureOf(e))
  }
  const ring = useRef<HTMLSpanElement>(null)
  const move = (e: React.PointerEvent) => {
    // The brush: a ring of the paint's colour, the size of the stroke.
    const r = ring.current
    const box0 = sheet.current?.getBoundingClientRect()
    if (r && box0) r.style.transform = `translate(${e.clientX - box0.left}px, ${e.clientY - box0.top}px)`
    const st = s.current
    if (!st.down || !st.last) return
    const p = at(e)
    const [lx, ly] = st.last
    const dist = Math.hypot(p[0] - lx, p[1] - ly)
    const step = Math.max(2, SIZES[st.size].r * st.scale * st.dpr * 0.35)
    if (dist < step) return
    const n = Math.min(24, Math.floor(dist / step))
    for (let i = 1; i <= n; i++) dab(lx + ((p[0] - lx) * i) / n, ly + ((p[1] - ly) * i) / n, pressureOf(e))
    st.last = p
  }
  const up = () => {
    if (s.current.down) s.current.wash?.end(s.current.water)
    s.current.down = false
    s.current.last = null
  }

  const undo = () => {
    const w = s.current.wash
    w?.settle()
    const prev = s.current.undo.pop()
    if (!w || !prev) return
    w.restore(prev)
    setUndoCount(s.current.undo.length)
  }
  const clear = () => {
    const w = s.current.wash
    if (!w) return
    w.settle()
    s.current.undo.push(cloneOf(w.base))
    if (s.current.undo.length > UNDO) s.current.undo.shift()
    setUndoCount(s.current.undo.length)
    w.blank()
  }

  // Keep it: the painting with the work over it, and the artist's credit.
  const keep = async () => {
    const c = canvas.current
    if (!c) return
    s.current.wash?.settle()
    setBusy(true)
    try {
      const img = new Image()
      img.src = src
      await img.decode()
      const band = Math.round(c.width * 0.09)
      const out = document.createElement('canvas')
      out.width = c.width
      out.height = c.height + band
      const ctx = out.getContext('2d')!
      ctx.fillStyle = '#0b0a09'
      ctx.fillRect(0, 0, out.width, out.height)
      ctx.drawImage(c, 0, 0)
      ctx.globalCompositeOperation = 'multiply'
      ctx.drawImage(img, 0, 0, c.width, c.height)
      ctx.globalCompositeOperation = 'source-over'
      const fs = Math.max(12, Math.round(band * 0.2))
      ctx.fillStyle = '#f3ead8'
      ctx.font = `600 ${fs}px "Space Grotesk", system-ui, sans-serif`
      ctx.textBaseline = 'middle'
      ctx.fillText('My watercolour over a drawing by Niels Nielsen · BECOMING', band * 0.3, c.height + band * 0.36)
      ctx.globalAlpha = 0.6
      ctx.font = `400 ${Math.round(fs * 0.8)}px "Space Grotesk", system-ui, sans-serif`
      ctx.fillText(SHARE_URL, band * 0.3, c.height + band * 0.68)
      const blob = await new Promise<Blob | null>((ok) => out.toBlob(ok, 'image/png'))
      if (!blob) return
      const file = new File([blob], 'becoming-my-watercolour.png', { type: 'image/png' })
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
      if (nav.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'BECOMING', text: 'My watercolour over a drawing by Niels Nielsen, in BECOMING', url: SHARE_URL }).catch(() => {})
      } else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = file.name
        a.click()
        window.setTimeout(() => URL.revokeObjectURL(a.href), 4000)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={ref}
      className="studio"
      data-own-keys=""
      aria-label="Paint in watercolour"
      onClose={onClose}
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
          e.preventDefault()
          undo()
        }
      }}
    >
      <div className="studio-head">
        <p className="studio-title">Paint in watercolour</p>
        <p className="studio-sub">On a drawing by Niels Nielsen. The work stays exactly as he made it; your colour goes under the ink.</p>
        <button className="studio-close" onClick={() => ref.current?.close()}>
          Close
        </button>
      </div>

      <div className="studio-stage">
        <div
          ref={sheet}
          className="studio-sheet"
          style={{ width: box.w, height: box.h, '--brush': `${Math.round(SIZES[size].r * 2 * brushScale(box.w))}px`, '--paint': PAINTS[paint].hex } as CSSProperties}
          onPointerEnter={() => sheet.current?.classList.add('is-hover')}
          onPointerLeave={() => (sheet.current?.classList.remove('is-hover'), up())}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <canvas ref={canvas} className="studio-paint" style={{ width: box.w, height: box.h }} />
          <img className="studio-art" src={src} alt={art.alt} draggable={false} />
          <span ref={ring} className="studio-ring" aria-hidden="true" />
        </div>
      </div>

      <div className="studio-tools">
        <div className="studio-pages" role="group" aria-label="Drawing">
          {PAGES.map((id) => (
            <button key={id} className={id === page ? 'is-on' : ''} aria-pressed={id === page} onClick={() => setPage(id)} title={ARTWORKS[id].alt}>
              <img src={ART_BASE + ARTWORKS[id].file} alt={ARTWORKS[id].alt} />
            </button>
          ))}
        </div>
        <div className="studio-paints" role="radiogroup" aria-label="Colour">
          {PAINTS.map((p, i) => (
            <button
              key={p.hex}
              role="radio"
              aria-checked={i === paint}
              aria-label={`Colour ${i + 1} of ${PAINTS.length}`}
              title="Read from one of the artist's works"
              className={i === paint ? 'is-on' : ''}
              style={{ '--c': p.hex } as CSSProperties}
              onClick={() => setPaint(i)}
            />
          ))}
        </div>
        <div className="studio-brush" role="group" aria-label="Brush">
          {SIZES.map((b, i) => (
            <button key={b.label} aria-pressed={i === size} className={i === size ? 'is-on' : ''} onClick={() => setSize(i)}>
              <span className="studio-dot" style={{ width: 4 + i * 6, height: 4 + i * 6 }} aria-hidden="true" />
              {b.label}
            </button>
          ))}
          <label className="studio-water">
            Water
            <input type="range" min={0} max={100} value={Math.round(water * 100)} onChange={(e) => setWater(Number(e.currentTarget.value) / 100)} style={{ '--v': water } as CSSProperties} />
          </label>
        </div>
        <div className="studio-actions">
          <button onClick={undo} disabled={!undoCount}>
            Undo
          </button>
          <button onClick={clear}>Clear</button>
          <button className="studio-keep" onClick={keep} disabled={busy}>
            {busy ? 'Keeping…' : 'Keep it'}
          </button>
        </div>
        <p className="studio-note">Every colour is read from one of his works. Nothing leaves your browser unless you keep or share it.</p>
      </div>
    </dialog>
  )
}

/** Brushes keep their size against the page: smaller on a phone's small sheet. */
function brushScale(w: number) {
  return Math.max(0.5, Math.min(1.2, w / 900))
}

function cloneOf(c: HTMLCanvasElement) {
  const k = document.createElement('canvas')
  k.width = c.width
  k.height = c.height
  k.getContext('2d')!.drawImage(c, 0, 0)
  return k
}
