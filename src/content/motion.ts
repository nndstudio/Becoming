/**
 * Generated motion (the artist's decision, 2026-12-10): image-to-video made
 * from the artist's OWN artwork files may replace a work's real-time life,
 * labelled as generated motion. One slot per work. A slot plays only when
 * `src` names a real file in public/motion/ (status 'ready'); until then the
 * work keeps its real-time life (content/life.ts) and nothing stands in.
 *
 * A clip must keep the original's exact framing (same crop and aspect), loop
 * seamlessly, and hold faces and sacred symbols still. Reduced motion and
 * ?life=off always show the untouched still. Prompts: docs/LIVING-MEDIA.md.
 */
import type { ArtworkId } from './story'

export interface MotionSlot {
  /** public/motion/<file>.mp4, or null while not produced. */
  src: string | null
  status: 'ready' | 'missing'
  /** The service and date it was made with, for the manifest and the label. */
  made?: string
}

const missing: MotionSlot = { src: null, status: 'missing' }

export const MOTION: Partial<Record<ArtworkId, MotionSlot>> = {
  color: missing,
  nirvana: missing,
  ink: missing,
  ornament: missing,
  king: missing,
  lion: missing,
}

export function motionOf(art: ArtworkId): MotionSlot | null {
  const m = MOTION[art]
  return m && m.status === 'ready' && m.src ? m : null
}
