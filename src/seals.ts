/* The seals of the days (the artist, 2026-12-12: "a new seal everyday that shows as part of the sacred
   geometry navigation and the earlier days as well"; "Biblical figures, go ahead with the first 7"):
   Solomon's figures from Scripture, one revealed each day, drawn by their measures as the navigation
   draws (hairlines, gold), each with its verse in the King James Version (public domain). Measures
   only: no faces, no imagined ornament beyond what the verse gives. Not the grimoire pentacles.

   Day 1 is SEAL_EPOCH (the visitor's own calendar day); seal k is revealed on day k + 1, and once every
   seal has been revealed today's seal goes round them again. QA: ?seal=<day> (1, 2, …). */
import { sealWeave } from './solomon'

/** The first day, at local midnight (yyyy, m - 1, d). The artist, 2026-12-12: "set day 1 to upload day":
    set to the day the zip that first carries the seals is uploaded to becomingnn.com, then never moved. */
export const SEAL_EPOCH = new Date(2026, 11, 12)

/** One stroke of a figure: its path (in units, the figure within r 42) and how it is drawn. */
export type Stroke = { d: string; k?: 'faint' | 'dash' | 'band' | 'fill' | 'dot' }
/** `hebrew`: the whole verse in Hebrew, its consonants as written (Westminster Leningrad Codex, Open
    Scriptures Hebrew Bible, unpointed; the written form where the margin reads another), engraved round
    the seal. Copied from the text, never composed. */
export type Seal = { name: string; measure: string; ref: string; verse: string; hebrew: string; strokes: Stroke[] }

const f = (n: number) => +n.toFixed(2)
const rect = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`
const circle = (cx: number, cy: number, r: number) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`
const line = (x1: number, y1: number, x2: number, y2: number) => `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`

// I · The Seal: the hexagram interlaced, as in the opening and the dial.
function seal(): Stroke[] {
  const w = sealWeave(36, 2.6)
  return [{ d: circle(0, 0, 40), k: 'faint' }, { d: w.a, k: 'band' }, { d: w.b, k: 'band' }, { d: w.over, k: 'band' }]
}

// II · The House: 60 × 20 (1 Kings 6:2) with the porch, 20 × 10 before it (6:3); the oracle, 20, at the
// back (6:16), the holy place, 40; a cubit grid every ten. One cubit is one unit.
function house(): Stroke[] {
  const x0 = -35
  const grid: string[] = []
  for (let x = x0 + 10; x < x0 + 60; x += 10) if (x !== x0 + 20) grid.push(line(x, -10, x, 10))
  grid.push(line(x0, 0, x0 + 60, 0))
  return [
    { d: grid.join(''), k: 'faint' },
    { d: rect(x0, -10, 60, 20) },
    { d: rect(x0 + 60, -10, 10, 20) },
    { d: line(x0 + 20, -10, x0 + 20, 10) },
    { d: rect(x0, -10, 20, 20), k: 'fill' },
    { d: line(x0, -10, x0 + 20, 10) + line(x0 + 20, -10, x0, 10), k: 'faint' },
    // The height, thirty, as a measure above the plan; the length, sixty, below.
    { d: line(x0, -17, x0 + 60, -17) + line(x0, -19.5, x0, -14.5) + line(x0 + 60, -19.5, x0 + 60, -14.5), k: 'dash' },
    { d: line(x0, 17, x0 + 70, 17) + line(x0, 14.5, x0, 19.5) + line(x0 + 60, 14.5, x0 + 60, 19.5) + line(x0 + 70, 14.5, x0 + 70, 19.5), k: 'dash' },
  ]
}

