/**
 * The editorial edition, in motion (the artist, 2026-12-11: "seriously high
 * quality editorial styling using parallax scrolls, scroll triggers and high
 * quality and finished"). The document's own elements are marked as they
 * are found (`data-ed`, never a React-managed class): each is revealed once
 * as it enters the page (`data-ed="in"`), parallax layers read their place
 * in the viewport (`--ed-p`, -1 above to 1 below), a spread's sticky panel
 * shows the work its passages have reached, and the page's reading progress
 * is `--ed-read` on the root. Reduced motion: nothing is hidden or moved.
 */

import markUrl from './assets/brand/nn-mark.webp'

/** How each kind of element enters (the research: never one fade for all). */
const KIND: [string, string][] = [
  ['h1, h2, h3, .fth-heading, .brk-signature, .dz-card, .film-card, .bay-title, .env-head, .fth-head > p:first-child', 'line'],
  ['.fth-scripture, .brk-scripture', 'rule'],
  ['.collection > li, .art, .dz-work, .film-arizona', 'work'],
]

/** Revealed as they enter the page (each in turn among its siblings). */
const REVEAL = [
  '.film-cards > *',
  '.ch-awakening > *',
  '.ch-prologue > *',
  '.ch2-head > *',
  '.env-head',
  '.env > .passage',
  '.env-credit',
  '.story-copy > *',
  '.story-second > *',
  '.ch3-head > *',
  '.dz-card',
  '.dz-passage',
  '.dz-exhibit',
  '.fth-head > *',
  '.fth-passage',
  '.ch5-head > *',
  '.brk-passage',
  '.brk-scripture',
  '.becoming-intro > *',
  '.bay > *',
  '.collection > li',
].join(',')

/** Parallax layers, by how far they travel (px across the viewport). */
const PARALLAX: [string, number][] = [
  ['.film-arizona > li:nth-child(1)', 40],
  ['.film-arizona > li:nth-child(2)', -60],
  ['.film-arizona > li:nth-child(3)', 90],
  ['.ch-awakening .art img', 70],
  ['.ch-awakening .awakening-title', -50],
  ['.ch-prologue .prologue-title', -70],
  ['.ch-create .art img, .ch-listen .art img, .ch-explore .art img', 50],
  ['.ch2-head h2, .fth-head h2, .ch5-head h2', -80],
  ['.ch3-head .ch3-words', -60],
  ['.ed-panel-art img', 36],
  ['.fth-number, .env-num', -90],
  ['.dz-gate-mark', -60],
  ['.collection > li:nth-child(3n+1) img', 30],
  ['.collection > li:nth-child(3n+2) img', -70],
  ['.collection > li:nth-child(3n) img', 90],
]

