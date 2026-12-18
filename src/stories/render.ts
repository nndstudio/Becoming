/**
 * The story pages, written at build time (vite.config.ts, `stories()`): his words as HTML in the page
 * itself, typeset (content/typeset.ts) and escaped, every picture placed as content/stories.ts says.
 * Pure functions of the story: no DOM and no React, so the page reads whole without JavaScript and
 * search engines see every word. src/stories/story.ts only adds the motion and the film.
 *
 * Links between the pages are relative (the story is two folders down), so the same build works on
 * becomingnn.com and in a relocatable preview (BASE=./); the pictures sit beside the page, in
 * public/stories/<slug>/.
 */
import { typeset } from '../content/typeset.ts'
import { minutesOf, wordsOf, type Clip, type Figure, type Pending, type Still, type Story } from '../content/stories.ts'

/** His two studios (content/story.ts STUDIO_URL; content/chapter-03.json, the gateway). */
const STUDIO_URL = 'https://nnart.co/'
const NNDESIGN_URL = 'https://nndesign.co/'
const GROUND = '#110d0a'

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
/** His words as shown: typeset, then escaped. */
const said = (t: string) => esc(typeset(t))
const slugOf = (t: string) =>
  t
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
const NEW_TAB = '<span class="sr-only"> (opens in a new tab)</span>'

/** How wide each kind of picture is drawn, for the browser's choice of file. */
const SIZES = {
  hero: '100vw',
  bleed: '100vw',
  wide: '(min-width: 1300px) 1240px, (min-width: 760px) 92vw, 100vw',
  side: '(min-width: 1300px) 600px, (min-width: 760px) 46vw, 100vw',
  card: '(min-width: 1000px) 56vw, 100vw',
}

/** A still in AVIF and WebP at every width, a JPEG for the rest; lazy unless it opens the page. */
function picture(st: Still, base: string, sizes: string, o: { eager?: boolean; alt?: string } = {}) {
  const set = (ext: string) => st.widths.map((w) => `${base}${st.stem}-${w}.${ext} ${w}w`).join(', ')
  const top = Math.max(...st.widths)
  const load = o.eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"'
  const focus = st.focus ? ` style="object-position: ${st.focus}"` : ''
  return (
    `<picture>` +
    `<source type="image/avif" srcset="${set('avif')}" sizes="${sizes}" />` +
    `<source type="image/webp" srcset="${set('webp')}" sizes="${sizes}" />` +
    `<img src="${base}${st.stem}-${top}.jpg" alt="${esc(o.alt ?? st.alt)}" width="${st.w}" height="${st.h}" ${load}${focus} />` +
    `</picture>`
  )
}

/** A clip: its first frame as a picture (what readers without motion, or without JavaScript, see), and the film over it, started only in view. */
function clip(c: Clip, base: string, sizes: string, o: { eager?: boolean } = {}) {
  const poster: Still = { kind: 'still', stem: `${c.stem}-poster`, widths: [960, 1920], w: 1920, h: 1080, alt: c.alt, credit: c.credit, focus: c.focus }
  const name = c.caption ?? 'the film'
  const focus = c.focus ? ` style="object-position: ${c.focus}"` : ''
  return (
    `<div class="clip" data-clip>` +
    picture(poster, base, sizes, { eager: o.eager }) +
    `<video class="clip-film" muted playsinline loop preload="none" disablepictureinpicture disableremoteplayback aria-hidden="true" tabindex="-1" data-sd="${base}${c.stem}-720.mp4" data-hd="${base}${c.stem}-1080.mp4"${focus}></video>` +
    `<button class="clip-toggle" type="button" hidden data-name="${esc(name)}" aria-label="Play the film: ${esc(name)}">` +
    `<span class="clip-icon" aria-hidden="true"></span><span class="clip-word" aria-hidden="true">Play</span></button>` +
    `</div>`
  )
}

/** A photograph still to come: its place and what it is to show (the review only; never uploaded). */
const pending = (p: Pending) =>
  `<div class="pending" role="img" aria-label="Photograph to come: ${esc(p.subject)}">` +
  `<span class="pending-k" aria-hidden="true">Photograph to come</span>` +
  `<span class="pending-s" aria-hidden="true">${esc(p.subject)}</span>` +
  `</div>`

