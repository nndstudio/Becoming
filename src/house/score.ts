/**
 * The House of Light's score (the approved film, 2026-12-22): where the eye stands and what is lit at every moment of
 * his song. Everything is a function of the song's own seconds (`s`; the touch is 0), so the picture and Indie grooves
 * can never part. The beats were measured in his recording (docs/research/house-of-light): the rise from 10.48 s, the
 * hush from 20.6, the drop at 28.04 and 28.44, the strongest hit at 29.24.
 */

/** One picture of the house: scene.ts draws it. Metres; z runs away from the visitor. */
export interface Shot {
  time: number
  eye: number[]
  look: number[]
  roll: number
  shift: number
  fov: number
  ry: number
  /** The doors: how far each leaf has drawn aside, and where they stand (1: behind the visitor). */
  doorA: number
  doorZ: number
  seamI: number
  litL: number[]
  litR: number[]
  ring: number
  fog: number
  rose: number
  beam: number
  beamR: number
  eyeI: number
  lineI: number
  titleA: number
  titleR: number
  titleH: number
  titleZ: number
  expo: number
  rush: number
  ringT: number
  flash: number
  vig: number
  dark: number
}

/** The hall gives way to the wheel (the second hit of the drop). */
export const DROP = 28.44
/** The doors dissolve into the hall: from this second, for this long. */
export const JOIN = 9.25
export const JOIN_FOR = 0.65
/** The light over the wheel has gone (seconds after DROP). */
export const AFTER = 4.7
/** The shorter way in, for a visitor who has been through once: his song from here, the doors opening as it runs to the
    drop; the doors' own seconds (0 to 9.7) pass in SHORT_DOORS. */
export const SHORT_FROM = 22.4
export const SHORT_JOIN = 26.35
const SHORT_DOORS = 4.35
/** With motion off: his song from here, one still of BECOMING, then the wheel. */
export const STILL_FROM = 21
export const STILL_AT = 23.4

const D = -56.01
export const BAYS = 11
export const WINDOWS_L = [0, 2, 4, 6, 8, 0, 2, 4, 6, 8, 0]
export const WINDOWS_R = [1, 3, 5, 7, 9, 1, 3, 5, 7, 9, 1]
// the beat each window lights on, by bay (a computer's and a phone's: each sees different ones)
const LEFT = [10.48, 11.06, 11.68, 12.26, 12.84, 13.64, 14.82, 15.4, 16.0, 16.78, 16.9]
const RIGHT = [10.48, 11.06, 13.64, 14.24, 14.82, 15.4, 16.0, 16.78, 16.9, 17.38, 17.5]
const LEFT_P = [10.48, 10.48, 11.06, 11.68, 12.26, 12.84, 13.64, 14.24, 14.82, 15.4, 16]

