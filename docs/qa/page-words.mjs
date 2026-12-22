// The twelve stories' own words for the page's plain text (index.html's noscript, vite.config.ts), read from the data the
// pages are made of (src/ed/tales.ts), so that what does not run scripts reads what a visitor reads. After a change of words:
//
//   node docs/qa/page-words.mjs     writes src/content/page-words.json
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'

globalThis.window ??= globalThis
const root = new URL('../../', import.meta.url).pathname
const vite = await createServer({ configFile: false, root, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } })
const { taleOf } = await vite.ssrLoadModule('/src/ed/tales.ts')
const { STORIES } = await vite.ssrLoadModule('/src/ed/stories.ts')
const { CHAPTER_IV } = await vite.ssrLoadModule('/src/content/faith.ts')
const out = STORIES.map((s) => {
  // I believe has its own page (Story.tsx) and its own data
  if (s.id === 'believe')
    return { id: s.id, name: s.name, words: [CHAPTER_IV.subtitle, CHAPTER_IV.intro].flat().filter(Boolean).map((p) => ({ p })).concat(CHAPTER_IV.sections.flatMap((x) => [...(x.heading ?? x.title ? [{ h: x.heading ?? x.title }] : []), ...x.paragraphs.map((p) => ({ p }))])) }
  const t = taleOf(s.id)
  const words = [t.title.sub, t.title.lead].filter(Boolean).map((p) => ({ p }))
  const block = (b) => {
    if (b.paras) for (const p of b.paras) words.push({ p })
    if (b.cite) words.push({ p: b.cite })
  }
  t.intro.forEach(block)
  for (const x of t.sections) {
    const h = x.heading ?? x.sig?.join(' ') ?? x.kick
    if (h) words.push({ h })
    if (x.after) words.push({ p: x.after })
    if (x.lead) words.push({ p: x.lead })
    x.blocks.forEach(block)
  }
  return { id: s.id, name: s.name, words }
})
await vite.close()
writeFileSync(`${root}src/content/page-words.json`, JSON.stringify(out, null, 1) + '\n')
for (const s of out) console.log(s.id, s.name, s.words.length, s.words.map((w) => w.p ?? w.h).join(' ').length)