function figure(f: Figure, base: string, extra = '') {
  const m = f.media
  const cls = ['fig', `fig--${f.layout}`, f.side ? `is-${f.side}` : '', `is-${m.kind}`, extra].filter(Boolean).join(' ')
  const sizes = extra === 'fig--close' ? SIZES.bleed : SIZES[f.layout]
  const frame = m.kind === 'still' ? picture(m, base, sizes) : m.kind === 'clip' ? clip(m, base, sizes) : pending(m)
  const cap =
    m.kind === 'pending' || !m.caption
      ? ''
      : `<figcaption><span class="cap">${said(m.caption)}</span><span class="credit">${esc(m.credit)}</span></figcaption>`
  return `<figure class="${cls}" data-reveal><div class="fig-frame">${frame}</div>${cap}</figure>`
}

/** A section's heading, with its numeral (I for the first titled section). */
const partHead = (heading: string, n: number) =>
  `<header class="part-head" data-reveal>` +
  `<p class="part-n" aria-hidden="true"><span>${ROMAN[n - 1] ?? n}</span></p>` +
  `<h2 id="h-${slugOf(heading)}">${said(heading)}</h2>` +
  `</header>`

function section(s: Story, i: number, base: string) {
  const sec = s.text.sections[i]
  const at = (k: 'head' | number) => s.figures.filter((f) => f.section === i && f.at === k).map((f) => f.figure)
  const head = sec.heading ? partHead(sec.heading, i) : ''
  let open = head
  for (const f of at('head')) {
    if (f.layout === 'side') open = `<div class="part-open is-side is-${f.side ?? 'right'}">${head}${figure(f, base)}</div>`
    else if (f.layout === 'bleed' && f.over) open = `<div class="part-open is-over">${figure(f, base)}${head}</div>`
    else if (f.layout === 'bleed') open = `${figure(f, base)}${head}`
    else open = `${head}${figure(f, base)}`
  }
  const display = new Set(s.display)
  const last = i === s.text.sections.length - 1
  const body = sec.paragraphs
    .map((p, k) => `<p${display.has(p) ? ' class="line"' : ''} data-reveal>${said(p)}</p>${at(k).map((f) => figure(f, base)).join('')}`)
    .join('')
  const signoff = last ? `<p class="signoff" data-reveal>${said(s.text.signoff)}</p>` : ''
  const label = sec.heading ? `id="${slugOf(sec.heading)}" aria-labelledby="h-${slugOf(sec.heading)}"` : `aria-label="Opening"`
  return `<section class="part${sec.heading ? '' : ' part--opening'}" ${label} data-part="${esc(typeset(sec.heading ?? s.text.title))}">${open}${body}${signoff}</section>`
}

/** Who made each picture, once each, in the order a reader meets them. */
function creditsOf(s: Story) {
  const seen = new Map<string, { caption: string; credit: string; n: number }>()
  for (const m of [s.hero, ...s.figures.map((f) => f.figure.media), ...(s.close ? [s.close.media] : [])]) {
    if (m.kind === 'pending') continue
    const c = seen.get(m.stem)
    if (c) c.n++
    else seen.set(m.stem, { caption: m.caption ?? '', credit: m.credit, n: 1 })
  }
  return [...seen.values()].map((c) => `<li>${said(c.caption)}${c.n > 1 ? ' (the opening and the close)' : ''}. ${esc(c.credit)}.</li>`).join('')
}

/** The top bar: his mark and name to the exhibition, the stories, and (on a story) its running head and the reading line. */
function bar(home: string, stories: string, run?: string) {
  return (
    (run ? `<div class="progress" aria-hidden="true"><span data-progress></span></div>` : '') +
    `<header class="bar" data-bar>` +
    `<a class="bar-home" href="${home}"><span class="mark" aria-hidden="true"></span><span class="bar-name">Niels Nielsen / BECOMING</span></a>` +
    (run ? `<p class="bar-run" aria-hidden="true"><span data-run>${esc(typeset(run))}</span></p>` : '<span></span>') +
    `<nav class="bar-nav" aria-label="BECOMING">` +
    `<a href="${stories}"${run ? '' : ' aria-current="page"'}>Stories</a>` +
    `<a href="${home}">The exhibition</a>` +
    `</nav>` +
    `</header>`
  )
}

