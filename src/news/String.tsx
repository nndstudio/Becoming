/**
 * The one line an address is written on (the approved boards, 2026-12-23): a string of gold light on a dark ground, a
 * stroke of ink on his paper. It is a real string: each key pressed plucks it where the letter stands, and it rings out
 * and comes to rest (`pluck`). It is drawn only while it moves; with reduced motion it stands still.
 */
import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react'

const N = 48
const MODES = [1, 2, 3, 4, 5, 6]

/** The line at rest, never quite straight, and how far it stands from that at `t` seconds after its plucks. */
function shape(plucks: { x: number; a: number; at: number }[], t: number, wave: number) {
  let d = ''
  for (let i = 0; i <= N; i++) {
    const x = i / N
    let y = 20 + wave * Math.sin(x * 15.4 + 1.6) * Math.sin(Math.PI * x)
    for (const p of plucks)
      for (const m of MODES)
        y += ((p.a * Math.sin(m * Math.PI * p.x)) / m) * Math.sin(m * Math.PI * x) * Math.cos(m * 21 * (t - p.at)) * Math.exp(-(2.6 + 0.9 * m) * (t - p.at))
    d += `${i ? 'L' : 'M'}${((x * 1000) | 0) + ' ' + y.toFixed(2)}`
  }
  return d
}

export type StringApi = { pluck: (x: number, a: number) => void }

export function Line({ ink, motion, api }: { ink: boolean; motion: boolean; api: Ref<StringApi> }) {
  const ref = useRef<SVGSVGElement>(null)
  const run = useRef({ plucks: [] as { x: number; a: number; at: number }[], raf: 0 })
  const wave = ink ? 1.3 : 1.7

  const draw = (t: number) => {
    const d = shape(run.current.plucks, t, wave)
    ref.current?.querySelectorAll('path').forEach((p, i) => p.setAttribute('d', ink && i === 1 ? shape(run.current.plucks, t, wave + 0.5) : d))
  }
  useLayoutEffect(() => {
    draw(0)
    const r = run.current
    return () => cancelAnimationFrame(r.raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ink])

  useImperativeHandle(api, () => ({
    pluck: (x, a) => {
      if (!motion) return
      const r = run.current
      const now = performance.now() / 1000
      r.plucks = [...r.plucks.slice(-3), { x: Math.min(0.94, Math.max(0.06, x)), a: ink ? a * 0.4 : a, at: now }]
      cancelAnimationFrame(r.raf)
      const step = () => {
        const t = performance.now() / 1000
        r.plucks = r.plucks.filter((p) => t - p.at < 1.6)
        draw(t)
        if (r.plucks.length) r.raf = requestAnimationFrame(step)
      }
      r.raf = requestAnimationFrame(step)
    },
  }))

  return (
    <svg ref={ref} className="nl-string" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
      {(ink ? ['is-core', 'is-second'] : ['is-far', 'is-near', 'is-close', 'is-core']).map((c) => (
        <path key={c} className={c} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}
