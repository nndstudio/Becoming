/**
 * A story read through by itself in real time from line <id> to its end, then left alone: what the page does, and
 * pictures of its last screens (dev server running).
 *   node docs/qa/read-run.cjs <story> <width> <height> <out dir> <from line> [<seconds after the end>]
 */
const { chromium } = require('playwright')
const [, , story, w, h, out, from, after = '4'] = process.argv
const phone = +w < 700
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await (await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: phone, isMobile: phone })).newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(`http://127.0.0.1:${process.env.PORT ?? 5199}/?gl=off&house=off#${story}`)
  await p.evaluate(() => window.__audio?.disable?.())
  await p.waitForFunction(() => window.__reader, null, { timeout: 30000 })
  if (from !== 'title') {
    await p.waitForTimeout(3000)
    await p.evaluate((id) => void window.__reader.start(window.__reader.lineOf(id)), from)
  }
  const seen = []
  for (let k = 0; k < 200; k++) {
    const s = await p.evaluate(() => { const R = window.__reader; return { mode: R.mode, id: R.cues[R.i]?.id, y: Math.round(scrollY), want: Math.round(R.want), pos: Math.round(R.pos) } })
    if (seen.at(-1)?.id !== s.id || s.mode === 'done') seen.push(s)
    if (s.mode === 'done') break
    await p.waitForTimeout(300)
  }
  await p.waitForTimeout(+after * 1000)
  await p.screenshot({ path: `${out}/run-${story}-${w}.png` })
  console.log(story, w, process.env.LOG ? JSON.stringify(seen.slice(-2)) : '', seen.map((s) => `${s.id}@${s.y}`).join(' '), 'then', await p.evaluate(() => `${location.hash} y ${Math.round(scrollY)} of ${document.documentElement.scrollHeight - innerHeight}`), errors)
  await b.close()
})()
