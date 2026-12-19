// A story's title as the browser sets it (the editorial edition, ed-treat.py): its letters in Imbue Black, fitted to
// a width and hung from a cap line, photographed as silhouettes on a transparent ground, once filled and once with a
// hairline stroke round them (the printed drawing keeps clear of the letters' edge). The treatment script lays his
// drawing through and around them.
// Usage: node docs/qa/ed-title.cjs <text> <x> <capTop> <fitWidth> <outPrefix> [frameW frameH scale]
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')

const [text, x, top, fit, out, fw = '1440', fh = '900', sc = '2'] = process.argv.slice(2)
if (!out) throw new Error('usage: ed-title.cjs <text> <x> <capTop> <fitWidth> <outPrefix> [frameW frameH scale]')
// as a data address: a page set from a string cannot load a file
const FONT = 'data:font/woff2;base64,' + fs.readFileSync(path.resolve(__dirname, '../../src/assets/fonts/imbue-black.woff2')).toString('base64')

const html = (stroke) => `<!doctype html><html><head><style>
@font-face{font-family:'Imbue Black';src:url('${FONT}')}
html,body{margin:0;width:${fw}px;height:${fh}px;background:transparent;overflow:hidden}
svg{position:absolute;left:0;top:0}
</style></head><body><svg width="${fw}" height="${fh}"><text id="t" x="${x}" font-family="Imbue Black" fill="#000"${stroke ? ' stroke="#000" stroke-width="1.6"' : ''}>${text}</text></svg>
<script>
document.fonts.load('100px "Imbue Black"').then(() => {
  const el = document.getElementById('t')
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.font = '100px "Imbue Black"'
  const m = ctx.measureText(el.textContent)
  const size = 100 * ${fit} / m.width
  ctx.font = size + 'px "Imbue Black"'
  el.setAttribute('font-size', size.toFixed(3))
  el.setAttribute('y', (${top} + ctx.measureText(el.textContent).actualBoundingBoxAscent).toFixed(3))
  document.body.dataset.size = size.toFixed(3)
  document.body.dataset.ready = '1'
})
</script></body></html>`

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: +fw, height: +fh }, deviceScaleFactor: +sc })
  for (const [stroke, name] of [[false, 'fill'], [true, 'stroke']]) {
    await page.setContent(html(stroke))
    await page.waitForFunction(() => document.body.dataset.ready === '1')
    await page.screenshot({ path: `${out}-${name}.png`, omitBackground: true })
    if (!stroke) console.log('font size', await page.evaluate(() => document.body.dataset.size))
  }
  await browser.close()
})()
