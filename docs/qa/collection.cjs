// Opening-film paintings, the collection bays and the viewer. Usage: node docs/qa/collection.cjs <outdir> [w h]  (dev server on :5199)
const { chromium } = require('playwright');
const OUT = process.argv[2]; const [w, h] = [+process.argv[3] || 1440, +process.argv[4] || 900];
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: w, height: h } });
  await page.addInitScript(() => { window.__QA = true; });
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 200)));
  await page.goto('http://localhost:5199/?gl=force&quality=high', { waitUntil: 'load' });
  for (let k = 0; k < 120; k++) { await page.waitForTimeout(400); if (await page.evaluate(() => document.querySelector('main')?.classList.contains('is-ready'))) break; }
  // The film: one frame per painting.
  const t0 = Date.now();
  for (const [t, name] of [[2600, 'film-1'], [6600, 'film-2'], [10400, 'film-3']]) {
    const wait = t - (Date.now() - t0); if (wait > 0) await page.waitForTimeout(wait);
    await page.screenshot({ path: `${OUT}/${name}.png` });
  }
  console.log('film rect', await page.evaluate(() => window.__rects['film-az']?.magnification));
  await page.evaluate(() => window.__director.go(8, { instant: true }));
  await page.waitForTimeout(5000);
  for (let k = 0; k < 5; k++) {
    if (k) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(4200); }
    await page.screenshot({ path: `${OUT}/becoming-${k}.png` });
    const st = await page.evaluate(() => ({ beat: window.__director.director.beat, hash: location.hash, loaded: [...Array(37).keys()].filter(i => window.__rects['col-' + i]).length, maxMag: Math.max(...Object.entries(window.__rects).filter(([k]) => k.startsWith('col-')).map(([, r]) => r.magnification)) }));
    console.log('beat', JSON.stringify(st));
  }
  // Hover then open a work.
  const btn = page.locator('.collection li.is-current button').nth(2);
  const box = await btn.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 }); await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/collection-hover.png` });
  await btn.click(); await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/viewer.png` });
  const v1 = await page.evaluate(() => { const i = document.querySelector('.viewer img'); return { open: document.querySelector('.viewer')?.open, natural: [i.naturalWidth, i.naturalHeight], shown: [i.clientWidth, i.clientHeight], dpr: devicePixelRatio, label: document.querySelector('.viewer').getAttribute('aria-label') }; });
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500);
  const v2 = await page.evaluate(() => document.querySelector('.viewer').getAttribute('aria-label'));
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  const v3 = await page.evaluate(() => ({ open: !!document.querySelector('.viewer'), focus: document.activeElement?.getAttribute('aria-label')?.slice(0, 30), beat: window.__director.director.beat }));
  console.log('viewer', JSON.stringify(v1), 'next', v2, 'after esc', JSON.stringify(v3));
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
