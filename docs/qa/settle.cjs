// Settled captures of every chapter for visual and fidelity QA (BECOMING 2.0 director).
// Needs the dev server: npx vite --port 5199. Usage:
//   node docs/qa/settle.cjs 1920 1080 1 fhd   → fhd-<i>.png for chapters 0–8, fhd.json
//   node docs/qa/settle.cjs 1440 900 2 mbp
// fhd.json lists, per chapter that hangs a single work, the work's projected
// corners and native-pixel magnification (from window.__rects, DEV only).
const { chromium } = require('playwright');
const fs = require('fs');
const WORK_CHAPTERS = { 1: 'awakening', 4: 'create', 5: 'listen', 6: 'explore', 7: 'believe' };
(async () => {
  const [w, h, dpr, prefix] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
  await page.addInitScript(() => { window.__QA = true; });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:5199/?gl=force&quality=high&life=off#awakening', { waitUntil: 'load' });
  for (let k = 0; k < 120; k++) { await page.waitForTimeout(500); if (await page.evaluate(() => document.querySelector('main')?.classList.contains('is-ready'))) break; }
  await page.waitForTimeout(3000);
  const out = [];
  for (let i = 0; i < 9; i++) {
    await page.evaluate((i) => window.__director.go(i, { instant: true }), i);
    await page.waitForTimeout(3500); // camera arrival + typography
    await page.screenshot({ path: `${prefix}-${i}.png` });
    const key = WORK_CHAPTERS[i];
    if (key) {
      const r = await page.evaluate((k) => window.__rects[k], key);
      out.push({ k: i, key, ...r });
      console.log(i, key, r.art, 'mag', r.magnification.toFixed(3), 'dpr', r.dpr);
    } else console.log(i);
  }
  fs.writeFileSync(`${prefix}.json`, JSON.stringify(out, null, 1));
  if (errors.length) console.log('errors', errors);
  await browser.close();
})();
