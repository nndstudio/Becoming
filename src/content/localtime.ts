/**
 * The visitor's own hour (the treatment, 2026-12-10): Chapter II's light
 * follows the time where the visitor is. Morning light comes low from the
 * left, warm and pink; midday is clear; late afternoon is gold from the
 * right; night is moonlight, cool and narrow. Read from the browser's
 * clock only; nothing is sent anywhere. QA: `?hour=0..23`.
 */
export type Hour = 'dawn' | 'day' | 'gold' | 'night'

export interface HourLight {
  hour: Hour
  /** Sky (top), and the light's colour, mixed into each world's own mood by `mix`. */
  sky: string
  shaft: string
  mix: number
  /** Added to the light's angle (radians): low from the east in the morning, the west in the evening. */
  lean: number
  /** The light's width and strength, times. */
  width: number
  energy: number
}

const LIGHTS: Record<Hour, HourLight> = {
  dawn: { hour: 'dawn', sky: '#5a2440', shaft: '#ffa08c', mix: 0.5, lean: 0.28, width: 1.1, energy: 0.9 },
  day: { hour: 'day', sky: '#3a3426', shaft: '#fff4dc', mix: 0.2, lean: 0, width: 1.15, energy: 1 },
  gold: { hour: 'gold', sky: '#5c2e06', shaft: '#ffb040', mix: 0.5, lean: -0.28, width: 1.05, energy: 1 },
  night: { hour: 'night', sky: '#0a1a44', shaft: '#a9c4ff', mix: 0.62, lean: 0.1, width: 0.8, energy: 0.85 },
}

export function localHour(): number {
  const q = new URLSearchParams(location.search).get('hour')
  const h = q !== null ? Number(q) : new Date().getHours()
  return Number.isFinite(h) ? ((Math.floor(h) % 24) + 24) % 24 : 12
}

export function hourLight(h = localHour()): HourLight {
  return LIGHTS[h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 16 ? 'day' : h >= 16 && h < 20 ? 'gold' : 'night']
}