// III · The Oracle: twenty cubits every way (1 Kings 6:20), a cube seen from above, its hidden edges
// dashed, overlaid with pure gold.
function oracle(): Stroke[] {
  const s = 24
  const v = [0, 60, 120, 180, 240, 300].map((a) => [s * Math.cos(((a - 90) * Math.PI) / 180), s * Math.sin(((a - 90) * Math.PI) / 180)])
  const hex = `M${v.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}Z`
  const to = (k: number[]) => k.map((i) => line(0, 0, v[i][0], v[i][1])).join('')
  return [
    { d: circle(0, 0, 40), k: 'faint' },
    { d: hex, k: 'fill' },
    { d: to([0, 2, 4]), k: 'dash' },
    { d: hex },
    { d: to([1, 3, 5]) },
  ]
}

// IV · Jachin and Boaz: two pillars of brass, eighteen cubits high, a line of twelve round (1 Kings 7:15),
// chapiters of five cubits (7:16) with nets of checker work and two rows of pomegranates (7:17–18), lily
// work on top (7:19). One cubit is 2.4 units.
function pillars(): Stroke[] {
  const u = 2.4
  const w = (12 / Math.PI) * u
  const top = -((18 + 5) * u) / 2
  const base = top + 23 * u
  const out: Stroke[] = []
  for (const cx of [-14, 14]) {
    const x = cx - w / 2
    const cap = top + 5 * u
    out.push({ d: rect(x, cap, w, 18 * u) })
    out.push({ d: rect(x - 1.2, top, w + 2.4, 5 * u) })
    // The net of checker work.
    const net: string[] = [line(x - 1.2, top + 4, x + w + 1.2, top + 4), line(x - 1.2, top + 8, x + w + 1.2, top + 8)]
    for (let k = 1; k < 4; k++) net.push(line(x + (k * w) / 4, top + 3, x + (k * w) / 4, cap - 3))
    out.push({ d: net.join(''), k: 'faint' })
    // Two rows of pomegranates.
    for (const y of [top + 1.6, cap - 1.6]) out.push({ d: [0, 1, 2, 3].map((k) => circle(x + 0.4 + (k * (w + 0.4)) / 3, y, 0.75)).join(''), k: 'dot' })
    // Lily work: three petals over the chapiter.
    out.push({ d: `M${f(cx - 4.6)} ${f(top)}Q${f(cx - 4)} ${f(top - 4)} ${f(cx - 1.5)} ${f(top - 3)}M${f(cx)} ${f(top)}Q${f(cx - 1.4)} ${f(top - 3.6)} ${f(cx)} ${f(top - 5.4)}Q${f(cx + 1.4)} ${f(top - 3.6)} ${f(cx)} ${f(top)}M${f(cx + 4.6)} ${f(top)}Q${f(cx + 4)} ${f(top - 4)} ${f(cx + 1.5)} ${f(top - 3)}` })
    // The pillar's measure, eighteen cubits, beside it on the outer side.
    const mx = cx < 0 ? x - 5 : x + w + 5
    out.push({ d: line(mx, cap, mx, base) + line(mx - 1.6, cap, mx + 1.6, cap) + line(mx - 1.6, base, mx + 1.6, base), k: 'dash' })
  }
  out.push({ d: line(-30, base + 2, 30, base + 2), k: 'faint' })
  return out
}