export function startEditorial(root: HTMLElement, motion: boolean): () => void {
  const off: (() => void)[] = []

  // Spreads: each scene's works (or its number) fill the screen behind it, held while its words pass over them.
  for (const a of root.querySelectorAll<HTMLElement>('.env, .fth, .brk')) {
    if (a.querySelector(':scope > .ed-panel')) continue
    const panel = document.createElement('div')
    panel.className = 'ed-panel'
    const figs = [...a.querySelectorAll<HTMLElement>(':scope > figure.art')]
    if (figs.length) {
      const art = document.createElement('div')
      art.className = 'ed-panel-art'
      figs.forEach((f, k) => {
        const c = f.cloneNode(true) as HTMLElement
        c.removeAttribute('class')
        c.dataset.k = String(k)
        if (k === 0) c.dataset.shown = ''
        const img = c.querySelector('img')
        if (img) img.loading = 'eager'
        art.append(c)
        f.hidden = true
      })
      panel.append(art)
      a.dataset.edArt = String(figs.length)
    }
    // The scene's own header stays where it is: its first screen, over the work.
    a.prepend(panel)
    a.dataset.edSpread = ''
    off.push(() => {
      panel.remove()
      figs.forEach((f) => (f.hidden = false))
      delete a.dataset.edSpread
      delete a.dataset.edArt
    })
  }

  // Chapter II's worlds have no works: their number fills the stage, outlined, in the world's light.
  root.querySelectorAll<HTMLElement>('.env > .ed-panel').forEach((p, k) => {
    const n = document.createElement('span')
    n.className = 'ed-panel-num'
    n.setAttribute('aria-hidden', 'true')
    n.textContent = String(k + 1).padStart(2, '0')
    p.append(n)
  })

  // The passages use the whole page: statements and scripture across the middle, the rest from one side, then the other.
  const placed: HTMLElement[] = []
  for (const a of root.querySelectorAll<HTMLElement>('.env, .fth, .brk, .dz')) {
    let side = 0
    for (const c of a.querySelectorAll<HTMLElement>(':scope > .passage, :scope > .fth-passage, :scope > .brk-passage, :scope > .dz-passage')) {
      const centre = c.matches('.env-line, .fth-scripture, .is-alone') || (c.textContent || '').trim().length < 90
      c.dataset.edAt = centre ? 'c' : side++ % 2 ? 'r' : 'l'
      placed.push(c)
    }
  }
  off.push(() => placed.forEach((c) => delete c.dataset.edAt))

  // A spread with several works shows the one its passages have reached (with reduced motion too: it changes, it does not move).
  const multi = [...root.querySelectorAll<HTMLElement>('[data-ed-art]')].filter((a) => Number(a.dataset.edArt) > 1)
  const spreads = [...root.querySelectorAll<HTMLElement>('[data-ed-spread]')]
  const pick = () => {
    const vh = innerHeight
    // The work stands bright under the scene's title, and steps back as the passages come over it.
    for (const a of spreads) {
      const r = a.getBoundingClientRect()
      if (r.bottom < 0 || r.top > vh) continue
      a.style.setProperty('--ed-dim', Math.max(0, Math.min(1, -r.top / (vh * 0.55))).toFixed(3))
    }
    for (const a of multi) {
      const r = a.getBoundingClientRect()
      if (r.bottom < 0 || r.top > vh) continue
      const n = Number(a.dataset.edArt)
      const k = Math.min(n - 1, Math.floor(Math.max(0, (vh * 0.5 - r.top) / r.height) * n))
      a.querySelectorAll<HTMLElement>('.ed-panel-art > figure').forEach((f) => (Number(f.dataset.k) === k ? (f.dataset.shown = '') : delete f.dataset.shown))
    }
  }

  if (!motion) {
    let t = 0
    const ask = () => (t ||= requestAnimationFrame(() => ((t = 0), pick())))
    addEventListener('scroll', ask, { passive: true })
    ask()
    off.push(() => (removeEventListener('scroll', ask), cancelAnimationFrame(t)))
    return () => off.forEach((f) => f())
  }

  // Scroll triggers: each element revealed once, in turn among its siblings.
  const reveal = [...root.querySelectorAll<HTMLElement>(REVEAL)]
  const seen = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue
        const el = e.target as HTMLElement
        el.dataset.ed = 'in'
        seen.unobserve(el)
      }
    },
    { rootMargin: '0px 0px -9% 0px', threshold: 0.08 },
  )
  for (const el of reveal) {
    const sibs = el.parentElement ? [...el.parentElement.children].filter((c) => reveal.includes(c as HTMLElement)) : []
    el.style.setProperty('--ed-i', String(Math.min(6, Math.max(0, sibs.indexOf(el)))))
    el.dataset.ed = ''
    const kind = KIND.find(([sel]) => el.matches(sel))
    if (kind) el.dataset.edK = kind[1]
    seen.observe(el)
  }
  off.push(() => {
    seen.disconnect()
    reveal.forEach((el) => delete el.dataset.ed)
  })

  // Parallax: only the layers in view are measured, once a frame while the page moves.
  const layers = new Map<HTMLElement, number>()
  for (const [sel, px] of PARALLAX) for (const el of root.querySelectorAll<HTMLElement>(sel)) layers.set(el, px)
  const near = new Set<HTMLElement>()
  const watch = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? near.add(e.target as HTMLElement) : near.delete(e.target as HTMLElement))), { rootMargin: '25% 0px' })
  layers.forEach((px, el) => {
    el.style.setProperty('--ed-s', `${px}px`)
    el.dataset.edPar = ''
    watch.observe(el)
  })

  const chapters = [...root.querySelectorAll<HTMLElement>('section.chapter')]

  // The string down the page (Chapter II's strings): it bends with the speed of reading, and rings out.
  const NS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('class', 'ed-string')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(NS, 'path')
  svg.append(path)
  // His mark rides the reading line, a third of a turn per chapter.
  const mark = document.createElement('span')
  mark.className = 'nn-mark ed-mark'
  mark.setAttribute('aria-hidden', 'true')
  mark.style.setProperty('--mark', `url(${markUrl})`)
  root.append(svg, mark)
  let bend = 0
  let vel = 0
  let lastY = scrollY
  let ringing = 0

  let raf = 0
  const frame = () => {
    raf = 0
    const vh = innerHeight
    // The string: pulled by the scroll's speed, then a damped ring.
    const dy = scrollY - lastY
    lastY = scrollY
    vel = vel * 0.82 + -dy * 0.9 * 0.18
    bend = bend * 0.86 + Math.max(-70, Math.min(70, vel * 3)) * 0.14
    const w = Math.sin(performance.now() / 55) * Math.min(14, Math.abs(bend) * 0.25)
    const x = 0.5
    path.setAttribute('d', `M ${x} 0 Q ${(bend + w).toFixed(2)} ${vh / 2} ${x} ${vh}`)
    svg.setAttribute('viewBox', `-80 0 160 ${vh}`)
    if (Math.abs(bend) > 0.15 || Math.abs(dy) > 0) ringing = 18
    // Each chapter's colour spreads down from its top like ink as it comes in.
    let at = 0
    chapters.forEach((c, k) => {
      const r = c.getBoundingClientRect()
      if (r.top < vh * 0.5) at = k
      if (r.bottom < 0 || r.top > vh) return
      const e = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.9)))
      c.style.setProperty('--ed-e', e.toFixed(4))
      if (e >= 1) c.dataset.edInked = ''
      else delete c.dataset.edInked
    })
    mark.style.setProperty('--ed-turn', `${at * 120}deg`)
    for (const el of near) {
      const r = el.getBoundingClientRect()
      const p = (r.top + r.height / 2 - vh / 2) / vh
      el.style.setProperty('--ed-p', Math.max(-1.5, Math.min(1.5, p)).toFixed(4))
    }
    pick()
    const max = document.documentElement.scrollHeight - vh
    root.style.setProperty('--ed-read', (max > 0 ? scrollY / max : 0).toFixed(4))
    if (ringing > 0) {
      ringing--
      ask()
    }
  }
  const ask = () => (raf ||= requestAnimationFrame(frame))
  addEventListener('scroll', ask, { passive: true })
  addEventListener('resize', ask)
  ask()
  off.push(() => {
    removeEventListener('scroll', ask)
    removeEventListener('resize', ask)
    cancelAnimationFrame(raf)
    watch.disconnect()
    svg.remove()
    mark.remove()
    chapters.forEach((c) => (c.style.removeProperty('--ed-e'), delete c.dataset.edInked))
    layers.forEach((_, el) => {
      delete el.dataset.edPar
      el.style.removeProperty('--ed-p')
      el.style.removeProperty('--ed-s')
    })
  })
  return () => off.forEach((f) => f())
}
