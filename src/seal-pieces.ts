/** The Breaking's seal in pieces (BreakingSeal.tsx, and the editorial edition's, which the voice breaks and mends:
 * ed/VoiceSeal.tsx): five cracks and the shards between them, the same every time. A unit is half a per cent of the seal. */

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
export const SHARDS = CRACKS.map((c, i) => {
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
export const CRACK_D = CRACKS.map((c) => `M${c.p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}`)

/** How far apart the pieces stand in each scene (0 whole); the quiet presence and after are mended. */
export const LEVEL = [0, 0.25, 0.55, 0.8, 1]