// V · The Molten Sea: ten cubits brim to brim, round, a line of thirty round it (1 Kings 7:23), on twelve
// oxen, three toward each quarter, their hinder parts inward (7:25). Seen from above.
function sea(): Stroke[] {
  const r = 20
  const oxen: string[] = []
  for (let q = 0; q < 4; q++)
    for (const o of [-22, 0, 22]) {
      const a = ((q * 90 + o - 90) * Math.PI) / 180
      const [cx, cy] = [Math.cos(a) * 31, Math.sin(a) * 31]
      const [dx, dy] = [Math.cos(a), Math.sin(a)]
      const [px, py] = [-dy, dx]
      // Each ox as a lozenge along its line of sight, abstract (no head, no limbs), three to a quarter.
      const at = (t: number, w: number) => `${f(cx + dx * t + px * w)} ${f(cy + dy * t + py * w)}`
      oxen.push(`M${at(-4, 0)}L${at(0, 1.7)}L${at(4, 0)}L${at(0, -1.7)}Z`)
    }
  return [
    { d: circle(0, 0, 40), k: 'faint' },
    { d: circle(0, 0, r), k: 'fill' },
    { d: circle(0, 0, r) },
    { d: circle(0, 0, r - 2.4) },
    { d: line(-r, 0, r, 0) + line(-r, -2, -r, 2) + line(r, -2, r, 2), k: 'dash' },
    // The brim like the brim of a cup, with flowers of lilies (7:26): a ring of small arcs.
    { d: Array.from({ length: 24 }, (_, i) => { const a = (i * 15 * Math.PI) / 180, b = ((i + 1) * 15 * Math.PI) / 180; return `M${f(Math.cos(a) * (r - 2.4))} ${f(Math.sin(a) * (r - 2.4))}Q${f(Math.cos((a + b) / 2) * (r - 5))} ${f(Math.sin((a + b) / 2) * (r - 5))} ${f(Math.cos(b) * (r - 2.4))} ${f(Math.sin(b) * (r - 2.4))}` }).join(''), k: 'faint' },
    { d: oxen.join('') },
  ]
}

// VI · The Cherubim: within the oracle, twenty cubits wide, two cherubims each ten cubits high (1 Kings
// 6:23), each wing five cubits (6:24), wing touching wall and wing touching wing in the midst (6:27).
// Measures only, no faces. One cubit is 3 units.
function cherubim(): Stroke[] {
  const u = 3
  const W = 20 * u
  const floor = 15
  const head = floor - 10 * u
  const out: Stroke[] = [{ d: rect(-W / 2, floor - 20 * u + 5, W, 20 * u - 5), k: 'faint' }]
  for (const cx of [-5 * u, 5 * u]) {
    out.push({ d: line(cx, floor, cx, head) })
    out.push({ d: `M${f(cx)} ${f(head + 2)}Q${f(cx - 2.5 * u)} ${f(head - 6)} ${f(cx - 5 * u)} ${f(head - 2)}M${f(cx)} ${f(head + 2)}Q${f(cx + 2.5 * u)} ${f(head - 6)} ${f(cx + 5 * u)} ${f(head - 2)}` })
    out.push({ d: circle(cx, head + 2, 1.1), k: 'dot' })
  }
  // The four wings' measures, five cubits each, across the house.
  const m: string[] = [line(-W / 2, head - 9, W / 2, head - 9)]
  for (let i = 0; i <= 4; i++) m.push(line(-W / 2 + i * 5 * u, head - 11, -W / 2 + i * 5 * u, head - 7))
  out.push({ d: m.join(''), k: 'dash' })
  out.push({ d: line(-W / 2, floor, W / 2, floor) })
  return out
}

// VII · Solomon's knot: two closed loops, each passing over and under the other in turn, without end;
// found in the floors of ancient synagogues and churches. Ecclesiastes 3:11.
function knot(): Stroke[] {
  const a = 30, b = 10.5
  const loopH = `M${-a + b} ${-b}H${a - b}A${b} ${b} 0 0 1 ${a - b} ${b}H${-a + b}A${b} ${b} 0 0 1 ${-a + b} ${-b}Z`
  const loopV = `M${b} ${-a + b}V${a - b}A${b} ${b} 0 0 1 ${-b} ${a - b}V${-a + b}A${b} ${b} 0 0 1 ${b} ${-a + b}Z`
  const h = 3.4
  // The horizontal loop laid over again at two of the four crossings, in turn round the centre.
  const over = line(b - h, -b, b + h, -b) + line(-b - h, b, -b + h, b)
  return [{ d: circle(0, 0, 40), k: 'faint' }, { d: loopH, k: 'band' }, { d: loopV, k: 'band' }, { d: over, k: 'band' }]
}

