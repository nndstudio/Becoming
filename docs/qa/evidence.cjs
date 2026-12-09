// Behavioural evidence for the architecture: transitions, interactions, film, audio.
// Usage: node docs/qa/evidence.cjs <outdir> [stage,stage,…]   (dev server on :5199)
// Fixtures (generated, not footage; not committed), next to this script:
//   ffmpeg -f lavfi -i testsrc2=size=1280x720:rate=30 -vf drawtext=text='TEST SIGNAL - NOT FOOTAGE' -t 12 testclip.webm
//   a 12 s WAV of 110 Hz pulses at 2 Hz over a 440 Hz bed → testtrack.wav
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2] || 'ev';
fs.mkdirSync(OUT, { recursive: true });
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
const report = {};
const ONLY = (process.argv[3] || '').split(',').filter(Boolean).map(Number);
const want = n => !ONLY.length || ONLY.includes(n);
const T0 = Date.now();
const stamp = m => console.log(((Date.now() - T0) / 1000).toFixed(1) + 's', m);
const log = (k, v) => { report[k] = v; console.log(k, JSON.stringify(v)); };

async function open(browser, { w = 1440, h = 900, query = '', hash = '', reduced = false, clip = false } = {}) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, ...(reduced ? { reducedMotion: 'reduce' } : {}) });
  await page.addInitScript(() => { window.__QA = true; });
  page.__errors = [];
  page.on('pageerror', e => page.__errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') page.__errors.push(m.text().slice(0, 200)); });
  if (clip) await page.route(u => new URL(u).pathname === '/qa/testclip.webm', r => r.fulfill({ path: path.join(__dirname, 'testclip.webm'), contentType: 'video/webm' }));
  await page.goto(`http://localhost:5199/?gl=force&quality=high${query}${hash}`, { waitUntil: 'load' });
  for (let k = 0; k < 120; k++) { await page.waitForTimeout(400); if (await page.evaluate(() => document.querySelector('main').classList.contains('is-ready'))) break; }
  await page.waitForTimeout(4000);
  stamp('opened ' + hash + query);
  return page;
}
const settle = async (page) => {
  for (let t = 0; t < 80; t++) { await page.waitForTimeout(300); if (await page.evaluate(() => !window.__director.director.busy)) break; }
  await page.waitForTimeout(1600);
};
const go = async (page, i, origin) => { await page.evaluate(([i, o]) => window.__director.go(i, o ? { origin: o } : {}), [i, origin]); await settle(page); };
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png` });

(async () => {
  const browser = await chromium.launch({ args: ARGS });

  // 1. A transition, frozen at three points (I listen → I explore, from the right).
  if (want(1)) { stamp('stage 1');
    const page = await open(browser, { hash: '#listen' });
    for (const target of [0.3, 0.5, 0.7]) {
      await page.evaluate((t) => window.__director.pose(5, 6, t, { x: 0.85, y: 0.35 }), target);
      await page.waitForTimeout(1500);
      const t = await page.evaluate(() => window.__director.director.t);
      await shot(page, `transition-${Math.round(target * 100)}`);
      log(`transition t≈${target}`, { t: +t.toFixed(3) });
    }
    await page.evaluate(() => window.__director.release());
    await settle(page);
    log('transition released', { to: await page.evaluate(() => window.__director.director.to) });
    await page.close();
  }

  // 2. Awakening: the visitor looks around — the type layers separate.
  if (want(2)) { stamp('stage 2');
    const page = await open(browser, { hash: '#awakening' });
    for (const [name, x] of [['awakening-look-left', 40], ['awakening-look-right', 1400]]) {
      await page.mouse.move(x, 450, { steps: 8 });
      await page.waitForTimeout(2600);
      await shot(page, name);
    }
    log('awakening parallax', { cam: await page.evaluate(() => window.__scenes[1].camera.position.toArray().map(v => +v.toFixed(3))) });
    await page.close();
  }

  // 3. I create: drag to walk around the work.
  if (want(3)) { stamp('stage 3');
    const page = await open(browser, { hash: '#create' });
    await page.mouse.move(900, 450);
    await page.mouse.down();
    await page.mouse.move(560, 430, { steps: 20 });
    await page.waitForTimeout(1800);
    await shot(page, 'create-drag');
    await page.mouse.up();
    log('create orbit', { cam: await page.evaluate(() => window.__scenes[4].camera.position.toArray().map(v => +v.toFixed(3))), rect: await page.evaluate(() => window.__rects.create.magnification) });
    await page.close();
  }

  // 4. I listen: sound on, cross the string, read the analyser.
  if (want(4)) { stamp('stage 4');
    const page = await open(browser, { hash: '#listen' });
    await page.click('text=Sound off');
    await page.click('.sound-toggle');
    await page.click('.sound-head button');
    await page.mouse.move(500, 560);
    await page.waitForTimeout(300);
    await page.mouse.move(520, 780, { steps: 4 });
    await page.waitForTimeout(120);
    await shot(page, 'listen-pluck');
    let peak = 0;
    for (let k = 0; k < 10; k++) { peak = Math.max(peak, await page.evaluate(() => window.__audio.levels.rms)); await page.waitForTimeout(60); }
    log('listen pluck', { audioEnabled: await page.evaluate(() => window.__audio.enabled), peakRms: +peak.toFixed(3) });
    await page.close();
  }

  // 5. I explore: the visitor's light at two places.
  if (want(5)) { stamp('stage 5');
    const page = await open(browser, { hash: '#explore' });
    for (const [name, x, y] of [['explore-light-a', 1150, 240], ['explore-light-b', 250, 700]]) {
      await page.mouse.move(x, y, { steps: 6 });
      await page.waitForTimeout(2200);
      await shot(page, name);
    }
    await page.close();
  }

  // 6. I believe: stillness brightens the shaft.
  if (want(6)) { stamp('stage 6');
    const page = await open(browser, { hash: '#believe' });
    await page.mouse.move(700, 450);
    await page.waitForTimeout(800);
    await shot(page, 'believe-moving');
    await page.waitForTimeout(13000);
    await shot(page, 'believe-still');
    log('believe shaft', { gain: await page.evaluate(() => { let g = 0; window.__scenes[7].scene.traverse(o => { if (o.material?.uniforms?.uShaft) g = o.material.uniforms.uShaft.value.w; }); return +g.toFixed(3); }) });
    await page.close();
  }

  // 7. Still becoming: point at a work, then choose it.
  if (want(7)) { stamp('stage 7');
    const page = await open(browser, { hash: '#becoming' });
    const box = await page.locator('.works li').nth(1).boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
    await page.waitForTimeout(1500);
    await shot(page, 'becoming-hover');
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(900);
    await shot(page, 'becoming-choose');
    await settle(page);
    log('becoming choose', { now: await page.evaluate(() => window.__director.director.to), hash: await page.evaluate(() => location.hash) });
    await page.close();
  }

  // 8. Navigation by input: wheel, keys, reel, hash.
  if (want(8)) { stamp('stage 8');
    const page = await open(browser, { hash: '#awakening' });
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 120);
    await settle(page);
    const afterWheel = await page.evaluate(() => window.__director.director.to);
    await page.keyboard.press('ArrowDown');
    await settle(page);
    const afterKey = await page.evaluate(() => window.__director.director.to);
    await page.click('.reel li:nth-child(6) button');
    await settle(page);
    const afterReel = await page.evaluate(() => [window.__director.director.to, location.hash]);
    // A burst of wheel momentum must move only one chapter.
    const tb = Date.now(); for (let k = 0; k < 30; k++) { await page.mouse.wheel(0, 80); await page.waitForTimeout(16); } const burstMs = Date.now() - tb;
    await settle(page);
    const afterBurst = await page.evaluate(() => window.__director.director.to);
    log('navigation', { start: 1, afterWheel, afterKey, afterReel, afterBurstFromReel: afterBurst, burstMs, live: await page.locator('[aria-live]').innerText() });
    await page.close();
  }

  // 9. Opening film with a test clip (development-only ?film=): pipeline + auto-advance.
  if (want(9)) { stamp('stage 9');
    const page = await open(browser, { query: '&film=/qa/testclip.webm', clip: true });
    await page.waitForTimeout(2500);
    await shot(page, 'film-testclip');
    const v = await page.evaluate(() => { const r = window.__scenes[0]; let u; r.scene.traverse(o => { if (o.material?.uniforms?.uMap) u = o.material.uniforms; }); const tex = u.uMap.value; return { hasTexture: !!tex, isVideo: tex?.isVideoTexture, w: tex?.image?.videoWidth, h: tex?.image?.videoHeight, t: tex?.image?.currentTime }; });
    log('film test clip', v);
    const t0 = Date.now();
    for (let k = 0; k < 80; k++) { await page.waitForTimeout(500); if (await page.evaluate(() => window.__director.director.to) === 1) break; }
    log('film auto-advance', { seconds: +((Date.now() - t0) / 1000 + 4).toFixed(1), clipSeconds: 12 });
    await page.close();
  }

  // 10. Opening film without footage: the honest title sequence.
  if (want(10)) { stamp('stage 10');
    const page = await open(browser, {});
    await page.waitForTimeout(1200);
    await shot(page, 'film-no-footage');
    await page.close();
  }

  // 11. Audio engine with a recording (?audio=local): levels drive the scene.
  if (want(11)) { stamp('stage 11');
    const page = await open(browser, { hash: '#believe', query: '&audio=local' });
    await page.click('text=Sound off');
    await page.setInputFiles('.sound-file input', path.join(__dirname, 'testtrack.wav'));
    await page.click('.sound-head button');
    await page.waitForTimeout(1500);
    const samples = [];
    for (let k = 0; k < 24; k++) { samples.push(await page.evaluate(() => { const l = window.__audio.levels; return [+l.rms.toFixed(3), +l.low.toFixed(3), +l.onset.toFixed(3)]; })); await page.waitForTimeout(50); }
    log('audio levels (rms, low, onset) every 50 ms', { source: await page.evaluate(() => window.__audio.source), samples });
    await page.close();
  }

  // 12. Reduced motion: starts at the awakening, short dissolves, no film autoplay.
  if (want(12)) { stamp('stage 12');
    const page = await open(browser, { reduced: true });
    const start = await page.evaluate(() => window.__director.director.to);
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(300);
    await shot(page, 'reduced-midway');
    await settle(page);
    await shot(page, 'reduced-prologue');
    log('reduced motion', { start, now: await page.evaluate(() => window.__director.director.to) });
    await page.close();
  }

  // 13. Editorial edition (no WebGL).
  if (want(13)) { stamp('stage 13');
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto('http://localhost:5199/?gl=off', { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/editorial.png`, fullPage: true });
    await page.close();
  }

  // 14. Phone, portrait.
  if (want(14)) { stamp('stage 14');
    const page = await open(browser, { w: 390, h: 844, hash: '#awakening' });
    for (const [i, name] of [[1, 'awakening'], [2, 'prologue'], [3, 'beginning'], [5, 'listen'], [7, 'believe'], [8, 'becoming']]) {
      await go(page, i);
      await shot(page, `phone-${name}`);
    }
    await page.close();
  }

  // 15. II The Beginning: five movements (beats), the strings, the reading panel.
  if (want(15)) { stamp('stage 15');
    const page = await open(browser, { hash: '#beginning' });
    const beats = [];
    for (let k = 0; k < 5; k++) {
      if (k) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(3200); }
      const st = await page.evaluate(() => ({ to: window.__director.director.to, beat: window.__director.director.beat, hash: location.hash, current: document.querySelector('.movement.is-current h3')?.textContent, visible: [...document.querySelectorAll('.movement')].filter(m => getComputedStyle(m).visibility === 'visible').length }));
      beats.push(st);
      await shot(page, `beginning-${k + 1}`);
    }
    log('beginning movements via ArrowDown', beats);
    // One more ArrowDown leaves the chapter; ArrowUp from the next returns to movement 5.
    await page.keyboard.press('ArrowDown'); await settle(page);
    const after = await page.evaluate(() => [window.__director.director.to, window.__director.director.beat]);
    await page.keyboard.press('ArrowUp'); await settle(page);
    const back = await page.evaluate(() => [window.__director.director.to, window.__director.director.beat, location.hash]);
    log('beginning boundaries', { afterLastMovement: after, backFromCreate: back });
    // Movement 2: sound on, cross the strings.
    await page.evaluate(() => window.__director.setBeat(1)); await page.waitForTimeout(3000);
    await page.click('text=Sound off');
    await page.click('.sound-toggle');
    await page.click('.sound-head button');
    await page.mouse.move(700, 520); await page.waitForTimeout(300);
    await page.mouse.move(720, 820, { steps: 6 });
    await page.waitForTimeout(140);
    await shot(page, 'beginning-strings-pluck');
    let peak = 0;
    for (let k = 0; k < 10; k++) { peak = Math.max(peak, await page.evaluate(() => window.__audio.levels.rms)); await page.waitForTimeout(60); }
    log('beginning strings', { peakRms: +peak.toFixed(3) });
    // The complete text, without animation: open the reading panel.
    await page.click('.movement.is-current summary');
    await page.waitForTimeout(600);
    await shot(page, 'beginning-read');
    log('beginning read panel', await page.evaluate(() => ({ open: document.querySelector('.movement.is-current details').open, paragraphs: document.querySelectorAll('.movement.is-current .movement-text p').length, allParagraphsInDom: document.querySelectorAll('.ch-beginning .movement-text p').length })));
    // Deep link to a movement.
    await page.goto('http://localhost:5199/?gl=force&quality=high#beginning-4', { waitUntil: 'load' });
    await page.waitForTimeout(9000);
    log('beginning deep link #beginning-4', await page.evaluate(() => [window.__director.director.to, window.__director.director.beat]));
    await shot(page, 'beginning-deeplink-4');
    log('errors', page.__errors);
    await page.close();
  }

  fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));
  await browser.close();
})();
