/**
 * One heartbeat for the whole exhibition (the artist, 2026-12-10: "add
 * animations to the heart beat in the images"). The red hearts in his works
 * (content/life.ts, effect 'beat') swell and glow on it; in Chapter V, with
 * sound on, it is the heartbeat the visitor hears (audio/breaking.ts marks
 * each beat), so picture and sound beat together. Otherwise it keeps its own
 * slow time. No three.js here: read by gl/kit.ts.
 */
export const heart = {
  /** Beats a minute when nothing marks them. */
  bpm: 48,
  /** performance.now() of the last beat. */
  last: -1e9,
  /** True while the sound marks the beats. */
  heard: false,
  mark(at = performance.now()) {
    heart.last = at
    heart.heard = true
  },
}

const lub = (x: number) => (x < 0 ? 0 : (1 - Math.exp(-x * 40)) * Math.exp(-x * 7))

/** The heart's swell now, 0..1: lub, then dub. */
export function heartEnvelope(now = performance.now()) {
  const period = 60000 / heart.bpm
  if (now - heart.last > period * (heart.heard ? 2.5 : 1)) {
    heart.heard = false
    heart.last = now
  }
  const x = (now - heart.last) / 1000
  return Math.min(1, lub(x) * 1.6 + lub(x - 0.27) * 1.0)
}
