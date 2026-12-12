/**
 * Solomon's Temple by its measures (the artist, 2026-12-12: "Yes on all of the above … go deep on this for
 * my Bible theology aspect"), drawn at the opening of I believe as an architect draws: the plan of the
 * house first (1 Kings 6:2–3: sixty cubits by twenty, the porch twenty by ten before it; 6:16–17: the
 * oracle twenty, the house before it forty), then the oracle raised as a cube in perspective (6:20,
 * twenty cubits every way), overlaid with gold, and the verse beneath it in the King James Version.
 * Measures only: no imagined façade, ornament or furnishing.
 */

type V = [number, number, number]

// The cube of the oracle, -1..1, turned and seen from a little above, in perspective.
const YAW = (36 * Math.PI) / 180
const PITCH = (-27 * Math.PI) / 180
const proj = ([x, y, z]: V): [number, number, number] => {
  const x1 = x * Math.cos(YAW) - z * Math.sin(YAW)
  const z1 = x * Math.sin(YAW) + z * Math.cos(YAW)
  const y2 = y * Math.cos(PITCH) - z1 * Math.sin(PITCH)
  const z2 = y * Math.sin(PITCH) + z1 * Math.cos(PITCH) + 5.4
  return [200 + (x1 / z2) * 270, 158 - (y2 / z2) * 270, z2]
}
const CORNERS: V[] = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z] as V)))
const P = CORNERS.map(proj)
const EDGES: [number, number][] = []
CORNERS.forEach((a, i) => CORNERS.forEach((b, j) => {
  if (j > i && a.filter((v, k) => v !== b[k]).length === 1) EDGES.push([i, j])
}))
const FAR = P.reduce((m, p, i) => (p[2] > P[m][2] ? i : m), 0)
const NEAR = P.reduce((m, p, i) => (p[2] < P[m][2] ? i : m), 0)
const f = (n: number) => n.toFixed(1)
const line = (a: number, b: number) => `M${f(P[a][0])} ${f(P[a][1])}L${f(P[b][0])} ${f(P[b][1])}`
/** A receding edge carried on toward its vanishing point. */
const ray = (a: number, b: number, k: number) => `M${f(P[b][0])} ${f(P[b][1])}L${f(P[b][0] + (P[b][0] - P[a][0]) * k)} ${f(P[b][1] + (P[b][1] - P[a][1]) * k)}`
const face = (ids: number[]) => `M${ids.map((i) => `${f(P[i][0])} ${f(P[i][1])}`).join('L')}Z`
// The three faces seen: those that do not hold the far corner.
const FACES = [
  [0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5],
].filter((q) => !q.includes(FAR))
const NEAR_EDGES = EDGES.filter(([a, b]) => a === NEAR || b === NEAR)

// The plan: five units to the cubit; the porch at the front (left), the oracle at the back (right).
const U = 4.6
const X0 = 200 - (70 * U) / 2
const Y0 = 352
const H = 20 * U

