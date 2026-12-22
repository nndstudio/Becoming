/**
 * The Breaking's seal in the edition, broken and mended by the narrator's voice (the approved mockup, 2026-12-22): whole
 * before everything changed; from the treatment on its cracks run as his line is said and its pieces part, further in
 * each scene; at "I did not have to prove that I was worthy of love" they close and gold runs into the cracks; the gold
 * seams stay (never "restored": his words). Under the scriptures the seams alone are drawn round the engraved ring.
 *
 * `sayTo(host, k)` puts it where the line is, k of it said; at rest it stands as the scene leaves it. The five pieces
 * move only while it breaks or closes.
 */
import { useId, type CSSProperties } from 'react'
import { Engraving, originalOf, SealDefs, type Verse } from '../FaithSeal'
import { CRACK_D, LEVEL, SHARDS } from '../seal-pieces'

const cl = (x: number) => Math.max(0, Math.min(1, x))
const ss = (x: number) => {
  x = cl(x)
  return x * x * (3 - 2 * x)
}
const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`
const CRIMSON = [194, 38, 28]
const GOLD = [246, 207, 114]

/** The scene of its mending (VI). */
export const MENDS = 5

/** What it is once `k` of the scene's line has been said: how far apart, how much of the cracks, how much gold. */
function at(scene: number, k: number) {
  if (scene === 0) return { apart: 0, crack: 0, gold: 0 }
  if (scene < MENDS) return { apart: LEVEL[scene - 1] + (LEVEL[scene] - LEVEL[scene - 1]) * ss((k - 0.2) / 0.8), crack: scene > 1 ? 1 : ss(k / 0.7), gold: 0 }
  if (scene === MENDS) return { apart: 1 - ss(k / 0.7), crack: 1, gold: ss((k - 0.45) / 0.55) }
  return { apart: 0, crack: 1, gold: 1 }
}

/** The seal in `host` as `k` (0..1) of its scene's line has been said. */
export function sayTo(host: Element | null, k: number) {
  const seal = host?.querySelector<HTMLElement>('.ed-vseal')
  if (!seal || seal.dataset.k === k.toFixed(3)) return
  seal.dataset.k = k.toFixed(3)
  const s = at(+seal.dataset.scene!, k)
  seal.style.setProperty('--bs', s.apart.toFixed(4))
  draw(seal, s.crack, s.gold)
}
/** The gold seams under a scripture, `k` of it said. */
export const seamsTo = (host: Element | null, k: number) => draw(host?.querySelector('.ed-vseams') ?? null, k, 1)

function draw(el: Element | null, crack: number, gold: number) {
  el?.querySelectorAll<SVGPathElement>('.bs-crack').forEach((c, i) => {
    const d = cl(crack * 1.5 - i * 0.1)
    c.style.strokeDashoffset = (1 - d).toFixed(4)
    c.style.opacity = d > 0 ? '1' : '0'
    c.style.stroke = mix(CRIMSON, GOLD, gold)
    c.style.strokeWidth = (0.4 + 0.24 * gold).toFixed(3)
  })
}

const Cracks = ({ crack, gold }: { crack: number; gold: number }) => (
  <svg className="bs-layer bs-cracks" viewBox="-100 -100 200 200">
    {CRACK_D.map((d, i) => (
      <path key={i} className="bs-crack" d={d} pathLength={1} style={{ strokeDasharray: '1 1', strokeDashoffset: 1 - crack, opacity: crack ? 1 : 0, stroke: mix(CRIMSON, GOLD, gold), strokeWidth: 0.4 + 0.24 * gold }} />
    ))}
  </svg>
)

export function VoiceSeal({ scene }: { scene: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const verses = [originalOf('Psalm 34:18')].filter(Boolean) as Verse[]
  const end = at(scene, 1)
  // in pieces only where it breaks or closes
  const pieces = scene > 0 && scene <= MENDS
  return (
    <div className="brk-seal is-card ed-vseal" data-scene={scene} aria-hidden="true" style={{ '--bs': end.apart } as CSSProperties}>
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
            <Engraving id={id} verses={verses} lit={false} />
          </svg>
        )}
        {scene > 0 && <Cracks crack={end.crack} gold={end.gold} />}
      </div>
    </div>
  )
}

/** The mended seal's gold seams, over a scripture's engraved ring. */
export const Seams = () => (
  <div className="ed-vseams" aria-hidden="true">
    <Cracks crack={1} gold={1} />
  </div>
)
