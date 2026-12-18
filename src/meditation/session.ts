/**
 * The meditation room's timeline (approved mockup, 2026-12-18). Everything seen and heard is a function of the
 * session's time, the seconds since Enter, so any moment can be shown again exactly.
 *
 * QA (development, or any address with ?qa): ?at=<s> starts there, ?still holds that moment, ?frames draws only
 * when window.__frame(t) asks (the film recorder), ?auto enters without a tap, ?res=<scale> sets the light's
 * resolution. Always: ?hour=0..23 (the visitor's hour, as the site's), ?motion=reduce, ?gl=off (the CSS light).
 */
const Q = new URLSearchParams(location.search)

export const QA = import.meta.env.DEV || Q.has('qa')
/** Calm motion: the visitor's own setting, or ?motion=reduce. */
export const RM = Q.get('motion') === 'reduce' || (!Q.has('motion') && matchMedia('(prefers-reduced-motion: reduce)').matches)
export const AT = QA ? Math.max(0, Number(Q.get('at')) || 0) : 0
export const STILL = QA && Q.has('still')
export const FRAMES = QA && Q.has('frames')
export const AUTO = QA && Q.has('auto')
export const RES = QA ? Number(Q.get('res')) || 0 : 0
export const GL_OFF = Q.get('gl') === 'off'
/** ?still&enter=0: the door, before Enter. */
export const STILL_IN = Q.get('enter') !== '0'

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const ease = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u))
export const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}

/** The breath: 4 s in, 6 s out (six a minute, the out-breath longer). The first in-breath begins 6 s after Enter. */
export const IN = 4
export const OUT = 6
export const CYCLE = IN + OUT
export const FIRST = 6
export function breathAt(t: number, first = FIRST) {
  if (t < first) return 0
  const u = (t - first) % CYCLE
  return u < IN ? ease(u / IN) : 1 - ease((u - IN) / OUT)
}

/** The return: the bowl twice, the ember becomes morning, the circle comes back around his last words. */
export const RETURN = 300

/** His words (content/meditation.ts ROOM_LINES), one phrase on each out-breath; once more, faintly, while the eyes are
 * closed, and his last sentence again at the return. at: session second; hold: seconds held; level: its brightness. */
export interface Say {
  at: number
  line: 0 | 1 | 2 | 3
  hold: number
  level: number
}
export const SAY: readonly Say[] = [
  { at: 20, line: 0, hold: 14, level: 0.96 },
  { at: 40, line: 1, hold: 14, level: 0.92 },
  { at: 60, line: 2, hold: 14, level: 0.8 },
  { at: 80, line: 3, hold: 17, level: 0.72 },
  { at: 200, line: 2, hold: 12, level: 0.34 },
  { at: RETURN + 20, line: 3, hold: 24, level: 0.96 },
]
/** Her voice comes a moment after the words begin to gather. */
export const VOICE_LAG = 0.35
/** The quiet controls stay on screen from here (after the return). */
export const SETTLED = RETURN + 36

export interface Light {
  /** The door opening past the screen. */
  open: number
  wake: number
  /** The door's light. */
  ringA: number
  /** Towards the ember (eyes closed). */
  dim: number
  /** The return's morning light. */
  dawn: number
  /** The circle again, around his last words. */
  halo: number
  /** The breath, 0..1. */
  b: number
}

/** The room's light at session time t. */
export function lightAt(t: number, entered: boolean): Light {
  if (!entered) return { open: 0, wake: 0, ringA: 1, dim: 0, dawn: 0, halo: 0, b: 0 }
  const back = smooth(RETURN, RETURN + 22, t)
  return {
    open: RM ? 0 : smooth(0, 16, t),
    wake: smooth(0, 10, t),
    // calm motion: the ring fades where it stands instead of travelling
    ringA: RM ? 1 - smooth(0, 4, t) : 1 - smooth(9, 16, t),
    dim: t < RETURN ? smooth(44, 104, t) : 1 - 0.78 * back,
    dawn: back,
    halo: smooth(RETURN + 18, RETURN + 30, t),
    b: breathAt(t),
  }
}
