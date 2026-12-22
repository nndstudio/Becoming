/**
 * The Breaking's seal (the artist, 2026-12-12: "move on to The Breaking seals"; his direction "Solomonic
 * Sacred Symbolism": engraved seals behind monumental typography and beneath scripture, aged bronze,
 * dark crimson accents, reverent). One seal follows the chapter: whole before everything changed; cracked
 * in the treatment; broken further, its pieces drifting apart, through the body he no longer recognized,
 * the invisible battle and the weight of being strong, a dark crimson in the fissures; in the quiet
 * presence the pieces come together and the cracks are filled with gold; whole after, the gold seams
 * still showing (his words: "I wish I could tell this story from the other side of complete recovery").
 * Its band carries Psalm 34:18 in Hebrew (לנשברי־לב, "the broken of heart"); beneath the scripture the band
 * carries each of the three verses in turn, in the tongue it was first written in. Decorative
 * (aria-hidden). Reduced motion and the editorial edition: each scene's state, still.
 */
import { useId, type CSSProperties } from 'react'
import { Engraving, originalOf, SealDefs, type Verse } from './FaithSeal'
import { CRACK_D, LEVEL, SHARDS } from './seal-pieces'

export function BreakingSeal({ scene, kind }: { scene: number; kind: 'card' | 'scripture' }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const verses = (kind === 'scripture' ? ['Psalm 34:18', '2 Corinthians 12:9', 'Matthew 11:28'] : ['Psalm 34:18']).map(originalOf).filter(Boolean) as Verse[]
  const state = kind === 'scripture' || scene >= LEVEL.length ? 'mended' : scene === 0 ? 'whole' : 'broken'
  const mending = scene === 5 && kind === 'card'
  const lvl = state === 'broken' ? LEVEL[scene] : 0
  const from = state === 'broken' ? LEVEL[scene - 1] : mending ? 1 : 0
  // Pieces only while broken or mending: each its own layer, moved by the compositor, drawn once (no
  // travelling light in the dark of the breaking). Whole or mended: one face, the light passing round.
  const pieces = state === 'broken' || mending
  return (
    <div className={`brk-seal is-${kind} is-${state}${mending ? ' is-mending' : ''}`} aria-hidden="true" style={{ '--lvl': lvl, '--from': from } as CSSProperties}>
      <div className="bs-turn">
        {pieces ? (
          SHARDS.map((s, i) => (
            <svg key={i} className="bs-layer bs-shard" viewBox="-100 -100 200 200" style={{ '--dx': s.dx, '--dy': s.dy, '--dr': s.dr } as CSSProperties}>
              <defs>
                <SealDefs id={`${id}-${i}`} verses={verses} />
                <clipPath id={`${id}-${i}-c`} clipPathUnits="userSpaceOnUse">
                  <path d={s.d} />
                </clipPath>
              </defs>
              <g clipPath={`url(#${id}-${i}-c)`}>
                <Engraving id={`${id}-${i}`} verses={verses} lit={false} />
              </g>
            </svg>
          ))
        ) : (
          <svg className="bs-layer" viewBox="-100 -100 200 200">
            <defs>
              <SealDefs id={id} verses={verses} />
            </defs>
            <Engraving id={id} verses={verses} />
          </svg>
        )}
        {state !== 'whole' && (
          <svg className="bs-layer bs-cracks" viewBox="-100 -100 200 200">
            {CRACK_D.map((d, i) => (
              <path key={i} className="bs-crack" d={d} pathLength={1} />
            ))}
          </svg>
        )}
      </div>
    </div>
  )
}
