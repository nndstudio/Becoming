/**
 * What is drawn beside The Beginning's words, by the voice, where its passages have no work of his to stand there: the
 * six strings of the guitar he was given (the exhibition's Resonance, on paper), one plucked by each word as it is said.
 * Lines only. Decorative (aria-hidden); without motion they stand still.
 */
import { useEffect, useImperativeHandle, useMemo, useRef, type Ref } from 'react'

export interface AccordApi {
  /** A word has been said. */
  word: () => void
  /** Whether it stands beside the passage on the screen; its colour there. */
  show: (on: boolean, colour?: string) => void
}

export function Accord({ phone, api }: { phone: boolean; api: Ref<AccordApi> }) {
  const svg = useRef<SVGSVGElement>(null)
  const W = phone ? 390 : 540
  const H = phone ? 200 : 900
  const strings = useMemo(() => {
    // upright beside the words on computers, lying under them on phones, the lowest string the heaviest
    return Array.from({ length: 6 }, (_, i) => ({ at: phone ? 24 + i * 25 : 128 + i * 52, w: 2.5 - i * 0.34, amp: 0, t: 0, from: 0.3 + 0.08 * i }))
  }, [phone])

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
        if (svg.current?.classList.contains('is-away')) return
        // as fingers go: bass, then the strings above it
        const s = strings[[0, 3, 2, 4, 1, 5, 3, 2][n++ % 8]]
        s.amp = phone ? 5 : 9
        s.t = performance.now() / 1000
        if (!raf) raf = requestAnimationFrame(draw)
      },
      show: (on, colour) => {
        svg.current?.classList.toggle('is-away', !on)
        if (on && colour) svg.current?.style.setProperty('--accord', colour)
      },
    }
  }, [strings, phone, W, H])

  return (
    <svg ref={svg} className="ed-accord is-strings is-away" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {/* the sound hole and its rosette, under the strings */}
      {!phone && [118, 124, 141, 147].map((r, i) => <circle key={r} className="ed-rosette" cx={258} cy={528} r={r} strokeDasharray={i === 2 ? '1 5' : undefined} />)}
      {strings.map((s, i) => (
        <path key={i} className="ed-string" strokeWidth={s.w} d={phone ? `M0 ${s.at}H${W}` : `M${s.at} 0V${H}`} />
      ))}
    </svg>
  )
}
