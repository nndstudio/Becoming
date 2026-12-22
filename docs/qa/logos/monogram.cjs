// His BNN monogram (2026-12-22, "BNN Monogram Collection"), redrawn cleanly for the site. The lettering in his files
// is a trace of a picture: its outline ripples and two feet are broken (the B's and the left N's, both lower left).
// Here the same letters, on his own measures, are twelve rails: each one stroke of one width along a centre line of
// straight stems and round curves. The metal round them and its dark edge are the same rails, wider. His stars, his
// drop and his colours are his own, from his files. The mockup with the letters before and after was approved
// 2026-12-22 ("Build five logos").
//
// Units here: a square of 1680 laid at (220, 220) of his 1000 artboard, three to one of his units. `monogram(gems, o)`
// gives the parts in his artboard's units: o.k the letters' size about the centre (1 his own), o.w a rail's width, o.m
// and o.g how far the metal and the edge reach past it.
const T = [786, 535] // the P's bowl: its centre
const L = [786, 1134] // the B's lower bowl
const R = 254 // the inner rail's radius
const Q = 320 // the outer rail's
const SL = 1.21 // the N's diagonal: down for one across
const LEN = Math.hypot(1, SL)
const UX = 1 / LEN
const UY = SL / LEN
const A = (121.3 * Math.PI) / 180 // where the outer rails end beside the stem
const f = (v) => v.toFixed(1)
const on = ([cx, cy], r, a) => `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`
/** The lower bowl is a little taller above its centre, so it meets the bar in one curve. */
const low = (r, a) => `${f(L[0] + r * Math.cos(a))} ${f(L[1] + (r + 25) * Math.sin(a))}`
const d1 = (x) => 793 + (x - 1051) * SL
const d2 = (x) => 832 + (x - 1000) * SL

/** The rails, each end reaching e further: [path, the cut it is kept to]. */
const rails = (e) => [
  [`M${267 - e} 440 H288 C340 440 375 478 375 545 V1148 C375 1215 340 1253 288 1253 H${267 - e}`],
  [`M${542 + e} 440 H529 C477 440 442 478 442 545 V789 H786 A${R} ${R} 0 0 0 1040 535 A${R} ${R} 0 0 0 786 281 C706 281 658 305 658 350 V${744 + e}`],
  [`M${542 + e} 1253 H529 C477 1253 442 1215 442 1148 V855 H786 A${Q} ${Q} 0 0 0 1106 535 A${Q} ${Q} 0 0 0 ${on(T, Q, -A - e / Q)}`],
  [`M${485 - e} 218 H505 C545 218 589 262 589 335 V${744 + e}`],
  [`M589 ${900 - e} V1333 C589 1406 545 1450 505 1450 H${485 - e}`],
  [`M658 ${900 - e} V1319 C658 1364 706 1388 786 1388 A${R} ${R} 0 0 0 1040 1134 A${R} ${R + 25} 0 0 0 ${low(R, e ? -Math.PI / 2 : -1.4)}`, e ? '' : 'ring'],
  [`M${on(L, Q, A + e / Q)} A${Q} ${Q} 0 0 0 1106 1134 A${Q} ${Q + 25} 0 0 0 ${low(Q, e ? -1.35 : -0.66)}`, e ? '' : 'diag'],
  [`M640 ${d1(640)} L${941 + UX * e} ${d1(941) + UY * e}`, 'stem'],
  [`M640 ${d2(640)} L${895 + UX * e} ${d2(895) + UY * e}`, 'stem'],
  [`M${1142 - e} 440 H1155 C1207 440 1239 478 1239 545 V${d1(1239)} L${1051 - UX * e} ${793 - UY * e}`],
  [`M${1000 - UX * e} ${832 - UY * e} L1180 ${d2(1180)} C1222 1101 1239 1134 1239 1166 C1239 1218 1206 1253 1156 1253 H${1135 - e}`],
  [`M${1413 + e} 440 H1392 C1340 440 1305 478 1305 545 V1148 C1305 1215 1340 1253 1392 1253 H${1413 + e}`],
]
/** Small joins between rails that the metal has to fill. */
const JOINS = 'M624 268 V345 M624 1323 V1400 M908 703 L966 662 M1262 1080 V1140'

