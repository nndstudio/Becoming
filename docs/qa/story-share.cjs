// Chapter VI's share picture (1200 × 630, Open Graph and Twitter, for its address
// /stories/<slug>/ and the site's Article): his mark and name, the kicker ("Chapter VI"), the
// story's title in Bodoni Moda, over his Sedona panorama fading into the night above.
// Drawn in Chromium with the site's own fonts, so it matches the site.
//
//   node docs/qa/story-share.cjs <slug> <photograph> [object-position] [kicker]
//   node docs/qa/story-share.cjs the-life-i-am-still-becoming public/stories/the-life-i-am-still-becoming/sedona-golden-hour-2000.webp "46% 62%" "Chapter VI"
//
// Writes public/stories/<slug>/share-seal.jpg. The title comes from src/content/stories/<slug>.json.
const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { mark, SHARE } = require('./marks.cjs')

const root = path.resolve(__dirname, '../..')
const [slug, photo, focus = '50% 60%', kicker = 'Chapter VI'] = process.argv.slice(2)
if (!slug || !photo) {
  console.error('usage: node docs/qa/story-share.cjs <slug> <photograph> [object-position] [kicker]')
  process.exit(1)
}
const story = JSON.parse(fs.readFileSync(path.join(root, 'src/content/stories', `${slug}.json`), 'utf8'))
const file = (p) => 'file://' + path.resolve(root, p)
// His mark beside his name: the one logo the share pictures keep (SHARE in marks.cjs), 54 px, at his Mobile level
// of detail, the boldest, for a picture drawn once at 1200 px; its row is centred where the mark before it was.
const MARK = 54
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '’')

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Bodoni Moda'; src: url('${file('src/assets/fonts/bodoni-moda.woff2')}') format('woff2'); font-weight: 400 900; }
@font-face { font-family: 'Space Grotesk'; src: url('${file('src/assets/fonts/space-grotesk.woff2')}') format('woff2'); font-weight: 300 700; }
html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #110d0a; }
.card { position: relative; width: 1200px; height: 630px; color: #efe4d2; }
.photo { position: absolute; inset: auto 0 0; height: 410px;
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 46%, #000 100%); mask-image: linear-gradient(to bottom, transparent 0%, #000 46%, #000 100%); }
.photo img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: ${focus}; }
.top { position: absolute; left: 56px; top: 32px; display: flex; align-items: center; gap: 14px;
  font: 700 15px/1 'Space Grotesk'; letter-spacing: .14em; text-transform: uppercase; }
.mark { display: block; flex: none; }
.mark svg { display: block; overflow: visible; }
.words { position: absolute; left: 120px; right: 120px; top: 112px; text-align: center; }
.kicker { font: 600 15px/1 'Space Grotesk'; letter-spacing: .26em; text-transform: uppercase; color: #cdb98a; }
h1 { max-width: 620px; margin: 22px auto 0; font: 400 80px/1.04 'Bodoni Moda'; letter-spacing: -0.018em; text-wrap: balance; text-shadow: 0 2px 30px rgb(17 13 10 / .6); }
</style></head><body><div class="card">
<div class="photo"><img src="${file(photo)}" alt=""></div>
<div class="top"><span class="mark">${mark(SHARE, 'Mobile', MARK)}</span><span>Niels Nielsen / Becoming</span></div>
<div class="words"><div class="kicker">${esc(kicker)}</div><h1>${esc(story.title)}</h1></div>
</div></body></html>`

;(async () => {
  const tmp = path.join(require('node:os').tmpdir(), `story-share-${process.pid}.html`)
  fs.writeFileSync(tmp, html)
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] })
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await p.goto('file://' + tmp)
  await p.evaluate(() => document.fonts.ready)
  const ok = await p.evaluate(() => document.fonts.check("400 80px 'Bodoni Moda'") && document.fonts.check("600 15px 'Space Grotesk'") && document.images[0].naturalWidth > 0)
  if (!ok) throw new Error('a font or the photograph did not load')
  const out = path.join(root, 'public/stories', slug, 'share-seal.jpg')
  await p.screenshot({ path: out, type: 'jpeg', quality: 88 })
  await b.close()
  fs.unlinkSync(tmp)
  console.log('wrote', path.relative(root, out))
})()
