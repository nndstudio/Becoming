/**
 * The guide's colour, matched to the story on screen (the artist, 2026-12-11:
 * "have the bot color change to match each story"): the more vivid of the
 * work's own two colours (content/palettes.ts, read from its pixels), lifted
 * to glow; for Chapter II, each world's own light (the ring colour of its
 * mood in gl/sets/Resonance.ts, the ocean its sea). Null where a work has no
 * colour to speak of (the guide keeps the chapter's accent).
 */
import { PALETTES } from './palettes'

const hsl = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
  let h = 0
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [(h * 60 + 360) % 360, s, l] as const
}

/** The work's most vivid colour, lifted to glow, as an hsl() string. */
export function toneOf(art: string | null | undefined): string | null {
  const p = art ? PALETTES[art] : undefined
  if (!p) return null
  const best = p.colors.map(hsl).sort((a, b) => b[1] * (1 - Math.abs(b[2] - 0.5)) - a[1] * (1 - Math.abs(a[2] - 0.5)))[0]
  const [h, s, l] = best
  if (s < 0.18 || l < 0.04) return null
  return `hsl(${Math.round(h)} ${Math.round(Math.max(s, 0.6) * 100)}% ${Math.round(Math.min(0.68, Math.max(0.52, l)) * 100)}%)`
}

/** Chapter II's six worlds, by environment index: each world's own light. */
export const WORLD_TONE = ['#f2c27a', '#ffdcae', '#f4c867', '#6fc3dc', '#ff3fa4', '#ff6fb8']