/** The page of one story. */
export function storyBody(s: Story) {
  const t = s.text
  const base = ''
  const min = minutesOf(s)
  const sections = t.sections.map((_, i) => section(s, i, base)).join('')
  const h = s.hero
  // A film behind the title carries its credit on screen, as every film and stock picture does.
  const heroCap =
    h.kind === 'clip'
      ? `<p class="hero-cap"><span class="cap">${said(h.caption ?? '')}</span><span class="credit">${esc(h.credit)}</span></p>`
      : h.caption
        ? `<p class="hero-cap">${said(h.caption)}</p>`
        : ''
  return [
    `<a class="skip" href="#begin">Skip to the story</a>`,
    bar('../../', '../', t.title),
    `<main id="main">`,
    `<article class="story" aria-labelledby="story-title">`,
    `<header class="hero${h.kind === 'clip' ? ' is-film' : ''}" data-hero>`,
    `<div class="hero-photo">${h.kind === 'clip' ? clip(h, base, SIZES.hero, { eager: true }) : picture(h, base, SIZES.hero, { eager: true })}</div>`,
    `<div class="hero-words">`,
    `<p class="kicker"><a href="../">Stories</a><span class="dot" aria-hidden="true"></span><span>${min} min read</span></p>`,
    `<h1 class="hero-title" id="story-title">${said(t.title)}</h1>`,
    `<p class="hero-sub">${said(t.subtitle)}</p>`,
    `<p class="hero-by">${said(t.byline)}</p>`,
    `</div>`,
    heroCap,
    `<a class="hero-cue" href="#begin"><span>Begin</span></a>`,
    `</header>`,
    `<div class="story-body" id="begin" tabindex="-1">${sections}</div>`,
    s.close ? figure(s.close, base, 'fig--close') : '',
    `<footer class="end">`,
    `<span class="mark end-mark" aria-hidden="true"></span>`,
    `<dl class="end-facts">`,
    `<div><dt>Filed under</dt><dd><ul class="end-tags">${t.categories.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></dd></div>`,
    `<div><dt>Photographs and footage</dt><dd><ul class="end-credits">${creditsOf(s)}</ul></dd></div>`,
    `</dl>`,
    `<nav class="end-nav" aria-label="Continue">`,
    `<a href="../">All stories</a>`,
    `<a href="../../">The exhibition</a>`,
    `<a href="${STUDIO_URL}" target="_blank" rel="noopener noreferrer">Niels Art Studio ↗${NEW_TAB}</a>`,
    `<a href="${NNDESIGN_URL}" target="_blank" rel="noopener noreferrer">NN Design ↗${NEW_TAB}</a>`,
    `<button type="button" class="end-share" data-share hidden>Share the story</button>`,
    `</nav>`,
    `</footer>`,
    `</article>`,
    `</main>`,
  ].join('\n')
}

/** The stories, newest first: the page at /stories/. */
export function indexBody(list: Story[]) {
  const cards = list
    .map((s) => {
      const t = s.text
      return (
        `<li><article class="card" aria-labelledby="t-${t.slug}">` +
        `<div class="card-pic">${picture(s.cover, `${t.slug}/`, SIZES.card, { eager: true, alt: '' })}</div>` +
        `<div class="card-words">` +
        `<p class="kicker"><span>${esc(t.categories[0])}</span><span class="dot" aria-hidden="true"></span><span>${minutesOf(s)} min read</span></p>` +
        `<h2 id="t-${t.slug}"><a href="${t.slug}/">${said(t.title)}</a></h2>` +
        `<p class="card-sub">${said(t.subtitle)}</p>` +
        `<p class="card-by">${said(t.byline)}</p>` +
        `<p class="card-read" aria-hidden="true">Read the story</p>` +
        `</div>` +
        `</article></li>`
      )
    })
    .join('')
  return [
    `<a class="skip" href="#main">Skip to the stories</a>`,
    bar('../', './'),
    `<main id="main" class="index">`,
    `<header class="index-head"><p class="kicker">Niels Nielsen / BECOMING</p><h1>Stories</h1></header>`,
    `<ol class="cards">${cards}</ol>`,
    `</main>`,
    `<footer class="end end--index">`,
    `<nav class="end-nav" aria-label="Continue">`,
    `<a href="../">The exhibition</a>`,
    `<a href="${STUDIO_URL}" target="_blank" rel="noopener noreferrer">Niels Art Studio ↗${NEW_TAB}</a>`,
    `<a href="${NNDESIGN_URL}" target="_blank" rel="noopener noreferrer">NN Design ↗${NEW_TAB}</a>`,
    `</nav>`,
    `</footer>`,
  ].join('\n')
}

