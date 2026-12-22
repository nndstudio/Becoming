import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { ROOM_LINES, ROOM_MUSIC, ROOM_WORDS } from './src/content/meditation.ts'

/** Every work the site shows, read from the content files: its file, size and description (its alt text). */
function works() {
  const src = ['src/content/collection.ts', 'src/content/story.ts'].map((f) => readFileSync(f, 'utf8')).join('\n')
  const out = new Map<string, { file: string; alt: string; w?: number; h?: number; signed?: string }>()
  // Works held back from the site (HELD_BACK in story.ts) are not offered to search engines either.
  const held = new Set([...(/HELD_BACK[^=]*= \[([^\]]*)\]/.exec(src)?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]))
  for (const m of src.matchAll(/\b(\w+): \{ id: '\w+', file: '([^']+)'(?:, width: (\d+), height: (\d+))?[^\n]*?alt: "([^"]+)"([^\n]*)/g)) {
    if (held.has(m[1])) continue
    const signed = /signed: '([^']+)'/.exec(m[6])?.[1]
    out.set(m[2], { file: m[2], alt: m[5], w: m[3] ? +m[3] : undefined, h: m[4] ? +m[4] : undefined, signed })
  }
  for (const m of src.matchAll(/file: '([^']+)'(?:, width: (\d+), height: (\d+))?[^\n]*?alt: "([^"]+)"([^\n]*)/g)) {
    if (out.has(m[1]) || [...held].some((id) => src.includes(`${id}: { id: '${id}', file: '${m[1]}'`))) continue
    const signed = /signed: '([^']+)'/.exec(m[5])?.[1]
    out.set(m[1], { file: m[1], alt: m[4], w: m[2] ? +m[2] : undefined, h: m[3] ? +m[3] : undefined, signed })
  }
  for (const m of src.matchAll(/file: '([^']+)',\s*\n(?:.*\n){0,6}?\s*alt:\s*['"`](.+?)['"`],/g)) if (!out.has(m[1])) out.set(m[1], { file: m[1], alt: m[2] })
  return [...out.values()]
}
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * On its own domain (VITE_SITE_URL, e.g. https://becomingnn.com) the page
 * carries what search engines and shared links read (the artist, 2026-12-11:
 * "make sure the site is searchable on google"): its canonical address, a
 * share card (his mark), structured data (the site, the artist with his two
 * studios, and every work with its description and maker), robots.txt and a
 * sitemap listing every image.
 */
function shareCard(): Plugin {
  const site = process.env.VITE_SITE_URL?.replace(/\/$/, '')
  return {
    name: 'share-card',
    transformIndexHtml(html, ctx) {
      // the site's own page; the meditation room carries its own tags (roomPage(), below)
      if (!site || ctx.path !== '/index.html') return html
      const d = 'BECOMING is the interactive autobiography of Niels Nielsen, artist, musician and designer. A life told through art, sound and faith.'
      const niels = { '@id': `${site}/#niels` }
      const ld = {
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebSite', '@id': `${site}/#website`, url: `${site}/`, name: 'BECOMING', description: d, inLanguage: 'en', author: niels, publisher: niels },
          { '@type': 'Person', '@id': `${site}/#niels`, name: 'Niels Nielsen', jobTitle: ['Artist', 'Musician', 'Designer'], url: `${site}/`, sameAs: ['https://nnart.co/', 'https://nndesign.co/'] },
          { '@type': 'CreativeWork', '@id': `${site}/#becoming`, name: 'BECOMING', headline: 'BECOMING: an interactive autobiography', description: d, author: niels, creator: niels, inLanguage: 'en', image: `${site}/share-card-seal.png`, url: `${site}/` },
          // Chapter VI, his story (the artist, 2026-12-18), at its own address (storyAddress(), below).
          {
            '@type': 'Article',
            '@id': `${site}/#life`,
            headline: STORY.title,
            description: STORY.subtitle,
            author: niels,
            inLanguage: 'en',
            image: `${site}/stories/${STORY.slug}/share-seal.jpg`,
            url: `${site}/stories/${STORY.slug}/`,
            isPartOf: { '@id': `${site}/#becoming` },
          },
          {
            '@type': 'ImageGallery',
            '@id': `${site}/#collection`,
            name: 'Still becoming: works by Niels Nielsen',
            url: `${site}/#gallery`,
            isPartOf: { '@id': `${site}/#becoming` },
            image: works().map((w) => ({
              '@type': 'ImageObject',
              contentUrl: `${site}/artwork/${w.file}`,
              description: w.alt,
              ...(w.w ? { width: w.w, height: w.h } : {}),
              creator: w.signed ? { '@type': 'Person', name: w.signed.replace(/,.*$/, '') } : niels,
              creditText: w.signed ? `Signed ${w.signed}` : 'Niels Nielsen',
              copyrightNotice: w.signed ? undefined : 'Niels Nielsen',
            })),
          },
        ],
      }
      const tags = [
        `<link rel="canonical" href="${site}/" />`,
        `<meta name="robots" content="index, follow, max-image-preview:large" />`,
        `<meta property="og:type" content="website" />`,
        `<meta property="og:site_name" content="BECOMING" />`,
        `<meta property="og:locale" content="en_US" />`,
        `<meta property="og:url" content="${site}/" />`,
        `<meta property="og:title" content="BECOMING: Niels Nielsen, artist, musician and designer" />`,
        `<meta property="og:description" content="${esc(d)}" />`,
        // The artist's mark, not the artwork (the artist, 2026-12-11: "use my logo not the poster art").
        `<meta property="og:image" content="${site}/share-card-seal.png" />`,
        `<meta property="og:image:width" content="1200" />`,
        `<meta property="og:image:height" content="630" />`,
        `<meta property="og:image:alt" content="The mark of Niels Nielsen, glowing gold on black" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="BECOMING: Niels Nielsen, artist, musician and designer" />`,
        `<meta name="twitter:description" content="${esc(d)}" />`,
        `<meta name="twitter:image" content="${site}/share-card-seal.png" />`,
        `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
      ]
      return html.replace('</head>', `    ${tags.join('\n    ')}\n  </head>`)
    },
    generateBundle() {
      if (!site) return
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n` })
      const day = new Date().toISOString().slice(0, 10)
      const imgs = works()
        .map((w) => `    <image:image><image:loc>${esc(`${site}/artwork/${w.file}`)}</image:loc></image:image>`)
        .join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n  <url>\n    <loc>${site}/</loc>\n    <lastmod>${day}</lastmod>\n${imgs}\n  </url>\n  <url>\n    <loc>${site}/meditation/</loc>\n    <lastmod>${day}</lastmod>\n  </url>\n</urlset>\n`,
      })
    },
  }
}

/**
 * The twelve stories in the page's plain text (the noscript in index.html), whole and in his own words, for whatever
 * reads the page without running it (the artist, 2026-12-22: "make sure the site is also seo friendly"). The words come
 * from content/page-words.json, which docs/qa/page-words.mjs writes from the stories' own data.
 */
function pageWords(): Plugin {
  return {
    name: 'page-words',
    transformIndexHtml(html) {
      if (!html.includes('<!--stories-->')) return html
      const stories = JSON.parse(readFileSync(new URL('./src/content/page-words.json', import.meta.url), 'utf8')) as { name: string; words: { h?: string; p?: string }[] }[]
      const text = stories.map((s) => `<h2>${esc(s.name)}</h2>${s.words.map((w) => (w.h ? `<h3>${esc(w.h)}</h3>` : `<p>${esc(w.p!)}</p>`)).join('')}`)
      return html.replace('<!--stories-->', () => text.join('\n        '))
    },
  }
}

/** His story, Chapter VI (content/chapter-06.ts): its words, as he wrote them. */
const STORY = JSON.parse(readFileSync(new URL('./src/content/stories/the-life-i-am-still-becoming.json', import.meta.url), 'utf8')) as { slug: string; title: string; subtitle: string; byline: string }

/**
 * The story's own address (the artist approved, 2026-12-18: the separate story page goes and its address
 * opens the chapter in the site): /stories/the-life-i-am-still-becoming/ is a small page that gives links
 * the story's title, words and share picture (Open Graph, Twitter; public/stories/<slug>/share-seal.jpg) and
 * opens Chapter VI at once (/#life). /stories/ opens it too. Without JavaScript it shows the title and a link.
 */
function storyAddress(): Plugin {
  const site = process.env.VITE_SITE_URL?.replace(/\/$/, '')
  const page = (up: string, path: string) => {
    const url = site ? `${site}/${path}` : ''
    const img = site ? `${site}/stories/${STORY.slug}/share-seal.jpg` : ''
    const tags = site
      ? [
          `<link rel="canonical" href="${url}" />`,
          `<meta property="og:type" content="article" />`,
          `<meta property="og:site_name" content="BECOMING" />`,
          `<meta property="og:locale" content="en_US" />`,
          `<meta property="og:url" content="${url}" />`,
          `<meta property="og:title" content="${esc(STORY.title)}" />`,
          `<meta property="og:description" content="${esc(STORY.subtitle)}" />`,
          `<meta property="og:image" content="${img}" />`,
          `<meta property="og:image:width" content="1200" />`,
          `<meta property="og:image:height" content="630" />`,
          `<meta property="og:image:alt" content="${esc(`${STORY.title}, Chapter VI of BECOMING by Niels Nielsen, over Sedona, Arizona, at golden hour`)}" />`,
          `<meta property="article:author" content="Niels Nielsen" />`,
          `<meta name="twitter:card" content="summary_large_image" />`,
          `<meta name="twitter:title" content="${esc(STORY.title)}" />`,
          `<meta name="twitter:description" content="${esc(STORY.subtitle)}" />`,
          `<meta name="twitter:image" content="${img}" />`,
        ]
      : []
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(STORY.title)} · BECOMING — Niels Nielsen</title>
    <meta name="description" content="${esc(STORY.subtitle)}" />
    <meta name="author" content="Niels Nielsen" />
    <meta name="theme-color" content="#110d0a" />
    ${tags.join('\n    ')}
    <script>location.replace('${up}#life')</script>
    <style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#110d0a;color:#efe4d2;font:17px/1.5 Georgia,serif}main{max-width:34rem;padding:8vh 7vw}p{opacity:.86}a{color:#d9895b}</style>
  </head>
  <body>
    <main>
      <p>Chapter VI · BECOMING</p>
      <h1>${esc(STORY.title)}</h1>
      <p>${esc(STORY.subtitle)}</p>
      <p>${esc(STORY.byline)}</p>
      <p><a href="${up}#life">Read it in BECOMING</a></p>
    </main>
  </body>
</html>
`
  }
  return {
    name: 'story-address',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: `stories/${STORY.slug}/index.html`, source: page('../../', `stories/${STORY.slug}/`) })
      this.emitFile({ type: 'asset', fileName: 'stories/index.html', source: page('../', 'stories/') })
    },
  }
}

