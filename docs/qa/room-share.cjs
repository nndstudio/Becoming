// The meditation room's share picture (1200 × 630, Open Graph and Twitter, for its address /meditation/ and the
// player's artwork on a lock screen): his mark and name, the kicker ("The meditation room") and his first line in
// Bodoni Moda italic, over the room's own light: its door at night, the flower of life in gold over the blue mist,
// as the room draws it at 1200 × 630. In the story card's manner (docs/qa/story-share.cjs), with the site's fonts.
//
//   npm run build && npx vite preview --port 4173      (or npm run dev; the room's QA flags are on there)
//   node docs/qa/room-share.cjs [room address] [seconds into the room] [hour]
//   node docs/qa/room-share.cjs http://localhost:4173/meditation/ 9 22
//
// Writes public/meditation/share-seal.jpg. The words come from src/content/meditation.ts (ROOM_LINES[0]), as he wrote them.
const { chromium } = require('playwright')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { mark, SHARE } = require('./marks.cjs')

const root = path.resolve(__dirname, '../..')
const [room = 'http://localhost:4173/meditation/', at = '9', hour = '22'] = process.argv.slice(2)
const lines = fs.readFileSync(path.join(root, 'src/content/meditation.ts'), 'utf8').match(/ROOM_LINES = \[\s*'([^']+)'/)
if (!lines) throw new Error('ROOM_LINES not found in src/content/meditation.ts')
const line = lines[1]
const file = (p) => 'file://' + path.resolve(root, p)
// His mark beside his name: the one logo the share pictures keep (SHARE in marks.cjs), 54 px, at his Mobile level
// of detail, the boldest, for a picture drawn once at 1200 px; its row is centred where the mark before it was.
const MARK = 54
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

const card = (light) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Bodoni Moda'; src: url('${file('src/assets/fonts/bodoni-moda-italic.woff2')}') format('woff2'); font-weight: 400 900; font-style: italic; }
@font-face { font-family: 'Space Grotesk'; src: url('${file('src/assets/fonts/space-grotesk.woff2')}') format('woff2'); font-weight: 300 700; }
html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #050403; }
.card { position: relative; width: 1200px; height: 630px; color: #f3e9d6; background: url('${light}') center / cover; }
.shade { position: absolute; inset: 0; background: radial-gradient(ellipse 470px 150px at 50% 52%, rgb(4 5 10 / .72), rgb(4 5 10 / .45) 55%, transparent 100%); }
.top { position: absolute; left: 56px; top: 32px; display: flex; align-items: center; gap: 14px;
  font: 700 15px/1 'Space Grotesk'; letter-spacing: .14em; text-transform: uppercase; text-shadow: 0 1px 12px rgb(0 0 0 / .8); }
.mark { display: block; flex: none; filter: drop-shadow(0 1px 6px rgb(0 0 0 / .8)); }
.mark svg { display: block; overflow: visible; }
.words { position: absolute; left: 80px; right: 80px; top: 50%; transform: translateY(-46%); text-align: center; }
.kicker { font: 600 15px/1 'Space Grotesk'; letter-spacing: .26em; text-transform: uppercase; color: #cdb98a; text-shadow: 0 1px 14px rgb(0 0 0 / .9); }
h1 { margin: 20px 0 0; font: italic 400 80px/1.05 'Bodoni Moda'; letter-spacing: -0.01em;
  text-shadow: 0 0 26px rgb(255 236 200 / .22), 0 2px 30px rgb(4 5 10 / .9); }
</style></head><body><div class="card"><div class="shade"></div>
<div class="top"><span class="mark">${mark(SHARE, 'Mobile', MARK)}</span><span>Niels Nielsen / Becoming</span></div>
<div class="words"><div class="kicker">The meditation room</div><h1>${esc(line)}</h1></div>
</div></body></html>`

;(async () => {
  // Software WebGL, so the room draws its light headless; one still frame at `at` seconds, inside the room.
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] })
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await p.goto(`${room}?qa&still&at=${at}&res=1&hour=${hour}`)
  await p.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60000 })
  if (await p.evaluate(() => document.documentElement.classList.contains('no-gl'))) throw new Error('the room drew its CSS light, not WebGL')
  await p.addStyleTag({ content: '#threshold, .mast, #words, #credit, #quiet, #toast { visibility: hidden !important }' })
  await p.waitForTimeout(400)
  const light = 'data:image/png;base64,' + (await p.screenshot()).toString('base64')

  const tmp = path.join(os.tmpdir(), `room-share-${process.pid}.html`)
  fs.writeFileSync(tmp, card(light))
  await p.goto('file://' + tmp)
  await p.evaluate(() => document.fonts.ready)
  const ok = await p.evaluate(() => document.fonts.check("italic 400 80px 'Bodoni Moda'") && document.fonts.check("600 15px 'Space Grotesk'"))
  fs.unlinkSync(tmp)
  if (!ok) throw new Error('a font did not load')
  const out = path.join(root, 'public/meditation/share-seal.jpg')
  fs.mkdirSync(path.dirname(out), { recursive: true })
  await p.screenshot({ path: out, type: 'jpeg', quality: 88 })
  await b.close()
  console.log('wrote', path.relative(root, out))
})()
