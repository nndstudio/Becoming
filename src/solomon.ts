/* The Seal of Solomon (the artist, 2026-12-12: "begin adding the Solomon symbols"): the hexagram as the
   seal is drawn, its two triangles interlaced, over and under in turn at their six crossings, within a
   double ring. Shared by the opening (Intro.tsx) and the navigation (Navigator.tsx). */

type P = [number, number]

const tri = (r: number, a0: number): P[] => [0, 1, 2].map((k) => [r * Math.cos(a0 + (k * 2 * Math.PI) / 3), r * Math.sin(a0 + (k * 2 * Math.PI) / 3)])

function cross(a: P, b: P, c: P, d: P): P | null {
  const den = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0])
  if (Math.abs(den) < 1e-9) return null
  const t = ((a[0] - c[0]) * (c[1] - d[1]) - (a[1] - c[1]) * (c[0] - d[0])) / den
  const u = -((a[0] - b[0]) * (a[1] - c[1]) - (a[1] - b[1]) * (a[0] - c[0])) / den
  if (t < 0 || t > 1 || u < 0 || u > 1) return null
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
}

const f = (n: number) => n.toFixed(2)
const seg = (p: P, dir: P, half: number) => `M${f(p[0] - dir[0] * half)} ${f(p[1] - dir[1] * half)}L${f(p[0] + dir[0] * half)} ${f(p[1] + dir[1] * half)}`

/**
 * The seal of circumradius r, as the opening and the navigation draw the hexagram (one triangle's point
 * up): each triangle a band (stroked wide in light, then narrower in the ground's colour), B laid over
 * A, then A laid over B again at every other crossing, so the two triangles weave over and under in turn.
 * `over` holds those short stretches of A, `half` long either side of the crossing.
 */
export function sealWeave(r: number, half: number) {
  const A = tri(r, -Math.PI / 2)
  const B = tri(r, Math.PI / 2)
  const pts: { p: P; a: P }[] = []
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const a0 = A[i], a1 = A[(i + 1) % 3]
      const p = cross(a0, a1, B[j], B[(j + 1) % 3])
      if (!p) continue
      const da = Math.hypot(a1[0] - a0[0], a1[1] - a0[1])
      pts.push({ p, a: [(a1[0] - a0[0]) / da, (a1[1] - a0[1]) / da] })
    }
  // In turn round the centre: A over, B over, A over …; each edge goes over, then under.
  pts.sort((m, n) => Math.atan2(m.p[1], m.p[0]) - Math.atan2(n.p[1], n.p[0]))
  const poly = (q: P[]) => `M${q.map((v) => `${f(v[0])} ${f(v[1])}`).join('L')}Z`
  return { a: poly(A), b: poly(B), over: pts.filter((_, k) => k % 2 === 0).map(({ p, a }) => seg(p, a, half)).join('') }
}
