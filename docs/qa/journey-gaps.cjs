// The seamless journey: every line said and the silence before it, in a development build served on PORT (its lines cut
// to 1.2 s, so a story takes minutes less; a seventh argument plays them whole). Prints the gaps over 1.9 s.
// node docs/qa/journey-gaps.cjs <gl|ed> <story> <width> <height> <seconds> [full]  (FROM=<beat> begins there; OUT=<folder>)
const { chromium } = require('playwright')
const fs = require('fs')
const [, , ed, id, w, h, secs, full] = process.argv
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] })
  const phone = +w < 700
  const p = await (await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: phone, isMobile: phone })).newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message))
  await p.addInitScript((full) => {
    localStorage.setItem('becoming.sound', '1')
    window.__log = []
    const names = new WeakMap(), bufs = new WeakMap()
    const f = window.fetch
    window.fetch = async (u, o) => { const r = await f(u, o); const ab = r.arrayBuffer.bind(r); r.arrayBuffer = async () => { const a = await ab(); names.set(a, String(u)); return a }; return r }
    const d = BaseAudioContext.prototype.decodeAudioData
    BaseAudioContext.prototype.decodeAudioData = async function (a) {
      const n = names.get(a) || ''
      let x = await d.call(this, a)
      if (/read\/|narration\//.test(n)) {
        if (!full && x.duration > 1.2) { const y = this.createBuffer(1, Math.round(1.2 * x.sampleRate), x.sampleRate); y.copyToChannel(x.getChannelData(0).subarray(0, y.length), 0); x = y }
        bufs.set(x, n.split('/').pop())
      }
      return x
    }
    const s = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...a) {
      const n = bufs.get(this.buffer)
      if (n) { const at = window.__director && window.__director.director; window.__log.push({ n, t: performance.now() / 1000, d: this.buffer.duration, c: at.to, b: at.beat, h: location.hash }) }
      return s.apply(this, a)
    }
  }, !!full)
  await p.goto(`http://127.0.0.1:${process.env.PORT || 5391}/?gl=${ed === 'gl' ? 'force' : 'off'}&house=off&qa#${id}`)
  await p.waitForFunction(() => window.__audio, null, { timeout: 30000 })
  await p.evaluate(() => window.__audio.enable())
  if (process.env.FROM) await p.evaluate((b) => window.__director.setBeat(b), +process.env.FROM)
  const t0 = Date.now()
  let hash = '', stay = []
  while (Date.now() - t0 < +secs * 1000) {
    await p.waitForTimeout(400)
    const s = await p.evaluate(() => { const d = window.__director.director; return { hash: location.hash, c: d.to, b: d.beat, m: window.__reader && window.__reader.mode } })
    const k = ed === 'gl' ? `${s.c}:${s.b}` : `${s.hash}/${s.m}`
    if (k !== hash) { stay.push([k, +((Date.now() - t0) / 1000).toFixed(1)]); hash = k }
  }
  const log = await p.evaluate(() => window.__log)
  fs.writeFileSync(`${process.env.OUT || '/tmp'}/gap-${ed}-${id}-${w}${process.env.FROM ? '-' + process.env.FROM : ''}.json`, JSON.stringify({ log, stay, errs }))
  const g = log.slice(1).map((x, i) => [+(x.t - log[i].t - log[i].d).toFixed(2), log[i].n.replace(/-[0-9a-f]+\.mp3/, ''), x.n.replace(/-[0-9a-f]+\.mp3/, ''), x.c + ':' + x.b])
  console.log(ed, id, w, 'lines', log.length, 'long gaps', JSON.stringify(g.filter((x) => x[0] > 1.9)), 'median', g.map((x) => x[0]).sort((a, b) => a - b)[g.length >> 1], 'end', JSON.stringify(stay.slice(-3)), errs)
  await b.close()
})()