export const SEALS: Seal[] = [
  {
    name: 'The Seal of Solomon',
    measure: '2 × 3 · interlaced',
    ref: 'Song of Solomon 8:6',
    hebrew: 'שימני כחותם על־לבך כחותם על־זרועך כי־עזה כמות אהבה קשה כשאול קנאה רשפיה רשפי אש שלהבת יה׃',
    verse: 'Set me as a seal upon thine heart, as a seal upon thine arm: for love is strong as death…',
    strokes: seal(),
  },
  {
    name: 'The House',
    measure: '60 × 20 × 30 cubits',
    ref: '1 Kings 6:2',
    hebrew: 'והבית אשר בנה המלך שלמה ליהוה ששים־אמה ארכו ועשרים רחבו ושלשים אמה קומתו׃',
    verse: 'And the house which king Solomon built for the LORD, the length thereof was threescore cubits, and the breadth thereof twenty cubits, and the height thereof thirty cubits.',
    strokes: house(),
  },
  {
    name: 'The Oracle',
    measure: '20 × 20 × 20 · pure gold',
    ref: '1 Kings 6:20',
    hebrew: 'ולפני הדביר עשרים אמה ארך ועשרים אמה רחב ועשרים אמה קומתו ויצפהו זהב סגור ויצף מזבח ארז׃',
    verse: 'And the oracle in the forepart was twenty cubits in length, and twenty cubits in breadth, and twenty cubits in the height thereof: and he overlaid it with pure gold…',
    strokes: oracle(),
  },
  {
    name: 'Jachin and Boaz',
    measure: '18 cubits · 12 round',
    ref: '1 Kings 7:21',
    hebrew: 'ויקם את־העמדים לאלם ההיכל ויקם את־העמוד הימני ויקרא את־שמו יכין ויקם את־העמוד השמאלי ויקרא את־שמו בעז׃',
    verse: 'And he set up the pillars in the porch of the temple: and he set up the right pillar, and called the name thereof Jachin: and he set up the left pillar, and called the name thereof Boaz.',
    strokes: pillars(),
  },
  {
    name: 'The Molten Sea',
    measure: '10 across · 30 round · 12 oxen',
    ref: '1 Kings 7:23',
    hebrew: 'ויעש את־הים מוצק עשר באמה משפתו עד־שפתו עגל סביב וחמש באמה קומתו וקוה שלשים באמה יסב אתו סביב׃',
    verse: 'And he made a molten sea, ten cubits from the one brim to the other: it was round all about, and his height was five cubits: and a line of thirty cubits did compass it round about.',
    strokes: sea(),
  },
  {
    name: 'The Cherubim',
    measure: '4 wings × 5 cubits',
    ref: '1 Kings 6:27',
    hebrew: 'ויתן את־הכרובים בתוך הבית הפנימי ויפרשו את־כנפי הכרבים ותגע כנף־האחד בקיר וכנף הכרוב השני נגעת בקיר השני וכנפיהם אל־תוך הבית נגעת כנף אל־כנף׃',
    verse: 'And they stretched forth the wings of the cherubims, so that the wing of the one touched the one wall, and the wing of the other cherub touched the other wall; and their wings touched one another in the midst of the house.',
    strokes: cherubim(),
  },
  {
    name: "Solomon's Knot",
    measure: 'two loops · unbroken',
    ref: 'Ecclesiastes 3:11',
    hebrew: 'את־הכל עשה יפה בעתו גם את־העלם נתן בלבם מבלי אשר לא־ימצא האדם את־המעשה אשר־עשה האלהים מראש ועד־סוף׃',
    verse: 'He hath made every thing beautiful in his time: also he hath set the world in their heart…',
    strokes: knot(),
  },
]

/** The visitor's day since SEAL_EPOCH (0 on the first), by their own calendar. ?seal=<day> for QA. */
export function sealDay(now = new Date()): number {
  const q = new URLSearchParams(location.search).get('seal')
  if (q && /^\d+$/.test(q)) return Math.max(0, +q - 1)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(0, Math.round((today.getTime() - SEAL_EPOCH.getTime()) / 86400000))
}