export function Temple({ run }: { run: boolean }) {
  const porch = X0
  const house = X0 + 10 * U
  const oracle = house + 40 * U
  const end = house + 60 * U
  return (
    <figure className={`fth-temple${run ? ' is-run' : ''}`} aria-labelledby="fth-temple-cite">
      <svg viewBox="0 0 400 480" aria-hidden="true">
        {/* The plan: walls, the porch, the holy place and the oracle, a cubit grid every five. */}
        <g className="tp-plan">
          {Array.from({ length: 11 }, (_, i) => (
            <line key={i} className="td tp-grid" x1={house + (i + 1) * 5 * U} y1={Y0} x2={house + (i + 1) * 5 * U} y2={Y0 + H} pathLength="1" style={{ ['--d' as string]: 0.9 + i * 0.05 }} />
          ))}
          <line className="td tp-grid" x1={house} y1={Y0 + H / 2} x2={end} y2={Y0 + H / 2} pathLength="1" style={{ ['--d' as string]: 1.0 }} />
          <rect className="td tp-wall" x={house} y={Y0} width={60 * U} height={H} pathLength="1" style={{ ['--d' as string]: 0.2, ['--t' as string]: 1.3 }} />
          <rect className="td tp-wall" x={porch} y={Y0} width={10 * U} height={H} pathLength="1" style={{ ['--d' as string]: 1.1, ['--t' as string]: 0.8 }} />
          <line className="td tp-wall" x1={oracle} y1={Y0} x2={oracle} y2={Y0 + H} pathLength="1" style={{ ['--d' as string]: 1.3, ['--t' as string]: 0.6 }} />
          <path className="td tp-oracle" d={`M${oracle} ${Y0}L${end} ${Y0 + H}M${end} ${Y0}L${oracle} ${Y0 + H}`} pathLength="1" style={{ ['--d' as string]: 1.6, ['--t' as string]: 0.7 }} />
          <rect className="tp-gold" x={oracle} y={Y0} width={20 * U} height={H} style={{ ['--d' as string]: 4.1 }} />
          {/* Measures. */}
          <g className="tp-dims tf" style={{ ['--d' as string]: 1.8 }}>
            <path d={`M${house} ${Y0 - 12}H${end}M${house} ${Y0 - 16}v8M${end} ${Y0 - 16}v8M${oracle} ${Y0 - 15}v6M${porch} ${Y0 - 16}v8`} />
            <path d={`M${porch} ${Y0 - 12}H${house}`} />
            <path d={`M${end + 10} ${Y0}V${Y0 + H}M${end + 6} ${Y0}h8M${end + 6} ${Y0 + H}h8`} />
            <text x={(house + oracle) / 2} y={Y0 - 17}>40</text>
            <text x={(oracle + end) / 2} y={Y0 - 17}>20</text>
            <text x={(porch + house) / 2} y={Y0 - 17}>10</text>
            <text className="tp-side" x={end + 13} y={Y0 + H / 2}>20</text>
          </g>
          <g className="tp-names tf" style={{ ['--d' as string]: 2.1 }}>
            <text x={(porch + house) / 2} y={Y0 + H + 16}>PORCH</text>
            <text className="tp-long" x={(house + oracle) / 2} y={Y0 + H + 16}>THE HOUSE · 60 × 20 · 3 : 1</text>
            <text className="tp-short" x={(house + oracle) / 2} y={Y0 + H + 18}>60 × 20</text>
            <text x={(oracle + end) / 2} y={Y0 + H + 16}>THE ORACLE</text>
            <text className="tp-small" x={(porch + house) / 2} y={Y0 + H + 27}>20 × 10 · 1 : 2</text>
            <text className="tp-small" x={(oracle + end) / 2} y={Y0 + H + 27}>20 × 20 × 20</text>
          </g>
        </g>
        {/* The oracle raised from its square on the plan: a cube, twenty cubits every way. */}
        <path className="td tp-proj" d={`M${(oracle + end) / 2} ${Y0}V${f(Math.max(...P.map((p) => p[1])) + 8)}`} pathLength="1" style={{ ['--d' as string]: 2.3, ['--t' as string]: 0.6 }} />
        <g className="tp-cube">
          {FACES.map((q, i) => (
            <path key={i} className="tp-gold" d={face(q)} style={{ ['--d' as string]: 4.1 + i * 0.12 }} />
          ))}
          {NEAR_EDGES.filter(([a, b]) => CORNERS[a][1] === CORNERS[b][1]).map(([a, b], i) => (
            <path key={`r${i}`} className="td tp-ray" d={ray(a === NEAR ? a : b, a === NEAR ? b : a, 1.6)} pathLength="1" style={{ ['--d' as string]: 3.5 + i * 0.1, ['--t' as string]: 0.9 }} />
          ))}
          {EDGES.map(([a, b], i) => {
            const hidden = a === FAR || b === FAR
            const rising = CORNERS[a][0] === CORNERS[b][0] && CORNERS[a][2] === CORNERS[b][2]
            return (
              <path
                key={i}
                className={`td ${hidden ? 'tp-hidden' : 'tp-edge'}`}
                d={CORNERS[a][1] < CORNERS[b][1] ? line(a, b) : line(b, a)}
                pathLength="1"
                style={{ ['--d' as string]: (rising ? 2.6 : CORNERS[a][1] < 0 ? 2.4 : 3.0) + i * 0.04, ['--t' as string]: 0.7 }}
              />
            )
          })}
          <g className="tp-dims tf" style={{ ['--d' as string]: 3.6 }}>
            {NEAR_EDGES.map(([a, b], i) => {
              const m = [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2]
              const o = [m[0] - 200, m[1] - 158]
              const l = Math.hypot(o[0], o[1]) || 1
              return (
                <text key={i} x={f(m[0] + (o[0] / l) * 13)} y={f(m[1] + (o[1] / l) * 13 + 3)}>
                  20
                </text>
              )
            })}
          </g>
        </g>
      </svg>
      <blockquote className="fth-temple-verse">
        <p>
          And the oracle in the forepart was twenty cubits in length, and twenty cubits in breadth, and twenty cubits in the height thereof: and he overlaid it with pure gold; and so covered the altar
          which was of cedar.
        </p>
        <cite id="fth-temple-cite">— 1 Kings 6:20</cite>
      </blockquote>
    </figure>
  )
}
