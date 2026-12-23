// His five logos as the light at the heart of the House of Light's rose, 768 px on black (src/house/scene.ts shows the
// day's): public/house/logo-<n>.webp in his gold, his Desktop level, by day; logo-white-<n>.webp in his white by night
// (src/mark/turn.ts NIGHT). The white has his small sizes' heavier lines, so the whole figure reads in the glass, and is
// dimmed (its letters to 62%, its figure to 85%), so the light does not burn BNN away (the mockup he approved,
// 2026-12-23). After new logos: node docs/qa/house-logos.cjs
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const { mark, drawings } = require('./marks.cjs')
const out = path.resolve(__dirname, '../../public/house')
const SETS = [
  ['logo', 'Desktop', 'gold', ''],
  ['logo-white', 'Mobile', 'white', '<div style="position:absolute;inset:0;background:radial-gradient(circle at center,rgb(0 0 0/.38) 211px,rgb(0 0 0/.15) 211.5px)"></div>'],
]
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 768, height: 768 }, deviceScaleFactor: 1 })
  const n = drawings().marks.length
  for (const [name, level, finish, dim] of SETS)
    for (let i = 0; i < n; i++) {
      await p.setContent(`<body style="margin:0;background:#000;color:#f1e9dc"><div style="padding:32px">${mark(i + 1, level, 704, finish)}</div>${dim}</body>`)
      const png = path.join(out, `${name}-${i + 1}.png`)
      await p.screenshot({ path: png })
      execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=82,method=6)', png, png.replace('.png', '.webp')])
      fs.unlinkSync(png)
    }
  await b.close()
})()
