// Stills of the House of Light in the real site, held at the song's own seconds.
//   node docs/qa/house-stills.cjs <outdir> [url] [WxH] [seconds,…] [full|short] [edition]
// `a<n>` is n seconds after the drop, over the page's own wheel. Dev server running (or a built preview with ?house=).
const { chromium } = require('playwright')
const [out, url = 'http://localhost:5199/', size = '1280x720', at = '-1,2,5,8,9.5,12,14.4,17,19.6,23.4,27,28,a0.1,a0.6,a1.6', way = 'full', edition] = process.argv.slice(2)
const [w, h] = size.split('x').map(Number)
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: h > w, isMobile: h > w })
  const p = await c.newPage()
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log(m.type(), m.text().slice(0, 400)))
  p.on('pageerror', (e) => console.log('uncaught', String(e).slice(0, 400)))
  await p.goto(`${url}?gl=${edition ? 'off' : 'force'}&house=${way}`, { waitUntil: 'commit' })
  await p.waitForFunction(() => document.querySelector('.house')?.dataset.ms && !document.querySelector('.house.is-covered'), null, { timeout: 100000, polling: 500 })
  console.log(JSON.stringify(await p.evaluate(() => ({ ...window.__house.at(), ms: document.querySelector('.house').dataset.ms }))))
  // full size, whatever this machine would choose
  await p.evaluate(() => { window.__house.show(-1); window.__house.scene.step = 0; window.__house.scene.resize() })
  let dropped = false
  for (const x of at.split(',')) {
    if (x[0] === 'a' && !dropped) {
      dropped = true
      await p.evaluate(() => window.__house.drop())
      await p.waitForTimeout(6000)
    }
    if (x !== '-1' && !dropped) await p.addStyleTag({ content: '.house-words,.house-cue{opacity:0!important}' })
    else await p.waitForTimeout(2200)
    await p.evaluate(([x]) => new Promise((r) => requestAnimationFrame(() => {
      if (x[0] === 'a') window.__house.after(+x.slice(1))
      else window.__house.show(+x)
      requestAnimationFrame(() => r())
    })), [x])
    await p.screenshot({ path: `${out}/${edition ? 'w' : 'b'}-${w}-${x}.png`, timeout: 90000 })
  }
  await b.close()
})()