/**
 * The meditation room's page (the artist, 2026-12-18; meditation/index.html, src/meditation/): on its own domain it
 * carries its own canonical address and share card (his words, and a picture of the room's door,
 * public/meditation/share-seal.jpg), so a shared link shows the room. The build also checks that the room's music
 * (content/meditation.ts) still matches the site's manifest: the same songs, credited the same, at the same gain.
 */
function roomPage(): Plugin {
  const site = process.env.VITE_SITE_URL?.replace(/\/$/, '')
  return {
    name: 'meditation-room',
    buildStart() {
      const manifest = readFileSync('src/content/manifest.ts', 'utf8')
      for (const m of ROOM_MUSIC) {
        const record = `GUEST({ file: '${m.file}', title: '${m.title}', artist: '${m.artist}', gain: ${m.gain},`
        if (!manifest.includes(record)) throw new Error(`The meditation room's music no longer matches the manifest: ${m.artist}, ${m.title} (content/meditation.ts)`)
      }
    },
    transformIndexHtml(html, ctx) {
      if (!site || ctx.path !== '/meditation/index.html') return html
      const url = `${site}/meditation/`
      const img = `${site}/meditation/share-seal.jpg`
      // what the picture shows (docs/qa/room-share.cjs): his first line over the room's door at night
      const alt = esc(`“${ROOM_LINES[0]}” over the door of the meditation room: the flower of life drawn in gold light on a dark blue, living mist`)
      const tags = [
        `<link rel="canonical" href="${url}" />`,
        `<meta name="robots" content="index, follow, max-image-preview:large" />`,
        `<meta property="og:type" content="website" />`,
        `<meta property="og:site_name" content="BECOMING" />`,
        `<meta property="og:locale" content="en_US" />`,
        `<meta property="og:url" content="${url}" />`,
        `<meta property="og:title" content="The meditation room" />`,
        `<meta property="og:description" content="${esc(ROOM_WORDS)}" />`,
        `<meta property="og:image" content="${img}" />`,
        `<meta property="og:image:width" content="1200" />`,
        `<meta property="og:image:height" content="630" />`,
        `<meta property="og:image:alt" content="${alt}" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="The meditation room" />`,
        `<meta name="twitter:description" content="${esc(ROOM_WORDS)}" />`,
        `<meta name="twitter:image" content="${img}" />`,
        `<meta name="twitter:image:alt" content="${alt}" />`,
      ]
      return html.replace('</head>', `    ${tags.join('\n    ')}\n  </head>`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // BASE=./ builds a relocatable bundle (static hosts, previews, sub-paths).
  base: process.env.BASE ?? '/',
  plugins: [react(), pageWords(), shareCard(), storyAddress(), roomPage()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    // two pages: the site, and the meditation room at /meditation/
    rolldownOptions: {
      input: {
        index: fileURLToPath(new URL('./index.html', import.meta.url)),
        meditation: fileURLToPath(new URL('./meditation/index.html', import.meta.url)),
      },
    },
  },
})
