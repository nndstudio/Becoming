/**
 * What is drawn beside the words, by the voice, in the two stories whose passages have no work of his to stand there:
 * The Beginning has the six strings of the guitar he was given (the exhibition's Resonance, on paper), one plucked by
 * each word as it is said; Beyond the Interface the fine gold grid of his work in design, a line ruled for every few
 * words, whole as its section ends. Lines only. Decorative (aria-hidden); without motion they stand drawn, still.
 */
import { useEffect, useImperativeHandle, useMemo, useRef, type Ref } from 'react'

export interface AccordApi {
  /** A word has been said. */
  word: () => void
  /** The share of the section said (0..1). */
  said: (k: number) => void
  /** Whether it stands beside the passage on the screen; its colour there. */
  show: (on: boolean, colour?: string) => void
}

const cl = (x: number) => Math.max(0, Math.min(1, x))

export function Accord({ kind, phone, api }: { kind: 'strings' | 'grid'; phone: boolean; api: Ref<AccordApi> }) {
  const svg = useRef<SVGSVGElement>(null)
  const W = phone ? 390 : 540
  const H = phone ? 200 : 900
  const strings = useMemo(() => {
    // upright beside the words on computers, lying under them on phones, the lowest string the heaviest
    return Array.from({ length: 6 }, (_, i) => ({ at: phone ? 24 + i * 25 : 128 + i * 52, w: 2.5 - i * 0.34, amp: 0, t: 0, from: 0.3 + 0.08 * i }))
  }, [phone])
  const lines = useMemo(() => (kind === 'grid' ? gridOf(W, H) : []), [kind, W, H])

  // phones: it lies under the words, so it gives way while any of them stand or pass there (his words are never crossed)
  useEffect(() => {
    const el = svg.current
    const story = el?.closest('.is-read')
    if (!phone || !el || !story) return
    const words = [...story.querySelectorAll<HTMLElement>('[data-b]')]
    let raf = 0
    const look = () => {
      raf = 0
      if (el.classList.contains('is-away')) return
      const box = el.getBoundingClientRect()
      const over = words.some((w) => {
        const r = w.getBoundingClientRect()
        if (r.bottom < box.top || r.top > box.bottom) return false
        return [...w.children].some((c) => {
          const q = c.getBoundingClientRect()
          return q.height > 0 && q.bottom > box.top + 4 && q.top < box.bottom
        })
      })
      el.classList.toggle('is-over', over)
    }
    const on = () => {
      raf ||= requestAnimationFrame(look)
    }
    const seen = new MutationObserver(on)
    seen.observe(el, { attributes: true, attributeFilter: ['class'] })
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => {
      seen.disconnect()
      removeEventListener('scroll', on)
      removeEventListener('resize', on)
      cancelAnimationFrame(raf)
    }
  }, [phone])

  useImperativeHandle(api, () => {
    let raf = 0
    let n = 0
    let was = -1
    const draw = () => {
      const now = performance.now() / 1000
      let live = false
      const paths = svg.current?.querySelectorAll<SVGPathElement>('.ed-string')
      strings.forEach((s, i) => {
        const age = now - s.t
        const a = s.amp * Math.exp(-age / 0.55)
        if (a > 0.15) live = true
        const d = a > 0.15 ? a * Math.sin(age * (34 + i * 7)) : 0
        paths?.[i]?.setAttribute('d', phone ? `M0 ${s.at}Q${(W * s.from).toFixed(0)} ${(s.at + 2 * d).toFixed(2)} ${W} ${s.at}` : `M${s.at} 0Q${(s.at + 2 * d).toFixed(2)} ${(H * (1 - s.from * 0.8)).toFixed(0)} ${s.at} ${H}`)
      })
      raf = live ? requestAnimationFrame(draw) : 0
    }
    return {
      word: () => {
        if (kind !== 'strings' || svg.current?.classList.contains('is-away')) return
        // as fingers go: bass, then the strings above it
        const s = strings[[0, 3, 2, 4, 1, 5, 3, 2][n++ % 8]]
        s.amp = phone ? 5 : 9
        s.t = performance.now() / 1000
        if (!raf) raf = requestAnimationFrame(draw)
      },
      said: (k) => {
        if (kind !== 'grid' || Math.abs(k - was) < 0.0008) return
        was = k
        svg.current?.querySelectorAll<SVGElement>('[pathLength]').forEach((l, i, all) => {
          const at = (i / all.length) * 0.94
          l.style.strokeDashoffset = (1 - cl((k - at) / 0.06)).toFixed(3)
          l.style.visibility = k > at ? 'visible' : 'hidden'
        })
      },
      show: (on, colour) => {
        svg.current?.classList.toggle('is-away', !on)
        if (on && colour) svg.current?.style.setProperty('--accord', colour)
      },
    }
  }, [kind, strings, phone, W, H])

  return (
    <svg ref={svg} className={`ed-accord is-${kind} is-away`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {kind === 'strings' ? (
        <>
          {/* the sound hole and its rosette, under the strings */}
          {!phone && [118, 124, 141, 147].map((r, i) => <circle key={r} className="ed-rosette" cx={258} cy={528} r={r} strokeDasharray={i === 2 ? '1 5' : undefined} />)}
          {strings.map((s, i) => (
            <path key={i} className="ed-string" strokeWidth={s.w} d={phone ? `M0 ${s.at}H${W}` : `M${s.at} 0V${H}`} />
          ))}
        </>
      ) : (
        lines.map((l, i) => <path key={i} d={l.d} pathLength={1} strokeDasharray="1 1" strokeOpacity={l.o} />)
      )}
    </svg>
  )
}

/** The grid: a page's columns and rows ruled in turn, then the golden rectangle and its turning squares over them. */
function gridOf(W: number, H: number) {
  const out: { d: string; o: number }[] = []
  const x0 = W * 0.08
  const w = Math.min(W * 0.84, (H * 0.8) / 1.618)
  const tall = H > W
  const h = tall ? w * 1.618 : H * 0.84
  const ww = tall ? w : W * 0.84
  const y0 = (H - h) / 2
  const cols = 8
  const rows = tall ? 13 : 4
  for (let i = 0; i <= cols; i++) out.push({ d: `M${(x0 + (ww * i) / cols).toFixed(1)} ${(y0 - 14).toFixed(1)}v${(h + 28).toFixed(1)}`, o: 0.32 })
  for (let i = 0; i <= rows; i++) out.push({ d: `M${(x0 - 14).toFixed(1)} ${(y0 + (h * i) / rows).toFixed(1)}h${(ww + 28).toFixed(1)}`, o: 0.32 })
  if (!tall) return out
  // the squares of the golden rectangle, each turned a quarter from the last, and the spiral through them
  let [x, y, a, b] = [x0, y0, ww, h]
  for (let k = 0; k < 7; k++) {
    const s = Math.min(a, b)
    const f = (n: number) => n.toFixed(1)
    const turn = k % 4
    if (turn === 0) {
      out.push({ d: `M${f(x)} ${f(y + s)}h${f(s)}`, o: 0.8 }, { d: `M${f(x)} ${f(y + s)}A${f(s)} ${f(s)} 0 0 1 ${f(x + s)} ${f(y)}`, o: 1 })
      y += s
      b -= s
      // the spiral goes on from the square's far side
    } else if (turn === 1) {
      out.push({ d: `M${f(x + a - s)} ${f(y)}v${f(s)}`, o: 0.8 }, { d: `M${f(x + a)} ${f(y)}A${f(s)} ${f(s)} 0 0 1 ${f(x + a - s)} ${f(y + s)}`, o: 1 })
      a -= s
    } else if (turn === 2) {
      out.push({ d: `M${f(x)} ${f(y + b - s)}h${f(s)}`, o: 0.8 }, { d: `M${f(x + s)} ${f(y + b)}A${f(s)} ${f(s)} 0 0 1 ${f(x)} ${f(y + b - s)}`, o: 1 })
      b -= s
    } else {
      out.push({ d: `M${f(x + s)} ${f(y)}v${f(s)}`, o: 0.8 }, { d: `M${f(x)} ${f(y + s)}A${f(s)} ${f(s)} 0 0 1 ${f(x + s)} ${f(y)}`, o: 1 })
      x += s
      a -= s
    }
  }
  return out
}
