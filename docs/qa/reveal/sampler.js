// The live check of his logo's reveal (src/mark/Reveal.tsx): runs inside the page, in either engine, and on every
// animation frame records what each logo holder (.rv) shows. Faults:
//   both     the still logo and the drawn one at once (a heavier line for a frame);
//   neither  nothing while it should be drawing or standing (a blink);
//   early    the whole logo standing while it waits to be drawn (a flash);
//   letterBoth / letterNeither  a letter's drawn line and his filled letter at once, or neither once its line was seen.
// Seeking never shows these (a paused animation is always exact); only live play does (CLAUDE.md, "No step at the very
// end of a CSS animation that must hold"). Load it before the page's own scripts (Playwright: addInitScript), then read
// window.__live.summary(), .log ([ms, holder, name, still, drawn, run, wait] at every change) and .state().
;(() => {
  if (window.__live) return
  const shown = (el) => {
    if (!el) return null
    const cs = getComputedStyle(el)
    return cs.display !== 'none' && cs.visibility === 'visible'
  }
  const L = (window.__live = { t0: performance.now(), log: [], both: [], neither: [], early: [], gaps: [], frames: 0, letterBoth: [], letterNeither: [], letterSwitches: 0, holders: [] })
  const lastLetter = new Map()
  const last = new Map()
  const name = (h) =>
    h.className.split(' ').filter((c) => !['rv', 'is-run', 'is-wait', 'rv-prop'].includes(c)).join(' ') ||
    (h.parentElement.className.split(' ')[0] + (h.dataset.theme ? ':' + h.dataset.theme : ''))
  let prev = performance.now()
  const tick = () => {
    const now = performance.now()
    const t = Math.round(now - L.t0)
    if (now - prev > 60) L.gaps.push([t, Math.round(now - prev)])
    prev = now
    document.querySelectorAll('.rv').forEach((h) => {
      // a holder that is hidden with its place (the curtain once lifted) shows nothing by right
      if (getComputedStyle(h).visibility !== 'visible') return
      let i = L.holders.indexOf(h)
      if (i < 0) i = L.holders.push(h) - 1
      const s = shown(h.querySelector('.rv-still'))
      const a = shown(h.querySelector('.rv-anim'))
      const r = h.classList.contains('is-run')
      const w = h.classList.contains('is-wait')
      const key = [s, a, r, w].join()
      if (last.get(h) !== key) {
        L.log.push([t, i, name(h), s, a, r, w])
        last.set(h, key)
      }
      if (r && s && a) L.both.push([t, i])
      if (r && s === false && a === false) L.neither.push([t, i])
      if (w && s) L.early.push([t, i])
      if (r && a)
        h.querySelectorAll('.rv-anim .rv-fill').forEach((f, li) => {
          const g = f.previousElementSibling
          const l = g && g.querySelector('.rv-l')
          if (!l) return
          const fs = shown(f)
          const ls = shown(l)
          // a letter's line, once seen, hands over to his fill in the same frame: never both, never neither between
          const seen = lastLetter.get(f) || { line: false, fill: false }
          if (fs && ls) L.letterBoth.push([t, i, li])
          if (!fs && !ls && seen.line) L.letterNeither.push([t, i, li])
          if (!seen.fill && fs) L.letterSwitches++
          lastLetter.set(f, { line: seen.line || ls, fill: seen.fill || fs })
        })
    })
    L.frames++
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  L.now = () => Math.round(performance.now() - L.t0)
  L.state = () =>
    L.holders.map((h, i) => ({
      i,
      name: name(h),
      connected: h.isConnected,
      T: +getComputedStyle(h).getPropertyValue('--T'),
      run: h.classList.contains('is-run'),
      wait: h.classList.contains('is-wait'),
      still: shown(h.querySelector('.rv-still')),
      anim: shown(h.querySelector('.rv-anim')),
      box: (({ left, top, width, height }) => [left, top, width, height].map(Math.round))(h.getBoundingClientRect()),
    }))
  L.summary = () => ({
    frames: L.frames,
    both: L.both.length,
    neither: L.neither.length,
    early: L.early.length,
    letterBoth: L.letterBoth.length,
    letterNeither: L.letterNeither.length,
    letterSwitches: L.letterSwitches,
    gaps: L.gaps.length,
    worstGap: L.gaps.reduce((m, g) => Math.max(m, g[1]), 0),
    firstBoth: L.both.slice(0, 3),
    firstNeither: L.neither.slice(0, 3),
    firstEarly: L.early.slice(0, 3),
  })
})()
