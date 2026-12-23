// His five sacred seals as the light at the heart of the House of Light's rose, 1024 px on black (src/house/scene.ts
// shows the day's): public/house/seal-<n>.webp in his gold by day; seal-white-<n>.webp in his white by night
// (src/mark/turn.ts NIGHT). From archive/logos/BNN-Sacred-Seals (docs/qa/logos/sacred/make.py; the artist, 2026-12-23:
// "Approve all five"). Their lines are heavier here, so the engraving reads in the glass, and the white is dimmed (its
// letters to 62%, its figure to 85%), so the light does not burn BNN away (the mockup he approved, 2026-12-23).
// After new logos: node docs/qa/house-logos.cjs, with new names (the CDN keeps a picture by its name).
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const out = path.resolve(__dirname, '../../public/house')
const from = path.resolve(__dirname, '../../archive/logos/BNN-Sacred-Seals')
const dim = '<div style="position:absolute;inset:0;background:radial-gradient(circle at center,rgb(0 0 0/.38) 211px,rgb(0 0 0/.15) 211.5px)"></div>'
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 })
  for (const [name, finish] of [['seal', 'Gold'], ['seal-white', 'White']])
    for (let i = 1; i <= 5; i++) {
      const file = fs.readdirSync(from).find((f) => f.startsWith(`BNN-Sacred-${i}-`) && f.endsWith(`-${finish}.svg`))
      const svg = fs.readFileSync(path.join(from, file), 'utf8')
      await p.setContent(`<style>body{margin:0;background:#000}svg{position:absolute;inset:22px;width:980px;height:980px}</style>${svg}${finish === 'White' ? dim : ''}`)
      // the ornament's group is the svg's first; the letters keep their own weights
      await p.evaluate(() => document.querySelectorAll('svg > g[stroke] > path').forEach((l) => l.setAttribute('stroke-width', Math.max(2.1, 1.5 * l.getAttribute('stroke-width')))))
      const png = path.join(out, `${name}-${i}.png`)
      await p.screenshot({ path: png })
      execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=80,method=6)', png, png.replace('.png', '.webp')])
      fs.unlinkSync(png)
    }
  await b.close()
})()
