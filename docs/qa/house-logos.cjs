// His five logos as the light at the heart of the House of Light's rose (public/house/logo-<n>.webp, 768 px, his
// Desktop level in his gold on black; src/house/scene.ts shows the day's). After new logos: node docs/qa/house-logos.cjs
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const { mark, drawings } = require('./marks.cjs')
const out = path.resolve(__dirname, '../../public/house')
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 768, height: 768 }, deviceScaleFactor: 1 })
  const n = drawings().marks.length
  for (let i = 0; i < n; i++) {
    await p.setContent(`<body style="margin:0;background:#000;color:#f1e9dc"><div style="padding:32px">${mark(i + 1, 'Desktop', 704)}</div></body>`)
    const png = path.join(out, `logo-${i + 1}.png`)
    await p.screenshot({ path: png })
    execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=82,method=6)', png, png.replace('.png', '.webp')])
    fs.unlinkSync(png)
  }
  await b.close()
})()
