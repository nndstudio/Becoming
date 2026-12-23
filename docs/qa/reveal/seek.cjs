// node docs/qa/reveal/seek.cjs <place> <out dir> [scale] [extra query] [width height]
//
// His logo's reveal (src/mark/Reveal.tsx), checked in Chromium on the places page (index.html here; the dev server
// running: npx vite --port 5199 --strictPort --host 127.0.0.1, or SITE=<its address>). Places: curtain, bar, seal,
// card, ed; extra query, e.g. '&mark=2' for logo 2, '&phone' for the edition's phone bar, '&black' for the edition's
// bar over a black story (his gold), '&ink' for the bar and the card in the place's ink (places.tsx).
//   1. the drawing paused at set moments (seconds since it began), one picture each: <place>-<t>.png;
//   2. its end and three seconds later, the lights hidden: <place>-end.png, <place>-end3.png;
//   3. the logo standing in the same layout (the page before its drawing, the waiting logo shown): <place>-still.png;
//   4. the reduced-motion page, the lights hidden: <place>-reduced.png (the opening hides its line there, so its
//      logo stands half a pixel higher: compare it by eye).
// Then: python3 -I docs/qa/reveal/compare.py <out dir> <place...> (the end must equal the still, pixel for pixel), and
// python3 -I docs/qa/reveal/sheet.py <out dir> <place> <columns> <sheet.png> to look at the moments side by side.
// Seeking shows each moment exactly; a fault of live play shows only live (live.cjs, safari.cjs).
// NOPROP=1 runs it as a browser without registered custom properties (Safari before 16.4, Firefox before 128): the
// compass's arms are left out there, and the end must still equal the still.
// After a new logo or a change to the reveal: every place, every logo (&mark=1..n), in this and in safari.cjs.
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const [place, out, S = '1', extra = '', W = '1440', H = '900'] = process.argv.slice(2)
const SITE = process.env.SITE || 'http://127.0.0.1:5199'
const MOMENTS = {
  curtain: [0.15, 0.5, 1, 1.5, 2, 2.5, 3, 3.4, 3.8, 4.05, 4.4, 5.3, 6.2],
  bar: [0.2, 0.5, 0.9, 1.3, 1.7, 2, 3, 3.5],
  seal: [0.2, 0.6, 1, 1.4, 1.8, 2.2, 2.5, 3.5, 4.1],
  card: [0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.35, 1.6, 2.2],
  ed: [0.2, 0.5, 0.9, 1.3, 1.7, 2],
}[place]
if (!MOMENTS || !out) {
  console.error('usage: node docs/qa/reveal/seek.cjs <curtain|bar|seal|card|ed> <out dir> [scale] [extra query] [width height]')
  process.exit(2)
}
// the drawing's length (the cuts in src/mark/Reveal.tsx) and a second more, so the opening's name has come in too
const END = { curtain: 4, bar: 1.9, seal: 2.4, card: 1.3, ed: 1.9 }[place] + 1
const CLIP = {
  curtain: ['.curtain-mark', 70, 120],
  bar: ['.brand-mark', 24, 0],
  seal: ['.seal', 26, 0],
  card: ['.cc-mark', 40, 40],
  ed: ['.ed-mark', 24, 0],
}[place]
const HIDE = '.rv-bloom, .rv-orn-light, .bm-light, .cc-light, .seal-light, .curtain-line { visibility: hidden !important; }'
const url = (q) => `${SITE}/docs/qa/reveal/?place=${place}${q}${extra}`
fs.mkdirSync(out, { recursive: true })

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +S })
  const page = await ctx.newPage()
  if (process.env.NOPROP) await page.addInitScript(() => delete window.CSSPropertyRule)
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)))
  page.on('pageerror', (e) => errors.push('uncaught: ' + e.message))
  const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  const clipOf = () =>
    page.evaluate(([sel, pad, below]) => {
      const r = document.querySelector(sel).getBoundingClientRect()
      return { x: Math.max(0, r.left - pad), y: Math.max(0, r.top - pad), width: r.width + 2 * pad, height: r.height + 2 * pad + below }
    }, CLIP)
  const seekAll = async (t) => {
    await page.evaluate((t) => {
      for (const a of document.getAnimations()) {
        a.pause()
        a.currentTime = t * 1000
      }
    }, t)
    await frames()
  }
  const open = async (q) => {
    await page.goto(url(q))
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)
  }

  // 1, 2: the drawing, then its end
  await open('')
  await page.evaluate(() => window.__play())
  await frames()
  await seekAll(0)
  const clip = await clipOf()
  for (const t of MOMENTS) {
    await seekAll(t)
    await page.screenshot({ path: path.join(out, `${place}-${t.toFixed(2)}.png`), clip })
  }
  await page.addStyleTag({ content: HIDE })
  await seekAll(END)
  await page.screenshot({ path: path.join(out, `${place}-end.png`), clip })
  await seekAll(END + 3)
  await page.screenshot({ path: path.join(out, `${place}-end3.png`), clip })
  // 3: the logo standing in the same layout
  await open('')
  await page.addStyleTag({ content: HIDE + ' .rv-still { visibility: visible !important; } .curtain > span:not(.curtain-mark) { opacity: 1 !important; animation: none !important; }' })
  await frames()
  const stillClip = await clipOf()
  await page.screenshot({ path: path.join(out, `${place}-still.png`), clip })
  // 4: reduced motion
  await open('&still')
  await page.addStyleTag({ content: HIDE })
  await frames()
  await page.screenshot({ path: path.join(out, `${place}-reduced.png`), clip: await clipOf() })
  const R = { place, extra, clip, stillClip, moments: MOMENTS, end: END, errors }
  fs.writeFileSync(path.join(out, `${place}.json`), JSON.stringify(R, null, 1))
  console.log(place, extra, JSON.stringify({ clip, stillClip, errors }))
  await browser.close()
})()
