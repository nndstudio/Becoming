/**
 * The film's one string (the treatment, docs/research/reports/): the gate's
 * string of light comes to rest at the foot of every screen as the line of
 * progress. It is still a string: it breathes with the music, and a sweep
 * across it plays it (one of the six notes of the playing song, by where it
 * is crossed). The part already travelled is bright; the rest is faint.
 * Reduced motion: a still line.
 */
import { useEffect, useRef } from 'react'
import { audio } from './audio/engine'

export function ReelString({ progress, still }: { progress: number; still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const target = useRef(progress)
  target.current = progress

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const g = c.getContext('2d')
    if (!g) return
    let raf = 0
    let shown = target.current
    let w = 0
    let h = 0
    let dpr = 1
    // A pluck: where, when, how hard.
    const plucks: { x: number; t: number; a: number }[] = []
    let lastY: number | null = null
    let prev = performance.now()

    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1)
      w = c.clientWidth
      h = c.clientHeight
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(c)

    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect()
      const y = e.clientY - (r.top + r.height / 2)
      if (lastY !== null && Math.sign(y) !== Math.sign(lastY) && y !== 0) {
        const u = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
        const speed = Math.min(1, Math.abs(y - lastY) / 12)
        plucks.push({ x: u, t: performance.now(), a: 0.4 + 0.6 * speed })
        if (plucks.length > 6) plucks.shift()
        audio.playString(Math.min(5, Math.floor(u * 6)), 0.35 + 0.4 * speed, 0.3, u * 2 - 1)
      }
      lastY = y
    }
    const onLeave = () => (lastY = null)
    c.addEventListener('pointermove', onMove)
    c.addEventListener('pointerleave', onLeave)

    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - prev) / 1000)
      prev = now
      shown += (target.current - shown) * (still ? 1 : 1 - Math.exp(-dt * 1.6))
      const ink = getComputedStyle(c).color
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      const mid = h / 2
      const level = still ? 0 : Math.min(1, audio.levels.rms * 2.2 + audio.levels.onset * 0.6)
      const time = now / 1000
      const y = (u: number) => {
        if (still) return mid
        const env = Math.sin(Math.PI * u)
        let d = env * Math.sin(u * Math.PI * 3 + time * 7) * level * 1.6
        for (const p of plucks) {
          const age = (now - p.t) / 1000
          if (age > 2.2) continue
          // A plucked string: a triangle from the pluck point, ringing down.
          const shape = u < p.x ? u / Math.max(p.x, 0.01) : (1 - u) / Math.max(1 - p.x, 0.01)
          d += shape * p.a * 5 * Math.exp(-age * 2.4) * Math.cos(age * 38)
        }
        return mid + d
      }
      const steps = Math.max(24, Math.round(w / 6))
      const stroke = (from: number, to: number, alpha: number, width: number) => {
        if (to <= from) return
        g.beginPath()
        for (let k = 0; k <= steps; k++) {
          const u = from + ((to - from) * k) / steps
          const x = u * w
          if (k === 0) g.moveTo(x, y(u))
          else g.lineTo(x, y(u))
        }
        g.globalAlpha = alpha
        g.lineWidth = width
        g.strokeStyle = ink
        g.stroke()
      }
      stroke(0, 1, 0.2, 1)
      stroke(0, Math.min(1, shown), 0.95, 1.2)
      g.globalAlpha = 1
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      c.removeEventListener('pointermove', onMove)
      c.removeEventListener('pointerleave', onLeave)
    }
  }, [still])

  return <canvas ref={ref} className="reel-string" aria-hidden="true" />
}
