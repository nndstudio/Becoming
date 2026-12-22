// The site's share card (public/share-card-seal.png, 1200 × 630, Open Graph and Twitter; shareCard() in vite.config.ts):
// his logo in his gold with a soft glow on black, a warm light behind it (the board he approved, 2026-12-20). The
// logos take their turn on the site a day each, but a picture made once cannot follow the days, and the services that
// show link previews keep it for days or weeks: it keeps one logo (SHARE in marks.cjs), 452 px tall
// at his Desktop level of detail (his own level for 160 px and more), drawn as he drew it (marks.cjs).
//
//   node docs/qa/share-card.cjs
//
// The CDN and those services keep a picture by its address: when a share picture changes, give it a new name here, in
// room-share.cjs, in story-share.cjs and in vite.config.ts (found 2026-12-21: the old pictures were still served).
//
// Writes public/share-card-seal.png, compressed again without loss where Python's Pillow is there (Chromium's PNG is
// about twice the size).
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const { mark, SHARE } = require('./marks.cjs')

const root = path.resolve(__dirname, '../..')
const SIZE = 452

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
body { background: radial-gradient(ellipse 46% 62% at 50% 50%, #2b1d0e 0%, #17110a 45%, #0b0a09 100%); display: grid; place-items: center; color: #f1e9dc; }
.m { filter: drop-shadow(0 0 22px rgba(242, 169, 59, 0.35)); }
.m svg { display: block; overflow: visible; }
</style></head><body><div class="m">${mark(SHARE, 'Desktop', SIZE)}</div></body></html>`

;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await p.setContent(html)
  const box = await p.evaluate(() => {
    const r = document.querySelector('.m svg').getBoundingClientRect()
    return [r.width, r.height]
  })
  if (box[0] !== SIZE || box[1] !== SIZE) throw new Error(`the mark is ${box.join(' × ')}, not ${SIZE}`)
  await p.waitForTimeout(200)
  const out = path.join(root, 'public/share-card-seal.png')
  await p.screenshot({ path: out })
  await b.close()
  try {
    execFileSync('python3', ['-I', '-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[1], optimize=True)', out])
  } catch {
    console.log('(not compressed again: no python3 with Pillow)')
  }
  console.log('wrote', path.relative(root, out))
})()
