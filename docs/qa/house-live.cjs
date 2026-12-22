// The House of Light played live, by touch, with its sound: the song's second against the picture's, what stands on the
// page after it, and Skip, Escape, the shorter way, the still one and its return from the ring.
//   node docs/qa/house-live.cjs <case> [url]   full | skip | escape | short | still | replay | silent | nogl | link, each with -ed for the edition
const { chromium } = require('playwright')
const [name = 'full', url = 'http://localhost:5199/'] = process.argv.slice(2)
const ed = name.endsWith('-ed')
const kind = name.replace('-ed', '')
const phone = !!process.env.PHONE
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(kind === 'silent' ? [] : ['--autoplay-policy=user-gesture-required'])] })
  const c = await b.newContext({ viewport: phone ? { width: 390, height: 664 } : { width: 480, height: 300 }, hasTouch: phone, isMobile: phone, reducedMotion: kind === 'still' ? 'reduce' : 'no-preference' })
  const p = await c.newPage()
  const said = []
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|THREE.Clock/.test(m.text()) && said.push(m.text().slice(0, 300)))
  p.on('pageerror', (e) => said.push(`uncaught ${String(e.stack).slice(0, 400)}`))
  if (kind === 'short') await p.addInitScript(() => localStorage.setItem('becoming.house', '1'))
  if (kind === 'silent') await p.addInitScript(() => (HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('no', 'NotAllowedError'))))
  if (kind === 'nogl') await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a) } })
  const q = kind === 'full' || kind === 'silent' || kind === 'replay' ? '&house=full' : kind === 'short' ? '&house=short' : kind === 'nogl' || kind === 'link' ? '' : '&house=full'
  await p.goto(`${url}?gl=${ed ? 'off' : 'force'}&quality=low${kind === 'still' ? '&house=still' : q}${kind === 'link' ? '#believe' : ''}`, { waitUntil: 'commit' })
  const t0 = Date.now()
  const state = () => p.evaluate(() => {
    const a = window.__audio
    const h = window.__house?.at()
    const box = document.querySelector('.house')
    return { house: !!box, cls: box?.className, s: h && +h.s.toFixed(2), phase: h?.phase, song: a?.source, on: a?.enabled, t: a?.enterTime?.(), nav: !!document.querySelector('.nav.is-open, .navigator.is-open, [class*=nav][class*=is-open]'), stage: !!document.querySelector('.stage canvas'), inert: document.querySelectorAll('[inert]').length, focus: document.activeElement?.className?.toString().slice(0, 40) || document.activeElement?.tagName, to: window.__director?.to ?? window.__director?.director?.to, seen: localStorage.getItem('becoming.house') }
  })
  const show = async (l) => console.log(((Date.now() - t0) / 1000).toFixed(1), l, JSON.stringify(await state()))
  if (kind === 'nogl' || kind === 'link') {
    await p.waitForTimeout(12000)
    await show('after 12 s')
  } else {
    await p.waitForFunction(() => window.__house?.at().ready && window.__house.at().s >= -1 && !document.querySelector('.house.is-covered'), null, { timeout: 60000, polling: 100 })
    await show('doors wait')
    if (kind === 'skip') await p.click('.house-skip')
    else if (kind === 'escape') await p.keyboard.press('Escape')
    else if (phone) await p.tap('.house-touch', { position: { x: 195, y: 300 } })
    else await p.click('.house-touch', { position: { x: 240, y: 150 } })
    let worst = 0
    let n = 0
    const till = Date.now() + 46000
    while (Date.now() < till) {
      const x = await state()
      if (x.t != null && x.phase === 'moving' && x.s > 1) { worst = Math.max(worst, Math.abs(x.t - x.s)); n++ }
      if (!x.house) break
      await p.waitForTimeout(250)
    }
    console.log('picture against song, worst (s):', worst.toFixed(3), 'over', n)
    await show('house gone')
    await p.waitForTimeout(2500)
    await show('2.5 s later')
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT })
    if (kind === 'replay') {
      await p.evaluate(() => { const d = window.__director; d.go(1, { instant: true }); d.go(0, { instant: true }) })
      await p.waitForFunction(() => window.__house?.at().ready && window.__house.at().phase === 'doors' && window.__house.at().s >= -1, null, { timeout: 30000, polling: 100 })
      await show('again at the doors')
      await p.click('.house-touch', { position: { x: 240, y: 150 } })
      await p.waitForTimeout(3000)
      await show('3 s in')
      await p.keyboard.press('Escape')
      await p.waitForTimeout(3000)
      await show('escaped')
    }
  }
  console.log(said.length ? `console: ${[...new Set(said)].join('\n')}` : 'console: clean')
  await b.close()
})().catch((e) => { console.log('FAILED', String(e).slice(0, 500)); process.exit(1) })
