import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

import { readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { pendingOf, problemsOf, STORIES } from './src/content/stories.ts'
import { indexBody, indexHead, storyBody, storyHead } from './src/stories/render.ts'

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
  let root = process.cwd()
  return {
    name: 'share-card',
    configResolved(c) {
      root = c.root
    },
    transformIndexHtml(html, ctx) {
      // The exhibition's page only: the stories write their own (stories(), below).
      if (!site || relative(root, ctx.filename) !== 'index.html') return html
      const d = 'BECOMING is the interactive autobiography of Niels Nielsen, artist, musician and designer. A life told through art, sound and faith.'
      const niels = { '@id': `${site}/#niels` }
      const ld = {
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebSite', '@id': `${site}/#website`, url: `${site}/`, name: 'BECOMING', description: d, inLanguage: 'en', author: niels, publisher: niels },
          { '@type': 'Person', '@id': `${site}/#niels`, name: 'Niels Nielsen', jobTitle: ['Artist', 'Musician', 'Designer'], url: `${site}/`, sameAs: ['https://nnart.co/', 'https://nndesign.co/'] },
          { '@type': 'CreativeWork', '@id': `${site}/#becoming`, name: 'BECOMING', headline: 'BECOMING: an interactive autobiography', description: d, author: niels, creator: niels, inLanguage: 'en', image: `${site}/share-card.png`, url: `${site}/` },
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
        `<meta property="og:image" content="${site}/share-card.png" />`,
        `<meta property="og:image:width" content="1200" />`,
        `<meta property="og:image:height" content="630" />`,
        `<meta property="og:image:alt" content="The mark of Niels Nielsen, glowing gold on black" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="BECOMING: Niels Nielsen, artist, musician and designer" />`,
        `<meta name="twitter:description" content="${esc(d)}" />`,
        `<meta name="twitter:image" content="${site}/share-card.png" />`,
        `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
      ]
      return html.replace('</head>', `    ${tags.join('\n    ')}\n  </head>`)
    },
    generateBundle() {
      if (!site) return
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n` })
      const imgs = works()
        .map((w) => `    <image:image><image:loc>${esc(`${site}/artwork/${w.file}`)}</image:loc></image:image>`)
        .join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n  <url>\n    <loc>${site}/</loc>\n    <changefreq>weekly</changefreq>\n${imgs}\n  </url>\n${storyUrls(site)}</urlset>\n`,
      })
    },
  }
}

/** The stories in the sitemap: the stories page, then each story with its pictures. */
function storyUrls(site: string) {
  const at = (s: (typeof STORIES)[number]) => `${site}/stories/${s.text.slug}/`
  const images = (s: (typeof STORIES)[number]) =>
    [
      `${s.cover.stem}-${Math.max(...s.cover.widths)}.jpg`,
      ...[s.hero, ...s.figures.map((f) => f.figure.media)].flatMap((m) => (m.kind === 'clip' ? [`${m.stem}-poster-1920.jpg`] : [])),
    ]
      .map((f) => `    <image:image><image:loc>${esc(at(s) + f)}</image:loc></image:image>\n`)
      .join('')
  return (
    `  <url>\n    <loc>${site}/stories/</loc>\n  </url>\n` +
    STORIES.map((s) => `  <url>\n    <loc>${esc(at(s))}</loc>\n${s.published ? `    <lastmod>${s.published}</lastmod>\n` : ''}${images(s)}  </url>\n`).join('')
  )
}

/**
 * The stories (the artist, 2026-12-18, content/stories.ts): /stories/ and a page per story, each
 * written here from his words (src/stories/render.ts) into its HTML entry (stories/…/index.html) after
 * Vite has read it, so the pictures' addresses beside the page are left as written. A build for his
 * domain refuses a story with a photograph still to come.
 */
function stories(): Plugin {
  const site = process.env.VITE_SITE_URL?.replace(/\/$/, '')
  let root = process.cwd()
  return {
    name: 'stories',
    configResolved(c) {
      root = c.root
    },
    buildStart() {
      const problems = STORIES.flatMap((s) => problemsOf(s).map((p) => `${s.text.title}: ${p}`))
      if (problems.length) this.error(`The stories are not as written:\n  ${problems.join('\n  ')}`)
      const pending = STORIES.flatMap((s) => pendingOf(s).map((p) => `${s.text.title}: ${p}`))
      if (site && pending.length) this.error(`A story still has photographs to come, so it is not built for ${site}:\n  ${pending.join('\n  ')}`)
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const page = relative(root, ctx.filename).replace(/\\/g, '/')
        if (page === 'stories/index.html') return html.replace('<!--story-head-->', indexHead(STORIES, site)).replace('<!--story-body-->', indexBody(STORIES))
        const story = STORIES.find((s) => page === `stories/${s.text.slug}/index.html`)
        if (!story) return html
        return html.replace('<!--story-head-->', storyHead(story, site)).replace('<!--story-body-->', storyBody(story))
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // BASE=./ builds a relocatable bundle (static hosts, previews, sub-paths).
  base: process.env.BASE ?? '/',
  plugins: [react(), shareCard(), stories()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    // The exhibition, the stories page and a page per story.
    rolldownOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        stories: resolve(import.meta.dirname, 'stories/index.html'),
        ...Object.fromEntries(STORIES.map((s) => [`story-${s.text.slug}`, resolve(import.meta.dirname, `stories/${s.text.slug}/index.html`)])),
      },
    },
  },
})
