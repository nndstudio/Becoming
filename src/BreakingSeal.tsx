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

/** A seeded random, so the seal breaks the same way every time. */
function rng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pt = (a: number, r: number): [number, number] => [Math.sin(a) * r, -Math.cos(a) * r]
const deg = Math.PI / 180

/** Five cracks from near the centre to the rim, each a jagged line; the shards lie between them. */
const CRACKS = (() => {
  const rand = rng(1734)
  return [14, 88, 151, 219, 291].map((d) => {
    const a = d * deg
    const p: [number, number][] = [pt(a + (rand() - 0.5) * 0.5, 3)]
    for (let r = 12; r < 100; r += 9 + rand() * 6) p.push(pt(a + (rand() - 0.5) * 0.16 * (1.2 - r / 110), r))
    p.push(pt(a + (rand() - 0.5) * 0.04, 101))
    return { a, p }
  })
})()
const f = (n: number) => n.toFixed(2)
const SHARDS = CRACKS.map((c, i) => {
  const n = CRACKS[(i + 1) % CRACKS.length]
  const a1 = n.a + (i === CRACKS.length - 1 ? 2 * Math.PI : 0)
  const rim: [number, number][] = []
  for (let a = c.a; a < a1; a += 8 * deg) rim.push(pt(a, 118))
  rim.push(pt(a1, 118))
  const poly = [[0, 0] as [number, number], ...c.p, ...rim, ...[...n.p].reverse()]
  const mid = (c.a + a1) / 2
  const D = i % 2 ? 9 : 6.5
  const [dx, dy] = pt(mid, D)
  return { d: `M${poly.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`, dx, dy, dr: i % 2 ? 1.6 : -1.1 }
})
const CRACK_D = CRACKS.map((c) => `M${c.p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}`)

/** How far apart the pieces stand in each scene (0 whole); the quiet presence and after are mended. */
const LEVEL = [0, 0.25, 0.55, 0.8, 1]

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
