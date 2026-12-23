/**
 * The seals of the newsletter's Send button (src/news/): his five sacred seals, whole, as pictures. In his gold for a
 * dark ground, in his black for his paper. One is fetched: the day's, in the finish of the place.
 *
 *   NODE_PATH=$(npm root -g) node docs/qa/news-seals.cjs     (from archive/logos/BNN-Sacred-Seals; needs Pillow)
 */
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const ROOT = path.join(__dirname, '../..')
const FROM = path.join(ROOT, 'archive/logos/BNN-Sacred-Seals')
const TO = path.join(ROOT, 'src/news/seals')
const NAMES = ['Hexagonal-Seal', 'Merkaba', 'Seed-of-Life', 'Vesica-Piscis', 'Eightfold-Compass']
const SIZE = 840 // 400 px at its largest on a computer, 210 on a phone: two and four pixels to one

;(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seals-'))
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } })
  for (const [i, name] of NAMES.entries())
    for (const finish of ['Gold', 'Black']) {
      const svg = fs.readFileSync(path.join(FROM, `BNN-Sacred-${i + 1}-${name}-${finish}.svg`)).toString('base64')
      await page.setContent(`<body style="margin:0"><img style="display:block;width:${SIZE}px;height:${SIZE}px" src="data:image/svg+xml;base64,${svg}">`)
      await page.evaluate(() => document.images[0].decode())
      const png = path.join(tmp, 'a.png')
      await page.screenshot({ path: png, omitBackground: true })
      const out = path.join(TO, `${finish.toLowerCase()}-${i + 1}.webp`)
      execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],quality=78,alpha_quality=80,method=6)', png, out])
      console.log(path.basename(out), Math.round(fs.statSync(out).size / 1024), 'kB')
    }
  await browser.close()
  fs.rmSync(tmp, { recursive: true })
})()
