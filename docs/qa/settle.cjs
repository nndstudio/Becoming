// Settled-chapter capture. Needs the dev server on :5199 (npm run dev -- --port 5199).
// Usage: node docs/qa/settle.cjs <width> <height> <dpr> <prefix>
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [w, h, dpr, prefix] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
  await page.addInitScript(() => { window.__QA = true; });
  const logs = [];
  page.on('console', m => { if (m.type() === 'error') logs.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => logs.push('pageerror: ' + e.message));
  await page.goto('http://localhost:5199/?gl=force&quality=high', { waitUntil: 'load' });
  for (let k = 0; k < 120; k++) { await page.waitForTimeout(500); if (await page.evaluate(() => !!window.__becoming?.stage.debug)) break; }
  await page.waitForTimeout(1500);
  await page.keyboard.press('Escape');
  for (let k = 0; k < 60; k++) { await page.waitForTimeout(500); if (await page.evaluate(() => document.querySelector('main').classList.contains('is-revealed'))) break; }
  const tops = await page.evaluate(() => [...document.querySelectorAll('[data-env]')].map(e => e.offsetTop));
  const out = [];
  for (let k = 0; k < tops.length; k++) {
    const y = k === 0 ? 0 : tops[k] + Math.round(+h * 0.3);
    await page.evaluate(y => window.scrollTo(0, y), y);
    let d;
    for (let t = 0; t < 80; t++) {
      await page.waitForTimeout(400);
      d = await page.evaluate(() => window.__becoming.stage.debug);
      if (Math.abs(d.world - k) < 1e-9 && d.intro === 1) break;
    }
    await page.waitForTimeout(800);
    d = await page.evaluate(() => window.__becoming.stage.debug);
    await page.screenshot({ path: `${prefix}-${k}.png` });
    out.push({ k, world: d.world, mix: d.mix, art: d.art, dpr: d.dpr, magnification: d.magnification, corners: d.corners });
    console.log(k, d.art, 'world', d.world, 'mix', d.mix, 'mag', d.magnification.toFixed(3), 'dpr', d.dpr);
  }
  fs.writeFileSync(`${prefix}.json`, JSON.stringify(out, null, 1));
  console.log(logs.join('\n'));
  await browser.close();
})();
