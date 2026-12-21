// node docs/qa/reveal/live.cjs exhibition|edition <out.json> [width height] [reduce] [mark]
//
// His logo's reveal played live on the real site in Chromium, with the frame sampler (sampler.js) and no pictures
// taken (a picture stalls the page and hides live faults). The dev server running (SITE, as seek.cjs).
//   exhibition: the opening (its drawing under the curtain), the masthead, the seal and a chapter card; the stage in
//               software GL, so frames come 100 to 200 ms apart and the times are rough;
//   edition:    its top bar on a computer or a phone (width 390), or with reduced motion (only the still logo).
// Prints the summary (every fault count must be 0) and the log: [ms, holder, name, still, drawn, run, wait] at every
// change, so each place's drawing reads from its run to its still (its length: the cuts in src/mark/Reveal.tsx).
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const [mode, out, W = '1440', H = '900', REDUCE = '', MARK = ''] = process.argv.slice(2)
const SITE = process.env.SITE || 'http://127.0.0.1:5199'
const SAMPLER = fs.readFileSync(path.join(__dirname, 'sampler.js'), 'utf8')
if (!['exhibition', 'edition'].includes(mode) || !out) {
  console.error('usage: node docs/qa/reveal/live.cjs exhibition|edition <out.json> [width height] [reduce] [mark]')
  process.exit(2)
}

;(async () => {
  const gl = mode === 'exhibition'
  const browser = await chromium.launch(gl ? { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {})
  const ctx = await browser.newContext({ viewport: { width: +W, height: +H }, reducedMotion: REDUCE === 'reduce' ? 'reduce' : 'no-preference' })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)))
  page.on('pageerror', (e) => errors.push('uncaught: ' + e.message))
  await page.addInitScript(SAMPLER)
  await page.addInitScript(() => (window.__QA = true))
  const mark = MARK ? `&mark=${MARK}` : ''
  let mid
  if (gl) {
    await page.goto(`${SITE}/?gl=force&quality=low&gate=off${mark}#awakening`)
    await page.evaluate(() => window.__audio?.disable?.())
    // the curtain (4.6 s), the bar a second after, the seal a second after its work is seen
    await page.waitForTimeout(17000)
    mid = await page.evaluate(() => window.__live.state())
    // the next chapter: its card draws the logo
    await page.evaluate(() => window.__director?.next?.())
    await page.waitForTimeout(4500)
  } else {
    await page.goto(`${SITE}/?gl=off${mark}`)
    await page.evaluate(() => window.__audio?.disable?.())
    await page.waitForTimeout(5000)
  }
  const R = await page.evaluate(() => ({ summary: window.__live.summary(), log: window.__live.log, state: window.__live.state(), gaps: window.__live.gaps }))
  R.mid = mid
  R.errors = errors
  fs.writeFileSync(out, JSON.stringify(R, null, 1))
  console.log(JSON.stringify({ summary: R.summary, errors: errors.slice(0, 5) }))
  for (const l of R.log) console.log(JSON.stringify(l))
  await browser.close()
})()