const ld = (o: unknown) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`

/** What a story's page tells browsers, search engines and shared links. Absolute addresses only on his domain. */
export function storyHead(s: Story, site?: string) {
  const t = s.text
  const head = [
    `<title>${esc(`${t.title} — Niels Nielsen · BECOMING`)}</title>`,
    `<meta name="description" content="${said(t.subtitle)}" />`,
    `<meta name="author" content="${esc(t.author)}" />`,
    `<meta name="theme-color" content="${GROUND}" />`,
    `<link rel="icon" type="image/svg+xml" href="../../favicon.svg" />`,
  ]
  if (!site) return head.join('\n    ')
  const url = `${site}/stories/${t.slug}/`
  const share = `${url}share.jpg`
  const shareAlt = `${t.title}, a story by ${t.author}, over Sedona, Arizona, at golden hour`
  head.push(
    `<link rel="canonical" href="${url}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:site_name" content="BECOMING" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${said(t.title)}" />`,
    `<meta property="og:description" content="${said(t.subtitle)}" />`,
    `<meta property="og:image" content="${share}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(shareAlt)}" />`,
    `<meta property="article:author" content="${site}/" />`,
    `<meta property="article:section" content="${esc(t.categories[0])}" />`,
    ...t.categories.map((c) => `<meta property="article:tag" content="${esc(c)}" />`),
    ...(s.published ? [`<meta property="article:published_time" content="${s.published}" />`] : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${said(t.title)}" />`,
    `<meta name="twitter:description" content="${said(t.subtitle)}" />`,
    `<meta name="twitter:image" content="${share}" />`,
    `<meta name="twitter:image:alt" content="${esc(shareAlt)}" />`,
    ld({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      '@id': `${url}#story`,
      url,
      mainEntityOfPage: url,
      headline: t.title,
      alternativeHeadline: t.subtitle,
      description: t.subtitle,
      author: { '@type': 'Person', '@id': `${site}/#niels`, name: t.author, url: `${site}/` },
      publisher: { '@id': `${site}/#niels` },
      isPartOf: { '@id': `${site}/#website` },
      image: [share, `${url}${s.cover.stem}-${Math.max(...s.cover.widths)}.jpg`],
      articleSection: t.categories,
      keywords: t.categories.join(', '),
      wordCount: wordsOf(s),
      timeRequired: `PT${minutesOf(s)}M`,
      inLanguage: 'en',
      ...(s.published ? { datePublished: s.published } : {}),
    }),
  )
  return head.join('\n    ')
}

/** The stories page's head. */
export function indexHead(list: Story[], site?: string) {
  const d = `Stories by Niels Nielsen, artist, musician and designer: ${list.map((s) => s.text.title).join(', ')}.`
  const head = [
    `<title>Stories — Niels Nielsen · BECOMING</title>`,
    `<meta name="description" content="${said(d)}" />`,
    `<meta name="author" content="Niels Nielsen" />`,
    `<meta name="theme-color" content="${GROUND}" />`,
    `<link rel="icon" type="image/svg+xml" href="../favicon.svg" />`,
  ]
  if (!site) return head.join('\n    ')
  const url = `${site}/stories/`
  const first = list[0]
  const share = `${site}/stories/${first.text.slug}/share.jpg`
  head.push(
    `<link rel="canonical" href="${url}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="BECOMING" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="Stories by Niels Nielsen" />`,
    `<meta property="og:description" content="${said(d)}" />`,
    `<meta property="og:image" content="${share}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="Stories by Niels Nielsen" />`,
    `<meta name="twitter:description" content="${said(d)}" />`,
    `<meta name="twitter:image" content="${share}" />`,
    ld({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${url}#stories`,
      url,
      name: 'Stories',
      description: d,
      inLanguage: 'en',
      isPartOf: { '@id': `${site}/#website` },
      author: { '@id': `${site}/#niels` },
      hasPart: list.map((s) => ({ '@type': 'BlogPosting', '@id': `${site}/stories/${s.text.slug}/#story`, headline: s.text.title, url: `${site}/stories/${s.text.slug}/` })),
    }),
  )
  return head.join('\n    ')
}
