/**
 * A story reading itself, looked at line by line (dev server running):
 *   node docs/qa/read-stills.cjs <story> <width> <height> <out dir> [<line>[:<share said>] …]
 * With no lines it checks the page's words against the narrator's timings (every line on the page has its timings, as
 * many words, in both directions) and that each fits the page's width. `PORT` the server's (5199), `MOTION=reduce`.
 */
const { chromium } = require('playwright')
const fs = require('fs')
const [, , story, w, h, out, ...lines] = process.argv
const phone = +w < 700
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const c = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: phone, isMobile: phone, reducedMotion: process.env.MOTION === 'reduce' ? 'reduce' : 'no-preference' })
  const p = await c.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && !/WebGL|GPU|404/.test(m.text()) && errors.push(m.text().slice(0, 200)))
  await p.goto(`http://127.0.0.1:${process.env.PORT ?? 5199}/?gl=off&house=off#${story}`)
  await p.evaluate(() => window.__audio?.disable?.())
  await p.waitForFunction(() => window.__reader, null, { timeout: 30000 })
  await p.waitForTimeout(3500)
  if (!lines.length) {
    const said = JSON.parse(fs.readFileSync(`${__dirname}/../../src/content/read-along/${story}.json`, 'utf8'))
    const r = await p.evaluate((said) => {
      const R = window.__reader
      R.pause()
      const bad = []
      const seen = new Set()
      let n = 0
      for (const el of document.querySelectorAll('.ed-story [data-say]')) {
        const id = el.dataset.say
        const L = said[id]
        if (seen.has(id)) bad.push(`${id}: twice on the page`)
        seen.add(id)
        if (!L) {
          bad.push(`${id}: no timings`)
          continue
        }
        // as the reader counts them: a block's edge parts words too
        const text = []
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        let last = null
        while (walk.nextNode()) {
          const t = walk.currentNode
          const box = t.parentElement.closest('p, span, li, dt, dd, cite, h3, em, div')
          text.push((last && last !== box ? ' ' : '') + t.data)
          last = box
        }
        const words = text.join('').trim().split(/\s+/).filter(Boolean).length
        n += words
        if (words !== L.w.length / 2 && !(id === 'title')) bad.push(`${id}: ${words} on the page, ${L.w.length / 2} timed: ${text.join('').slice(0, 70)}`)
        const r = el.getBoundingClientRect()
        if (el.scrollWidth > el.clientWidth + 2 || r.right > innerWidth + 1) bad.push(`${id}: wider than its place (${el.scrollWidth} in ${el.clientWidth}, right ${Math.round(r.right)})`)
      }
      for (const id of Object.keys(said)) if (!seen.has(id)) bad.push(`${id}: not on the page`)
      return { lines: seen.size, words: n, cues: R.cues.length, order: R.cues.map((c) => c.id).join(' '), bad }
    }, said)
    console.log(JSON.stringify(r, null, 1))
  }
  fs.mkdirSync(out ?? '.', { recursive: true })
  for (const l of lines) {
    const [id, k = '0.6'] = l.split(':')
    const ok = await p.evaluate(
      ([id, k]) => {
        const R = window.__reader
        const i = R.lineOf(id)
        if (i < 0) return false
        void R.start(i, Math.max(0, +k * R.cues[i].line.dur - 2.2))
        return true
      },
      [id, k],
    )
    if (!ok) {
      console.log(id, 'is not on the page')
      continue
    }
    await p.waitForTimeout(2900)
    await p.screenshot({ path: `${out}/${story}-${w}x${h}-${id}-${Math.round(+k * 100)}.png` })
  }
  if (errors.length) console.log('errors', [...new Set(errors)].slice(0, 8))
  await b.close()
})()
