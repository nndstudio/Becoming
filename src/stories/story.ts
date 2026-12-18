/**
 * The story page's motion, added to a page that reads whole without it (render.ts): the title arrives
 * once the type has loaded, each part rises into place once as it is reached, a gold hairline measures
 * the reading, the bar tucks away while reading down and returns on the way up, carrying the section's
 * name as a book's running head, and the films play only while in view. Reduced motion: everything in
 * place and still; the films wait for their Play button.
 */
import './story.css'

const root = document.documentElement
root.classList.add('is-live')
const still = matchMedia('(prefers-reduced-motion: reduce)')

// The title arrives once its faces are in (at most 1.6 s), so it never jumps from a fallback.
const faces = document.fonts ? Promise.all(["400 1em 'Bodoni Moda'", "italic 400 1em 'Bodoni Moda'", "400 1em 'Chipno'", "600 1em 'Space Grotesk'"].map((f) => document.fonts.load(f))) : Promise.resolve()
void Promise.race([faces, new Promise((r) => setTimeout(r, 1600))]).finally(() => root.classList.add('is-ready'))

// Each part rises once, as it comes within a little of the screen.
const reveals = [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        e.target.classList.add('is-in')
        io.unobserve(e.target)
      }
    },
    { rootMargin: '0px 0px -6% 0px' },
  )
  reveals.forEach((el) => io.observe(el))
} else reveals.forEach((el) => el.classList.add('is-in'))

// The bar, the hairline, the running head and the opening's slow parallax: one read and one write a frame.
const bar = document.querySelector<HTMLElement>('[data-bar]')
const line = document.querySelector<HTMLElement>('[data-progress]')
const run = document.querySelector<HTMLElement>('[data-run]')
const hero = document.querySelector<HTMLElement>('[data-hero]')
const body = document.querySelector<HTMLElement>('.story-body, .index')
const parts = [...document.querySelectorAll<HTMLElement>('[data-part]')]
let lastY = window.scrollY
let shown = run?.textContent ?? ''
let queued = false

function frame() {
  queued = false
  const y = window.scrollY
  const vh = window.innerHeight
  const heroEnd = hero ? hero.offsetHeight : 0
  if (line && body) {
    const top = body.getBoundingClientRect().top + y
    const span = Math.max(1, body.offsetHeight - vh * 0.6)
    line.style.transform = `scaleX(${Math.min(1, Math.max(0, (y - top + vh * 0.4) / span)).toFixed(4)})`
  }
  if (bar) {
    const down = y > lastY + 2
    const up = y < lastY - 2
    if (y < heroEnd * 0.6 || up) bar.classList.remove('is-tucked')
    else if (down && y > heroEnd) bar.classList.add('is-tucked')
    // Solid before the opening's foot (its caption, Begin and Pause, 18-64 px above its end) reaches the
    // bar's row, so they pass under the band, never under the mark or the links.
    bar.classList.toggle('is-reading', y > heroEnd - 160)
  }
  if (run && parts.length) {
    // The part whose top has passed a third of the screen is the one being read.
    let name = parts[0].dataset.part ?? ''
    for (const p of parts) if (p.getBoundingClientRect().top < vh * 0.34) name = p.dataset.part ?? name
    if (name !== shown) {
      shown = name
      const box = run.parentElement!
      box.classList.add('is-turning')
      window.setTimeout(() => {
        run.textContent = shown
        box.classList.remove('is-turning')
      }, 320)
    }
  }
  if (hero && !still.matches && y < heroEnd) hero.style.setProperty('--hy', y.toFixed(1))
  lastY = y
}
const ask = () => {
  if (queued) return
  queued = true
  requestAnimationFrame(frame)
}
addEventListener('scroll', ask, { passive: true })
addEventListener('resize', ask)
frame()

// The films: each plays while a quarter of it is in view, never with reduced motion unless asked; the
// first frame (a picture) stands until the film is playing. The file suits the frame: the 1080p one
// when the frame needs it, the 720p one on small screens or when the visitor saves data.
type Net = { saveData?: boolean }
for (const box of document.querySelectorAll<HTMLElement>('[data-clip]')) {
  const film = box.querySelector('video')!
  const toggle = box.querySelector<HTMLButtonElement>('.clip-toggle')!
  const word = toggle.querySelector('.clip-word')!
  const name = toggle.dataset.name ?? 'the film'
  let wanted = !still.matches // until the visitor presses Pause or Play: then their word stands
  const source = () => {
    const r = box.getBoundingClientRect()
    const need = Math.max(r.width * 0.5625, r.height) * Math.min(devicePixelRatio || 1, 2)
    const save = (navigator as Navigator & { connection?: Net }).connection?.saveData
    return !save && need > 900 ? film.dataset.hd! : film.dataset.sd!
  }
  const show = (playing: boolean) => {
    box.classList.toggle('is-playing', playing)
    word.textContent = playing ? 'Pause' : 'Play'
    toggle.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} the film: ${name}`)
  }
  const play = () => {
    if (!film.getAttribute('src')) film.src = source()
    film.play().catch(() => show(false))
  }
  film.addEventListener('playing', () => {
    box.classList.add('is-shown')
    show(true)
  })
  film.addEventListener('pause', () => show(false))
  toggle.hidden = false
  toggle.addEventListener('click', () => {
    wanted = film.paused
    if (wanted) play()
    else film.pause()
  })
  // Out of view it rests; back in view it plays again only if it is wanted (a film the visitor paused stays paused).
  new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting && wanted) play()
      else if (!e.isIntersecting) film.pause()
    },
    { threshold: 0.25 },
  ).observe(box)
}

// Share the story: the device's own sheet, else the link copied.
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-share]')) {
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? location.href.split('#')[0]
  const title = document.querySelector('h1')?.textContent ?? document.title
  if (!navigator.share && !navigator.clipboard) continue
  b.hidden = false
  b.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url: canonical })
      } catch {
        /* closed without sharing */
      }
      return
    }
    try {
      await navigator.clipboard.writeText(canonical)
      b.textContent = 'Link copied'
      setTimeout(() => (b.textContent = 'Share the story'), 2400)
    } catch {
      /* no permission to copy */
    }
  })
}
