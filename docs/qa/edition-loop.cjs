// The whole loop on the editorial edition (Chromium): home → a story → back to the wheel by its name → another story,
// by every way there is, with interruptions; fails on a move left half made (the artist, 2026-12-21: "it sticks").
// With the dev server running (it reads the DEV handle window.__edition):
//   NODE_PATH=$(npm root -g) node docs/qa/edition-loop.cjs [computer|phone|reduced] [port, 5173]
// Pictures go to $OUT (the system's temporary folder by default).
const { chromium } = require('playwright')

const MODE = process.argv[2] || 'computer'
const PORT = process.argv[3] || '5173'
const URL0 = `http://127.0.0.1:${PORT}/?gl=off&house=off`
const OUT = process.env.OUT || require('node:os').tmpdir()
const log = (...a) => console.log(...a)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let fails = 0
const ok = (cond, what, extra) => {
  if (cond) log('  ok  ', what)
  else {
    fails++
    log('  FAIL', what, extra === undefined ? '' : JSON.stringify(extra))
  }
}

;(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const phone = MODE === 'phone'
  const ctx = await browser.newContext(
    phone
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' }
      : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: MODE === 'reduced' ? 'reduce' : 'no-preference' },
  )
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message).slice(0, 400)))
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 300)))
  await page.goto(URL0, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!window.__edition && !!document.querySelector('.ed .w'), null, { timeout: 30000 })
  await page.evaluate(() => window.__audio?.disable?.())
  // the opening's curtain over the edition (ed/Opening.tsx): its hold, then its lift
  await page.waitForFunction(() => !document.querySelector('.curtain'), null, { timeout: 15000 })

  const state = () =>
    page.evaluate(() => {
      const e = window.__edition
      const s = e.st
      const ed = document.querySelector('.ed')
      return {
        view: e.live.view,
        busy: s.busy,
        hard: s.hard,
        move: s.move,
        pos: s.pos,
        story: s.story,
        queued: s.queued,
        next: !!s.next,
        hash: location.hash,
        turning: ed.classList.contains('is-turning'),
        cover: getComputedStyle(document.querySelector('.ed-cover')).visibility,
        placed: document.querySelector('.ed-picks')?.hasAttribute('data-placed') ?? null,
        picks: [...document.querySelectorAll('.ed-pick')].map((b) => +b.dataset.pick),
        mode: e.wheel?.mode,
        active: e.wheel?.active,
        y: Math.round(scrollY),
      }
    })
  // waits for the move under way to end; reports a move left half made
  const settle = async (what, ms = 15000) => {
    const t0 = Date.now()
    try {
      await page.waitForFunction(
        () => {
          const e = window.__edition
          const ed = document.querySelector('.ed')
          return !e.st.busy && !ed.classList.contains('is-turning') && getComputedStyle(document.querySelector('.ed-cover')).visibility === 'hidden'
        },
        null,
        { timeout: ms, polling: 50 },
      )
    } catch {
      const s = await state()
      ok(false, `${what}: settles within ${ms} ms (STUCK)`, s)
      return s
    }
    await sleep(120)
    const s = await state()
    log(`  .. ${what}: settled in ${Date.now() - t0} ms`, JSON.stringify({ view: s.view, pos: s.pos, story: s.story, hash: s.hash, placed: s.placed, picks: s.picks }))
    return s
  }
  const key = async (k) => {
    await page.keyboard.press(k)
  }
  // the centre of story k's name on the wheel (what the visitor would click or tap)
  const nameAt = (k) =>
    page.evaluate((k) => {
      const host = document.querySelector('.ed-wheel:not(.ed-wheel-night)')
      const el = window.__edition.live.phone ? host.querySelector('.w-footname') : host.querySelectorAll('.w-iname')[k]
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }
    }, k)
  // what a click at each of a name's points would hit: the target for story k, at its centre and its ends
  const hits = (k) =>
    page.evaluate((k) => {
      const host = document.querySelector('.ed-wheel:not(.ed-wheel-night)')
      const el = window.__edition.live.phone ? host.querySelector('.w-footname') : host.querySelectorAll('.w-iname')[k]
      const r = el.getBoundingClientRect()
      const pts = [
        [r.left + r.width / 2, r.top + r.height / 2],
        [r.left + 3, r.top + r.height / 2],
        [r.right - 3, r.top + r.height / 2],
      ]
      return pts.map(([x, y]) => {
        const h = document.elementFromPoint(x, y)
        return h?.classList.contains('ed-pick') ? +h.dataset.pick : h ? h.className?.baseVal ?? h.className : null
      })
    }, k)
  const tapAt = async (p) => {
    if (phone) await page.touchscreen.tap(p.x, p.y)
    else await page.mouse.click(p.x, p.y)
  }
  const clickEnter = async () => {
    const b = await page.$('.ed-go')
    const r = await b.boundingBox()
    await tapAt({ x: r.x + r.width / 2, y: r.y + r.height / 2 })
  }
  // a swipe up on a phone (the wheel's next story), as a finger does: the ring follows the finger (2026-12-21), so the
  // finger goes up one story's arc of the ring (at the arrival, any swipe is the step to the first story) and is held
  // a moment before it lifts, so the wheel does not glide on
  const cdp = phone ? await ctx.newCDPSession(page) : null
  const swipe = async () => {
    const x = 195
    const y0 = 520
    const dy = -(await page.evaluate(() => (Math.PI / 6) * 112 * window.__edition.wheel.pose.s))
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] })
    for (let k = 1; k <= 8; k++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + (dy * k) / 8 }] })
      await sleep(16)
    }
    await sleep(120)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const turnWheel = async (n = 1) => {
    for (let k = 0; k < n; k++) {
      if (phone) await swipe()
      else await page.mouse.wheel(0, 120)
      await sleep(phone ? 1100 : 1100)
    }
  }

  log(`== ${MODE} ${phone ? '390x844 touch' : '1440x900'} on :${PORT}`)
  let s = await settle('the arrival')
  ok(s.view === 'home' && s.pos === 0, 'home page at the arrival', s)

  // 1. turn the wheel, go in
  await turnWheel(3)
  s = await settle('three turns')
  ok(s.view === 'home' && s.pos === 3, 'the wheel turned three stories', s)
  const first = s.active
  await clickEnter()
  s = await settle('Enter the story')
  ok(s.view === 'story' && s.story === first, `in story ${first}`, s)
  ok(s.placed === true, 'the wheel takes a tap again', s)
  ok(phone ? s.picks.join() === `${first}` : s.picks.join() === `${(first + 11) % 12},${first},${(first + 1) % 12}`, 'its names are targets', s.picks)
  for (const k of s.picks) {
    const h = await hits(k)
    ok(h.every((x) => x === k), `a click on story ${k}'s name reaches its target (centre and ends)`, h)
  }
  await page.screenshot({ path: `${OUT}/${MODE}-1-story.png` })

  // 2. back to the wheel by its name
  await sleep(600)
  await tapAt(await nameAt(first))
  s = await settle('back to the wheel by the story name')
  ok(s.view === 'home' && s.active === first, `the wheel, turned to story ${first}`, s)
  ok(s.placed === false, 'no targets on the home page', s)
  await page.screenshot({ path: `${OUT}/${MODE}-2-wheel.png` })

  // 3. the wheel turns from there, and another story goes in
  await turnWheel(1)
  s = await settle('one turn after coming back')
  ok(s.view === 'home' && s.active === (first + 1) % 12, 'the wheel turns again (not stuck)', s)
  const second = s.active
  await clickEnter()
  s = await settle('Enter another story')
  ok(s.view === 'story' && s.story === second, `in story ${second}`, s)

  if (!phone) {
    // 4. a neighbour's name: straight into it
    const nx = (second + 1) % 12
    await tapAt(await nameAt(nx))
    s = await settle('the next name')
    ok(s.view === 'story' && s.story === nx && s.placed, `next story ${nx} by its name`, s)
    const pv = (nx + 11) % 12
    await tapAt(await nameAt(pv))
    s = await settle('the previous name')
    ok(s.view === 'story' && s.story === pv && s.placed, `previous story ${pv} by its name`, s)
  }

  // 5. the logo: the arrival, and the wheel turns
  await page.click('.ed-mark')
  s = await settle('the logo')
  ok(s.view === 'home' && s.pos === 0, 'the logo: the arrival', s)
  await turnWheel(2)
  s = await settle('two turns after the logo')
  ok(s.view === 'home' && s.pos === 2, 'the wheel turns after the logo', s)

  // 6. browser Back: into the story read before, then Back again
  await page.goBack()
  s = await settle('browser Back')
  log('  .. after Back', s.view, s.story, s.hash)
  ok((s.view === 'story') === !!s.hash && s.placed === (s.view === 'story'), 'Back lands whole (view follows the address)', s)

  // 7. the Menu: a story, then The navigation
  const menuStory = 5
  await page.click('.ed-ctl button[aria-haspopup="dialog"]')
  await page.waitForSelector('.edm', { state: 'visible', timeout: 8000 })
  await sleep(900)
  await page.click(`.edm-row[data-i="${menuStory}"] button`)
  // the Menu's own spread and title first (B2), then the edition opens the story under it
  await page.waitForFunction(() => !document.querySelector('dialog.edm[open]'), null, { timeout: 20000 })
  s = await settle('a story from the Menu', 20000)
  ok(s.view === 'story' && s.story === menuStory && s.placed, `the Menu's story ${menuStory}`, s)
  await page.click('.ed-ctl button[aria-haspopup="dialog"]')
  await page.waitForSelector('.edm', { state: 'visible', timeout: 8000 })
  await sleep(900)
  const navBtn = await page.evaluateHandle(() => [...document.querySelectorAll('.edm button, .edm a')].find((b) => /navigation/i.test(b.textContent)))
  if (navBtn.asElement()) {
    await navBtn.asElement().click()
    await page.waitForFunction(() => !document.querySelector('dialog.edm[open]'), null, { timeout: 20000 })
    s = await settle('the Menu: The navigation', 20000)
    ok(s.view === 'home' && s.active === menuStory, 'The navigation: the wheel at the story read', s)
  } else ok(false, 'the Menu has The navigation')

  // 8. interruptions
  // a. a turn, then Enter at once: the story being turned to
  await turnWheel(1)
  await sleep(80)
  if (!phone) {
    // the keys act on the page, not on a control that has focus (the Menu's button has it back after the Menu)
    await page.evaluate(() => document.activeElement?.blur?.())
    await key('ArrowDown')
    await sleep(60)
    await key('Enter')
  } else {
    await swipe()
    await sleep(120)
    await clickEnter()
  }
  s = await settle('a turn, then Enter at once')
  ok(s.view === 'story', 'Enter during a turn goes in (not dropped)', s)
  // b. a story's name, then the logo at once
  await sleep(400)
  const st0 = s.story
  if (!phone) {
    await tapAt(await nameAt((st0 + 1) % 12))
    await sleep(150)
    await page.click('.ed-mark', { force: true }).catch(() => {})
  } else {
    await tapAt(await nameAt(st0))
    await sleep(150)
    await page.click('.ed-mark', { force: true }).catch(() => {})
  }
  s = await settle('a name, then the logo at once')
  ok(s.view === 'home', 'ends at home, whole', s)
  // c. back into a story, then the story's name and turns at once
  // at the arrival there is no Enter: a turn first
  if ((await state()).pos === 0) {
    await turnWheel(1)
    await settle('a turn from the arrival')
  }
  await clickEnter()
  s = await settle('in again')
  ok(s.view === 'story', 'in again', s)
  const st1 = s.story
  await tapAt(await nameAt(st1))
  for (let k = 0; k < 3; k++) {
    await sleep(250)
    if (phone) await swipe()
    else await page.mouse.wheel(0, 120)
  }
  s = await settle('the wheel, then turns at once', 20000)
  ok(s.view === 'home' && s.pos > 0, 'the turns asked while it came back are taken', s)
  // d. many clicks on the next name
  if ((await state()).pos === 0) {
    await turnWheel(1)
    await settle('a turn from the arrival')
  }
  await clickEnter()
  s = await settle('in once more')
  ok(s.view === 'story', 'in once more', s)
  if (!phone) {
    const st2 = s.story
    const p = await nameAt((st2 + 1) % 12)
    // as a browser counts them: five quick clicks at one place are clicks one to five of a run (event.detail)
    await page.mouse.move(p.x, p.y)
    for (let k = 0; k < 5; k++) {
      await page.mouse.down({ clickCount: k + 1 })
      await page.mouse.up({ clickCount: k + 1 })
      await sleep(70)
    }
    s = await settle('five clicks on the next name')
    ok(s.view === 'story' && s.story === (st2 + 1) % 12, 'five clicks: one story on', s)
  }

  // e. into a dark story (its night spreads first), then the logo at once (the old code left the story on screen with the
  // home wheel stranded over it)
  await page.click('.ed-mark')
  s = await settle('home for the dark story')
  await page.evaluate(() => document.activeElement?.blur?.())
  for (let k = 0; k < 9 && (await state()).active !== 9; k++) {
    await turnWheel(1)
    await settle('turning to The Breaking')
  }
  ok((await state()).active === 9, 'the wheel at The Breaking', await state())
  await clickEnter()
  await sleep(300)
  await page.click('.ed-mark', { force: true }).catch(() => {})
  s = await settle('a dark story, then the logo at once', 20000)
  ok(s.view === 'home' && s.mode === 'home', 'ends at home, whole (no story under the wheel)', s)
  const storyShown = await page.evaluate(() => !!document.querySelector('.ed-reading'))
  ok(!storyShown, 'no story left on screen under the home page')
  // f. a story into the next, then Back at once (the old code stranded the home wheel over the next story)
  await turnWheel(1)
  await settle('one turn')
  await clickEnter()
  s = await settle('into a story again')
  const st3 = s.story
  if (!phone) {
    await tapAt(await nameAt((st3 + 1) % 12))
  } else {
    await page.evaluate((k) => window.__edition.fns.current.ask(() => window.__edition.fns.current.turn(k, 'scrolled')), (st3 + 1) % 12)
  }
  await sleep(300)
  await page.goBack()
  s = await settle('a story into the next, then Back at once', 20000)
  ok(s.mode === (s.view === 'home' ? 'home' : phone ? 'foot' : 'index') && (s.view === 'story') === !!s.hash, 'Back lands whole (the wheel in its place for the view)', s)
  if (s.view === 'home') {
    await turnWheel(1)
    await settle('a turn after it')
    await clickEnter()
    s = await settle('in once more after Back')
  }

  // 9. a story's end carries on into the next (Carry), and the wheel takes a tap there
  const before = s.story
  for (let k = 0; k < 80; k++) {
    if (phone) await page.evaluate(() => scrollBy(0, innerHeight * 0.8))
    else await page.mouse.wheel(0, 900)
    await sleep(140)
    const now = await state()
    if (now.story !== before) break
  }
  s = await settle('a story carried on into the next', 20000)
  ok(s.view === 'story' && s.story === (before + 1) % 12 && s.placed, `story ${before} carried on into ${(before + 1) % 12}; the wheel takes a tap`, s)

  await page.screenshot({ path: `${OUT}/${MODE}-9-end.png` })
  log(errors.length ? `  page errors:\n  ${errors.join('\n  ')}` : '  no page errors')
  log(`== ${MODE}: ${fails} failed`)
  await browser.close()
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.error(e)
  process.exit(2)
})
