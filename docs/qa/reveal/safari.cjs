// node docs/qa/reveal/safari.cjs <out dir> [scale] [extra query]
//
// His logo's reveal in Safari's engine (WebKitGTK through ../webkit.cjs; its install line is in its header), on the
// places page (seek.cjs has how to run the dev server; SITE as there). Each place is:
//   1. played live with the frame sampler (sampler.js): every fault count must be 0;
//   2. paused at a few moments, one picture each, then at its end with the lights hidden;
//   3. shown standing in the same layout (the waiting logo made visible, the lights hidden).
// The pictures are the whole window; compare.py then crops each round its place (the box this writes to wk.json) and
// compares the end with the still: python3 -I docs/qa/reveal/compare.py <out dir> --safari [scale] <place...>
// WebKit draws its letters' hand-over by a clip path and Chromium by a mask (src/mark/Reveal.tsx CLIP): a fault in one
// engine need not show in the other, so check both.
const { open, sleep } = require('../webkit.cjs')
const path = require('node:path')
const fs = require('node:fs')
const [out, S = '1', extra = ''] = process.argv.slice(2)
const SITE = process.env.SITE || 'http://127.0.0.1:5199'
if (!out) {
  console.error('usage: node docs/qa/reveal/safari.cjs <out dir> [scale] [extra query]')
  process.exit(2)
}
fs.mkdirSync(out, { recursive: true })
const SAMPLER = fs.readFileSync(path.join(__dirname, 'sampler.js'), 'utf8')
const PLACES = {
  curtain: { T: 4, sel: '.curtain-mark', pad: 70, moments: [0.5, 1.5, 2.5, 3, 3.4, 3.8] },
  bar: { T: 1.9, sel: '.brand-mark', pad: 24, moments: [0.9, 1.3, 1.7] },
  seal: { T: 2.4, sel: '.seal', pad: 26, moments: [1.4, 1.8, 2.2] },
  card: { T: 1.3, sel: '.cc-mark', pad: 40, moments: [0.7, 0.9, 1.1] },
  ed: { T: 1.9, sel: '.ed-mark', pad: 24, moments: [0.9, 1.3, 1.7] },
}
const HIDE = `const s = document.createElement('style'); s.textContent = '.rv-bloom, .rv-orbit, .bm-light, .cc-light, .seal-light, .curtain-line { visibility: hidden !important; } .curtain > span:not(.curtain-mark) { opacity: 1 !important; animation: none !important; }'; document.head.append(s)`
const SEEK = (t) => `for (const a of document.getAnimations()) { a.pause(); a.currentTime = ${t * 1000} }`
const frames = (n = 2) => `const done = arguments[arguments.length - 1]; let k = ${n}; const f = () => (--k ? requestAnimationFrame(f) : done(1)); requestAnimationFrame(f)`
const rectOf = (sel) => `const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]`

/** The places page is ready when its play hook is there (on a dev server WebKit has not loaded from yet, that took
    longer than the 900 ms this waited before: 2026-12-21), then the 900 ms the page has always been given. */
const ready = async (wk) => {
  for (let i = 0; i < 150 && !(await wk.run("return typeof window.__play === 'function'")); i++) await sleep(200)
  await sleep(900)
}

;(async () => {
  const wk = await open({ width: 1440, height: 900, scale: +S, port: 4490 })
  const R = { vendor: null, scale: +S, extra, places: {} }
  let faults = 0
  try {
    for (const [place, P] of Object.entries(PLACES)) {
      const url = `${SITE}/docs/qa/reveal/?place=${place}${extra}`
      // 1: live, with the sampler
      await wk.go(url)
      await ready(wk)
      await wk.run(SAMPLER)
      R.vendor = await wk.run('return navigator.vendor')
      await wk.run('window.__play()')
      await sleep(P.T * 1000 + 1500)
      const live = await wk.run('return { summary: window.__live.summary(), log: window.__live.log }')
      const s = live.summary
      faults += s.both + s.neither + s.early + s.letterBoth + s.letterNeither
      // 2: paused at moments, then the end with the lights hidden
      await wk.go(url)
      await ready(wk)
      await wk.run('window.__play()')
      await wk.runAsync(frames(3))
      const rect = await wk.run(rectOf(P.sel))
      for (const t of P.moments) {
        await wk.run(SEEK(t))
        await wk.runAsync(frames(2))
        await wk.shot(path.join(out, `${place}-${t.toFixed(2)}-full.png`))
      }
      await wk.run(HIDE)
      await wk.run(SEEK(P.T + 3))
      await wk.runAsync(frames(2))
      await wk.shot(path.join(out, `${place}-end-full.png`))
      // 3: the logo standing in the same layout
      await wk.go(url)
      await ready(wk)
      await wk.run(HIDE)
      await wk.run(`const s = document.createElement('style'); s.textContent = '.rv-still { visibility: visible !important; }'; document.head.append(s)`)
      await wk.runAsync(frames(3))
      const still = await wk.run(rectOf(P.sel))
      await wk.shot(path.join(out, `${place}-still-full.png`))
      R.places[place] = { rect, still, pad: P.pad, live: s, log: live.log }
      console.log(place, JSON.stringify(s), 'box', JSON.stringify(rect), 'still box', JSON.stringify(still))
    }
  } finally {
    await wk.close()
  }
  fs.writeFileSync(path.join(out, 'wk.json'), JSON.stringify(R, null, 1))
  console.log('vendor', R.vendor, faults ? `FAULTS ${faults}` : 'no live faults')
  process.exitCode = faults ? 1 : 0
})()
