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
import { spokenText } from './content/narration'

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
  '.env-credit',
  '.story-copy > *',
  '.story-second > *',
  '.ch3-head > *',
  '.dz-card',
  '.dz-exhibit',
  '.fth-head > *',
  '.ch5-head > *',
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
        if (img) img.decoding = 'async'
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

  // Reading (the artist, 2026-12-11: "way more organized and using parallax scroll … to scroll through story text more elegantly"):
  // every scene's passages in one centred column; the passage at the centre of the screen is in focus, the others
  // fade and drift behind it. Beside a scene with works, a rail: its name and a tick per passage on one side, the
  // passage's number on the other.
  type Reader = { a: HTMLElement; items: HTMLElement[]; title: string; ticks: HTMLElement[]; num?: HTMLElement; k: number }
  const readers: Reader[] = []
  for (const a of root.querySelectorAll<HTMLElement>('.env, .fth, .brk, .dz')) {
    const items = [...a.querySelectorAll<HTMLElement>(':scope > .passage, :scope > .fth-passage, :scope > .brk-passage, :scope > .brk-scripture, :scope > .dz-passage')]
    if (!items.length) continue
    // A short statement crosses the page as one line (x); scripture and longer statements stand centred (c); the rest are passages (p).
    // Each enters from the side opposite the one before (--ed-dir).
    items.forEach((c, k) => {
      const len = (c.textContent || '').trim().length
      const scripture = c.matches('.fth-scripture, .brk-scripture')
      c.dataset.edRead = !scripture && len <= 60 ? 'x' : scripture || c.matches('.env-line, .is-alone') || len < 90 ? 'c' : 'p'
      c.style.setProperty('--ed-dir', k % 2 ? '-1' : '1')
    })
    const head = a.querySelector<HTMLElement>(':scope > header')
    // The rail's label: the scene's own (data-ed-label: Chapter VI's numerals), else its eyeline or name.
    const label = head?.dataset.edLabel ?? head?.querySelector('.eyeline, .fth-title')?.textContent?.trim() ?? ''
    const title = head?.querySelector('.env-title, .brk-title, .fth-heading')?.textContent?.trim() ?? ''
    const r: Reader = { a, items, title, ticks: [], k: -1 }
    if (a.dataset.edSpread !== undefined && head) {
      const rail = document.createElement('div')
      rail.className = 'ed-rail'
      rail.setAttribute('aria-hidden', 'true')
      const l = document.createElement('div')
      l.className = 'ed-rail-l'
      const lp = document.createElement('p')
      lp.className = 'ed-rail-label'
      lp.textContent = label
      const tp = document.createElement('p')
      tp.className = 'ed-rail-title'
      tp.textContent = title
      const ol = document.createElement('ol')
      ol.className = 'ed-rail-ticks'
      r.ticks = items.map(() => ol.appendChild(document.createElement('li')))
      l.append(lp, tp, ol)
      const rr = document.createElement('div')
      rr.className = 'ed-rail-r'
      r.num = document.createElement('span')
      r.num.className = 'ed-rail-k'
      const n = document.createElement('span')
      n.className = 'ed-rail-n'
      n.textContent = `/ ${String(items.length).padStart(2, '0')}`
      rr.append(r.num, n)
      rail.append(l, rr)
      head.after(rail)
      off.push(() => rail.remove())
    }
    readers.push(r)
  }
  off.push(() =>
    readers.forEach((r) =>
      r.items.forEach((c) => {
        delete c.dataset.edRead
        delete c.dataset.edNow
        c.style.removeProperty('--ed-f')
        c.style.removeProperty('--ed-q')
        c.style.removeProperty('--ed-x')
        c.style.removeProperty('--ed-t')
        c.style.removeProperty('--ed-dir')
      }),
    ),
  )
  // Where the reader is, for the guide (App listens for 'ed-where').
  let where = ''
  const tell = (vh: number) => {
    const sec = [...root.querySelectorAll<HTMLElement>('section.chapter')].find((c) => {
      const b = c.getBoundingClientRect()
      return b.top <= vh / 2 && b.bottom > vh / 2
    })
    if (!sec) return
    const r = readers.find((x) => {
      const b = x.a.getBoundingClientRect()
      return b.top <= vh / 2 && b.bottom > vh / 2
    })
    const detail = { chapter: sec.dataset.chapter ?? '', place: r?.title || undefined, k: r && r.k >= 0 ? r.k : undefined, n: r?.items.length }
    const key = JSON.stringify(detail)
    if (key === where) return
    where = key
    // The passage being read, for the narrator.
    const text = r && r.k >= 0 ? spokenText(r.items[r.k]) : null
    root.dispatchEvent(new CustomEvent('ed-where', { detail: { ...detail, text } }))
  }

  // Memory (phones reload a page that holds too much): only the scenes near the screen keep their works drawn.
  const nearSpread = new IntersectionObserver(
    (es) => es.forEach((e) => (e.target as HTMLElement).toggleAttribute('data-ed-near', e.isIntersecting)),
    { rootMargin: '120% 0px' },
  )
  root.querySelectorAll<HTMLElement>('[data-ed-spread]').forEach((a) => nearSpread.observe(a))
  off.push(() => {
    nearSpread.disconnect()
    root.querySelectorAll('[data-ed-near]').forEach((a) => a.removeAttribute('data-ed-near'))
  })

  // Chapter VI's lamps (the artist, 2026-12-18: "background is a video not an image"): the film plays behind its words
  // while its spread is on screen, silent and looping, the file to suit the screen as on the stage (1080p where the
  // frame needs more than 900 pixels, never when saving data); with reduced motion it is its poster, the approved
  // frame. A copy of a video is not muted by its markup (React sets the property), so it is muted here.
  const films = [...root.querySelectorAll<HTMLVideoElement>('.ed-panel-art video')]
  for (const v of films) {
    v.muted = true
    v.defaultMuted = true
    v.loop = true
    v.playsInline = true
  }
  if (films.length && motion) {
    const save = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    const hd = !save && Math.max(innerWidth * 0.5625, innerHeight) * Math.min(devicePixelRatio || 1, 2) > 900
    const onScreen = new Set<HTMLVideoElement>()
    const run = (v: HTMLVideoElement) => {
      if (onScreen.has(v) && !document.hidden) {
        if (!v.getAttribute('src')) v.src = (hd ? v.dataset.hd : v.dataset.sd) ?? ''
        if (v.paused) void v.play().catch(() => undefined)
      } else if (!v.paused) v.pause()
    }
    const io = new IntersectionObserver((es) =>
      es.forEach((e) => {
        const v = e.target as HTMLVideoElement
        if (e.isIntersecting) onScreen.add(v)
        else onScreen.delete(v)
        run(v)
      }),
    )
    films.forEach((v) => io.observe(v))
    const vis = () => films.forEach(run)
    document.addEventListener('visibilitychange', vis)
    off.push(() => {
      io.disconnect()
      document.removeEventListener('visibilitychange', vis)
      films.forEach((v) => {
        v.pause()
        v.removeAttribute('src')
        v.load()
      })
    })
  }

  // A spread with several works shows the one its passages have reached (with reduced motion too: it changes, it does not move).
  const multi = [...root.querySelectorAll<HTMLElement>('[data-ed-art]')].filter((a) => Number(a.dataset.edArt) > 1)
  const spreads = [...root.querySelectorAll<HTMLElement>('[data-ed-spread]')]
  const pick = () => {
    const vh = innerHeight
    // The work stands bright under the scene's title, and steps back as the passages come over it; it drifts and
    // settles slowly as the scene is read (--ed-prog).
    for (const a of spreads) {
      const r = a.getBoundingClientRect()
      if (r.bottom < 0 || r.top > vh) continue
      // A spread with no title (Chapter VI's opening) has words from its top: it steps back as it comes in.
      const from = a.hasAttribute('data-ed-untitled') ? vh : 0
      a.style.setProperty('--ed-dim', Math.max(0, Math.min(1, (from - r.top) / (vh * 0.55))).toFixed(3))
      a.style.setProperty('--ed-prog', Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - vh))).toFixed(4))
    }
    // The passage at the centre is in focus (--ed-f 0), the others fade with their distance from it (--ed-q signed).
    const narrow = innerWidth < 900
    for (const rd of readers) {
      const b = rd.a.getBoundingClientRect()
      if (b.bottom < -vh || b.top > vh * 2) continue
      let best = -1
      let bd = Infinity
      rd.items.forEach((c, k) => {
        const e = c.getBoundingClientRect()
        if (e.bottom < -vh * 0.5 || e.top > vh * 1.5) {
          // Far from the screen: no transform at all (nothing to hold in memory).
          if (c.style.getPropertyValue('--ed-q')) for (const v of ['--ed-q', '--ed-f', '--ed-x', '--ed-t']) c.style.removeProperty(v)
          return
        }
        const mid = e.top + e.height / 2
        // A passage holds still in the middle of the screen while it is read (the still zone grows with a tall
        // passage, so it stays put as it crosses the centre); before and after, it glides in and out from the side.
        const d = mid - vh / 2
        const still = Math.max(vh * (narrow ? 0.24 : 0.12), e.height / 2 - vh * (narrow ? 0.38 : 0.3))
        const q = Math.abs(d) <= still ? 0 : (d - Math.sign(d) * still) / vh
        if (c.dataset.edRead === 'x') {
          // A line across the page: centred as it passes the middle, wider than the page, so it travels its whole length.
          c.style.setProperty('--ed-x', Math.max(-1, Math.min(1, d / (vh * 0.55))).toFixed(4))
          c.style.setProperty('--ed-t', `${Math.max(0, e.width - innerWidth * 0.84).toFixed(0)}px`)
        }
        c.style.setProperty('--ed-q', Math.max(-1.5, Math.min(1.5, q)).toFixed(4))
        c.style.setProperty('--ed-f', Math.min(1, Math.abs(q) * 2.4).toFixed(4))
        if (Math.abs(d) < bd && e.bottom > 0 && e.top < vh) {
          bd = Math.abs(d)
          best = k
        }
      })
      if (best >= 0 && best !== rd.k) {
        if (rd.k >= 0) delete rd.items[rd.k].dataset.edNow
        rd.k = best
        if (best >= 0) rd.items[best].dataset.edNow = ''
        rd.ticks.forEach((t, k) => {
          delete t.dataset.on
          delete t.dataset.past
          if (k === best) t.dataset.on = ''
          else if (k < best) t.dataset.past = ''
        })
        // A line crossing the page passes over the rails: they step back while it does.
        rd.a.toggleAttribute('data-ed-wide', rd.items[best]?.dataset.edRead === 'x')
        if (rd.num) rd.num.textContent = String(Math.max(0, best) + 1).padStart(2, '0')
      }
    }
    tell(vh)
    for (const a of multi) {
      const r = a.getBoundingClientRect()
      if (r.bottom < 0 || r.top > vh) continue
      const n = Number(a.dataset.edArt)
      const figs = [...a.querySelectorAll<HTMLElement>('.ed-panel-art > figure')]
      // A work may say from which passage it stands (data-ed-from: Chapter VI's close); else the scene is shared evenly.
      const rd = figs.some((f) => f.dataset.edFrom) ? readers.find((x) => x.a === a) : undefined
      const k = rd ? figs.reduce((m, f, i) => (Number(f.dataset.edFrom ?? 0) <= Math.max(0, rd.k) ? i : m), 0) : Math.min(n - 1, Math.floor(Math.max(0, (vh * 0.5 - r.top) / r.height) * n))
      figs.forEach((f) => (Number(f.dataset.k) === k ? (f.dataset.shown = '') : delete f.dataset.shown))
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