/** A path (absolute M L H V C A Z) under x → sx·x + tx, y → s·y + ty; sx is s, or -s for a mirror. */
function bake(d, s, tx, ty, sx = s) {
  const t = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g)
  const n = (v) => String(Math.round(v * 100) / 100)
  let out = ''
  let c = ''
  for (let i = 0; i < t.length; ) {
    if (/[A-Za-z]/.test(t[i])) c = t[i++]
    if (c === 'Z') {
      out += 'Z'
      continue
    }
    const take = { M: 2, L: 2, C: 6, H: 1, V: 1, A: 7 }[c]
    if (!take) throw new Error(`a path uses "${c}"`)
    const v = t.slice(i, (i += take)).map(Number)
    if (v.length !== take || v.some(Number.isNaN)) throw new Error(`cannot read ${d.slice(0, 40)}`)
    if (c === 'H') out += `H${n(sx * v[0] + tx)}`
    else if (c === 'V') out += `V${n(s * v[0] + ty)}`
    else if (c === 'A') {
      if (sx !== s) throw new Error('an arc is not mirrored here')
      out += `A${n(s * v[0])} ${n(s * v[1])} ${v[2]} ${v[3]} ${v[4]} ${n(s * v[5] + tx)} ${n(s * v[6] + ty)}`
    } else out += c + v.map((q, k) => n(k % 2 ? s * q + ty : sx * q + tx)).join(' ')
  }
  return out
}

/** `gems`: his star, drop and its highlight, as paths in the units of his monogram's own group. */
function monogram(gems, { k, w, m, g }) {
  // this square, and his group (translate(258.76 262.35) scale(1.48)), in his artboard's units, k about the centre
  const s = k / 3
  const o = 500 + (220 - 500) * k
  const h = 1.48 * k
  const hx = 500 + (258.76 - 500) * k
  const hy = 500 + (262.35 - 500) * k
  const r2 = (v) => Math.round(v * 100) / 100
  const layer = (e) => ({ w: r2((w + 2 * e) * s), rails: rails(e).map(([d, cut]) => (cut ? [bake(d, s, o, o), cut === 'stem' ? `stem${e}` : cut] : [bake(d, s, o, o)])) })
  const r = 361
  const drop = 43 * LEN
  const cuts = {
    ring: bake(`M-200 -200 H1900 V1900 H-200 Z M${T[0] - r} ${T[1]} A${r} ${r} 0 1 0 ${T[0] + r} ${T[1]} A${r} ${r} 0 1 0 ${T[0] - r} ${T[1]} Z`, s, o, o),
    diag: bake(`M400 ${d2(400) + drop} L1700 ${d2(1700) + drop} V1900 H400 Z`, s, o, o),
  }
  for (const e of [0, m, g]) cuts[`stem${e}`] = bake(`M${707 - e} -200 H1900 V1900 H${707 - e} Z`, s, o, o)
  // each gem: its dark edge, then itself, drawn smaller about its own middle (his .78 and .82)
  const gem = (d, cx, cy, q, sx = h, x0 = hx) => [bake(d, h, x0, hy, sx), bake(d, h * q, x0 + sx * cx * (1 - q), hy + h * cy * (1 - q), sx * q)]
  return {
    edge: layer(g),
    metal: layer(m),
    rail: layer(0),
    joins: [bake(JOINS, s, o, o), r2(32 * s)],
    cuts,
    gems: [gem(gems.star, 28, 161, 0.78), gem(gems.star, 28, 161, 0.78, -h, hx + 326 * h), gem(gems.drop, 164, 232, 0.82)],
    rim: r2(0.85 * 0.78 * h),
    shine: bake(gems.shine, h, hx, hy),
    /** his gradients' line across the letters (73, 8 to 240, 312 in his group) */
    light: [hx + 73 * h, hy + 8 * h, hx + 240 * h, hy + 312 * h].map(r2),
  }
}
module.exports = { monogram }