const clamp = (x: number) => Math.max(0, Math.min(1, x))
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** A path through keys [second, value, slope?]: monotone between them, so nothing overshoots. */
function keys(...k: number[][]) {
  const n = k.length
  const d: number[] = []
  for (let i = 0; i < n - 1; i++) d[i] = (k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0])
  const m = k.map((p, i) => {
    if (i === 0 || i === n - 1) return p[2] ?? 0
    const [a, b] = [d[i - 1], d[i]]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  return (s: number) => {
    if (s <= k[0][0]) return k[0][1]
    if (s >= k[n - 1][0]) return k[n - 1][1]
    let i = 0
    while (s > k[i + 1][0]) i++
    const h = k[i + 1][0] - k[i][0]
    const t = (s - k[i][0]) / h
    const t2 = t * t
    const t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * k[i + 1][1] + (t3 - t2) * h * m[i + 1]
  }
}

const doorsZ = keys([-3, D + 22.6], [0, D + 21.6], [4, D + 17.5], [7, D + 9], [10, D - 9, -9])
const doorsA = keys([0.15, 0.035], [1, 0.16], [3, 0.9], [6, 3.1], [9, 6.9])
const H = {
  z: keys([9.1, 12, -4], [12, 0.5], [14.2, -12.2], [16.2, -20.6], [18.6, -34], [20.6, -43], [25.2, -45.6], [26.2, -48], [27.1, -60], [27.7, -75], [28.04, -86], [28.46, -96.7, -26]),
  x: keys([11, 0], [14, -3.9], [15.8, -3.4], [18.6, 0]),
  y: keys([25.1, 1.5], [27.3, 15.2]),
  yaw: keys([11.6, 0], [14.1, 0.92], [15.3, 0.9], [17.6, -0.1], [19.4, 0]),
  shift: keys([9.5, 0.23], [14, 0.27], [25.1, 0.27], [27.2, 0]),
  fov: keys([9.5, 0.98], [14.5, 1.0], [20.6, 0.86], [26, 0.86], [28.04, 1.3], [28.46, 1.75]),
  ry: keys([13, 12.2], [20.4, 15.2]),
  rose: keys([9.5, 1.1], [20, 1.1], [21.2, 1.4], [27, 1.3], [28.4, 1.6]),
  rush: keys([26.5, 0], [27.4, 0.1], [28.04, 0.32], [28.46, 0.55]),
  beamR: keys([11.8, 0.35], [14, 1.4], [15.6, 1.4], [18, 0.35]),
  // a phone's own path: it looks from side to side, since it sees one wall at a time
  px: keys([9.5, 3], [12.1, 3.2], [14.5, -3.5], [15.8, -3.2], [17.7, 2.5], [19.9, 0]),
  pyaw: keys([9.5, -0.3], [12.0, -0.4], [14.4, 0.92], [15.4, 0.9], [17.7, -0.32], [19.9, 0]),
}

const DARK = Array<number>(BAYS).fill(0)
const REST: Shot = { time: 0, eye: [0, 0, 0], look: [0, 0, -1], roll: 0, shift: 0, fov: 1, ry: 12.2, doorA: -1, doorZ: 1, seamI: 1, litL: DARK, litR: DARK, ring: 0, fog: 0.014, rose: 1, beam: 1, beamR: 0.35, eyeI: 1, lineI: 0.62, titleA: 0, titleR: 1, titleH: 3, titleZ: 50, expo: 1.35, rush: 0, ringT: 0, flash: 0, vig: 0.4, dark: 0 }

/** Outside: the doors, the seam of light, the touch, the doors drawing aside. `s` below 0 waits for the touch. */
export function doors(s: number, time: number, tall: boolean): Shot {
  const z = doorsZ(s)
  const eye = [0, 1.7, tall ? D + (z - D) * 1.3 : z]
  const breath = s < 0 ? 0.86 + 0.14 * Math.sin(time * 2.1) : 1
  const past = eye[2] < D + 0.6
  return {
    ...REST,
    time,
    eye,
    look: [0, 1.7, -120],
    shift: tall ? 0.16 : 0.3 - 0.05 * smooth(3, 9, s),
    doorZ: past ? 1 : D,
    doorA: past ? -1 : doorsA(s),
    ring: 0.35,
    fog: 0.013 + 0.02 * smooth(0.3, 4, s) - 0.015 * smooth(6.5, 9.3, s),
    rose: 0.6 + 3 * smooth(0.3, 3.5, s) - 0.9 * smooth(6.5, 9.3, s),
    seamI: breath * (1 + (s >= 0 ? 1.2 * Math.exp(-s * 2.5) : 0)),
    ringT: Math.max(0, s),
    expo: 1.35 * (1 + 1.6 * smooth(8.4, 9.7, s)),
    flash: 0.02 * smooth(8.9, 9.6, s),
    rush: 0.9 * smooth(7.8, 9.7, s) ** 1.6,
    dark: 1 - smooth(-3, -2.2, s),
  }
}

/** Inside: his works lit window by window on the beat, the hush, BECOMING, and the flight into the rose. */
export function hall(s: number, time: number, tall: boolean): Shot {
  const turn = tall ? H.pyaw : H.yaw
  const yaw = turn(s)
  const e = 0.02
  const lit = (on: number[], k: number) =>
    on.map((at, b) => {
      const u = s - at
      const off = 20.42 + (10 - b) * 0.05 + k * 0.03
      return u < -0.02 ? 0 : smooth(-0.02, 0.16, u) * (1 + 1.3 * Math.exp(-Math.max(0, u) * 3.2)) * (1 - smooth(0, 0.4, s - off))
    })
  const x = (tall ? H.px : H.x)(s)
  const y = H.y(s)
  const z = H.z(s)
  return {
    ...REST,
    time,
    eye: [x, y, z],
    look: [x + Math.sin(yaw), y, z - Math.cos(yaw)],
    roll: ((turn(s + e) - turn(s - e)) / (2 * e)) * (tall ? 0.025 : 0.045),
    shift: H.shift(s) * (tall ? 0.72 : 1),
    fov: H.fov(s) * (tall ? 1.12 : 1),
    ry: H.ry(s),
    litL: lit(tall ? LEFT_P : LEFT, 0),
    litR: lit(RIGHT, 1),
    rose: H.rose(s),
    beamR: H.beamR(s),
    ring: 0.5 * (1 - smooth(16, 20, s)),
    rush: H.rush(s) + 0.93 * (1 - smooth(9.2, 10.35, s)) ** 1.4,
    lineI: 0.62 - 0.2 * smooth(20, 21.5, s),
    titleZ: -58.6,
    titleH: tall ? 0.97 : 2.08,
    titleA: smooth(21.02, 21.3, s) * (1 - smooth(24.9, 25.55, s)),
    titleR: smooth(21, 22.5, s) * 1.02,
    eyeI: 1 + 0.4 * smooth(22, 28, s),
    expo: 1.35 * (1 + 1.6 * (1 - smooth(9.3, 10.2, s))),
    flash: 1.1 * smooth(28.08, 28.46, s) ** 2,
  }
}

/** What stands on the screen at the song's second `s`: one picture, or two while one dissolves into the other. */
export function score(s: number, time: number, tall: boolean, short: boolean): { shot: Shot; over?: Shot; mix: number } {
  const join = short ? SHORT_JOIN : JOIN
  const mix = clamp((s - join) / JOIN_FOR)
  // the shorter way: the doors' own seconds pass quicker, from the touch
  const out = short ? ((s - SHORT_FROM) / SHORT_DOORS) * 9.7 : s
  if (mix <= 0) return { shot: doors(out, time, tall), mix: 0 }
  if (mix >= 1) return { shot: hall(s, time, tall), mix: 0 }
  return { shot: doors(out, time, tall), over: hall(s, time, tall), mix }
}
