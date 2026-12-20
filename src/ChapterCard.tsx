/**
 * The chapter cards, and the guide's drop as the way between chapters (the
 * artist, 2026-12-11: "do all 4"). When the film moves to another chapter,
 * the guide's drop of ink leaves its corner and spreads across the frame in
 * the next chapter's colours; the chapter's number and name land on the
 * playing song's beat (audio.pulse, from music-map.json: the number with
 * the chapter's note, the name a beat later, a hairline on the next), then
 * the ink draws back into the corner, where the drop forms again. Only the
 * site's own chapter names are shown. A purely visual layer over the film's
 * own transition: aria-hidden (the chapter is announced by the live region),
 * no pointer events, never with reduced motion.
 */
import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { CHAPTERS } from './content/story'
import { director, on } from './director/director'
import { audio } from './audio/engine'
import { Mark } from './mark/Mark'

const LEAD = 0.75 // s: the ink covers the frame before anything lands

export function ChapterCard({ enabled }: { enabled: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const [k, setK] = useState<number | null>(null)
  const run = useRef(0)

  useEffect(() => {
    if (!enabled) return
    let last = director.to
    return on('change', (to) => {
      const from = last
      last = to
      if (to === from || to === 0) return
      run.current++
      setK(to)
    })
  }, [enabled])

  useEffect(() => {
    const el = root.current
    if (k === null || !el) return
    const id = run.current
    const ink = el.querySelector<HTMLElement>('.cc-ink')!
    const drops = el.querySelectorAll<HTMLElement>('.cc-drop')
    const num = el.querySelector<HTMLElement>('.cc-num')!
    const letters = el.querySelectorAll<HTMLElement>('.cc-l')
    const line = el.querySelector<HTMLElement>('.cc-line')!
    const mark = el.querySelector<HTMLElement>('.cc-mark')!
    const guide = document.querySelector<HTMLElement>('.guide-drop')

    // From the guide's drop (or the corner where it lives).
    const r = guide?.getBoundingClientRect()
    const ox = r && r.width ? r.left + r.width / 2 : innerWidth - 60
    const oy = r && r.height ? r.top + r.height / 2 : innerHeight - 140
    const R = Math.hypot(Math.max(ox, innerWidth - ox), Math.max(oy, innerHeight - oy)) * 1.08
    gsap.set(ink, { '--cc-x': `${ox}px`, '--cc-y': `${oy}px`, '--cc-r': '0px' })
    gsap.set(drops, { left: ox, top: oy, x: 0, y: 0, scale: 0, opacity: 1 })
    gsap.set([num, line, mark], { opacity: 0 })
    gsap.set(letters, { yPercent: 115, opacity: 0 })
    guide?.classList.add('is-falling')

    // The song's beat: the first after the ink has covered the frame; a slow
    // pulse for fast songs (every other beat); 0.6 s with no song.
    const p = audio.pulse()
    const step = p ? p.beat * (p.beat < 0.45 ? 2 : 1) : 0.6
    let first = p ? p.next : LEAD
    while (first < LEAD) first += step
    const out = Math.max(first + step * 3, 2.9)

    const tl = gsap.timeline()
    // The drop leaves, splashing a few droplets ahead of it.
    drops.forEach((d, i) => {
      const a = Math.PI * (0.95 + (i / drops.length) * 0.6) + Math.sin(i * 7.3) * 0.2
      const dist = Math.min(innerWidth, innerHeight) * (0.22 + ((i * 37) % 10) / 30)
      tl.to(d, { x: Math.cos(a) * dist, y: Math.sin(a) * dist, scale: 1, duration: 0.5, ease: 'power3.out' }, 0.02 * i)
      tl.to(d, { scale: 0, opacity: 0, duration: 0.35, ease: 'power2.in' }, 0.4 + 0.02 * i)
    })
    tl.to(ink, { '--cc-r': `${R}px`, duration: 0.95, ease: 'power3.inOut' }, 0.12)
    tl.fromTo(num, { opacity: 0, scale: 1.5, filter: 'blur(8px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.5, ease: 'expo.out' }, first)
    tl.call(() => audio.navNote(k, 0.45), [], first)
    tl.to(mark, { opacity: 1, duration: 0.3 }, first - 0.5)
    tl.to(letters, { yPercent: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: Math.min(0.05, step / Math.max(4, letters.length)) }, first + step)
    tl.call(() => audio.tick(0.35), [], first + step)
    tl.fromTo(line, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: step * 0.9, ease: 'power2.inOut' }, first + step * 2)
    // The words go up, the ink draws back into the corner, the drop forms again.
    tl.to([mark, num, ...letters, line], { yPercent: -60, opacity: 0, duration: 0.45, ease: 'power2.in', stagger: 0.006 }, out)
    tl.to(ink, { '--cc-r': '0px', duration: 0.85, ease: 'power3.inOut' }, out + 0.15)
    // The frame is seen again: what waits for it may begin (the Temple in I believe).
    tl.call(() => window.dispatchEvent(new CustomEvent('becoming:card-clear', { detail: k })), [], out + 0.45)
    tl.call(
      () => {
        guide?.classList.remove('is-falling')
        guide?.classList.add('is-forming')
        window.setTimeout(() => guide?.classList.remove('is-forming'), 900)
      },
      [],
      out + 0.75,
    )
    tl.call(() => run.current === id && setK(null), [], out + 1.05)
    return () => {
      tl.kill()
      guide?.classList.remove('is-falling')
    }
  }, [k])

  if (k === null) return null
  const c = CHAPTERS[k]
  const words = c.nav.toUpperCase().split(' ')
  return (
    <div
      ref={root}
      className="cc"
      aria-hidden="true"
      style={{ ['--cc-bg' as string]: c.palette.bg, ['--cc-accent' as string]: c.palette.accent, ['--cc-ink' as string]: c.palette.ink }}
    >
      <div className="cc-ink" />
      {Array.from({ length: 7 }, (_, i) => (
        <i key={i} className="cc-drop" style={{ width: 6 + ((i * 5) % 14), height: 6 + ((i * 5) % 14) }} />
      ))}
      <div className="cc-type">
        {/* His mark, drawn by the sweep of light as the number lands. */}
        <span className="cc-mark">
          <span className="nn-mark cm-draw">
            <Mark />
          </span>
          <span className="nn-mark cm-light">
            <Mark />
          </span>
        </span>
        <span className="cc-num">{String(k).padStart(2, '0')}</span>
        <span className="cc-name">
          {words.map((w, j) => (
            <span key={j} className="cc-word">
              {[...w].map((ch, i) => (
                <span key={i} className="cc-l">
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </span>
        <span className="cc-line" />
      </div>
    </div>
  )
}
