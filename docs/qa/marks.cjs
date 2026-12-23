// His logos, read from his files, for the site and for the pictures made in Chromium. Since 2026-12-22 his BNN
// Monogram Collection: one monogram on five figures of sacred geometry (archive/logos/BNN-Monogram-Collection/, his
// files byte for byte; the record: docs/licences/becoming-nn-logos.md).
//
//   node docs/qa/marks.cjs            writes src/mark/drawings.json, which is all the site knows of them
//   node docs/qa/marks.cjs --check    writes nothing; fails if src/mark/drawings.json is not what the files give
//
//   const { mark } = require('./marks.cjs')
//   mark(1, 'Desktop', 452)           logo 1 in his gold as inline SVG, 452 px, as the site draws it on black
//
// The figures are his, shape for shape. His upright and level lines are here too: his files paint them with a gradient
// that a browser cannot lay on a line without width, so a browser leaves them out of the SVG; his own PNGs have them. This reader stops at anything it does not know, so a file is never drawn half
// understood. The letters are his, redrawn (logos/monogram.cjs has why). His golds, his whites and his blacks come from his files.
//
// Three levels of detail (the mockup he approved, 2026-12-22): Desktop is his own drawing; Mobile and Tablet, for
// small sizes, have heavier lines and larger letters, and leave out his smallest rings and dots.
//
// To change the logos: put his new files in a folder of archive/logos/, name it in DIR and LOGOS, run this, then the
// three share scripts. The site takes the logos, their number and their order from drawings.json.
const fs = require('node:fs')
const path = require('node:path')
const { monogram } = require('./logos/monogram.cjs')

const DIR = path.resolve(__dirname, '../../archive/logos/BNN-Monogram-Collection')
const OUT = path.resolve(__dirname, '../../src/mark/drawings.json')
const LOGOS = [
  ['Hexagonal Seal', 'BNN_01_Hexagonal_Seal'],
  ['Merkaba', 'BNN_02_Merkaba'],
  ['Seed of Life', 'BNN_03_Seed_of_Life'],
  ['Vesica Piscis', 'BNN_04_Vesica_Piscis'],
  ['Eightfold Compass', 'BNN_05_Eightfold_Compass'],
]
/** The square shown: his drawings reach 56 to 944 of his 1000, and a small level's line 6 units further. */
const VIEW = [46, 46, 908]
/** Each level: the weights of his heavy, middle and fine lines (his own where null), and the monogram's measures. */
const LEVELS = {
  Mobile: { lines: [17.8, 13, 10.6], letters: { k: 1.11, w: 43, m: 15, g: 28 } },
  Tablet: { lines: [14, 10.6, 8.6], letters: { k: 1.11, w: 43, m: 15, g: 28 } },
  Desktop: { lines: null, letters: { k: 1, w: 42, m: 16, g: 30 } },
}
/** The logo the share pictures keep: a picture made once cannot follow the days. */
const SHARE = 1
/** The site's ink on paper, over which his black finish is laid (blacks(), below). */
const INK = 0x10

const load = (name, finish) => fs.readFileSync(path.join(DIR, `${name}_${finish}.svg`), 'utf8')
const attrs = (s) => Object.fromEntries([...s.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]))

/** One figure: the lines kept outside the ring round the letters (`draw`), and that ring (`ring`). */
function figure(name) {
  const fail = (why) => {
    throw new Error(`${name}: ${why}`)
  }
  const svg = load(name, 'Gold')
  if (!svg.includes('viewBox="0 0 1000 1000"') || /<(script|style|image|use|foreignObject)|href=/.test(svg)) fail('holds something this script does not know')
  const zone = svg.match(/<clipPath id="outer-zone"><path[^>]* d="([^"]*)"/)
  if (!zone || zone[1] !== 'M0 0H1000V1000H0Z M500 214 A286 286 0 1 0 500 786 A286 286 0 1 0 500 214Z') fail('its clip is not the ring round the letters')
  const body = svg.match(/<g id="sacred-geometry" fill="none" stroke="url\(#frame\)" stroke-linecap="round" stroke-linejoin="round">([\s\S]*?)<\/g>\s*<g id="bnn-monogram">/)
  if (!body) fail('has no sacred-geometry group as expected')
  const draw = []
  let ring = null
  let read = 0
  for (const m of body[1].matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    read += m[0].length
    const [, close, tag, rest] = m
    const { ['stroke-width']: sw, opacity = '1', ...a } = attrs(rest)
    if (tag === 'g') {
      if (!close && rest.trim() !== 'clip-path="url(#outer-zone)"') fail(`a group: ${rest}`)
      continue
    }
    const known = { polygon: ['points'], circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], path: ['d'] }[tag]
    const filled = a.fill === 'url(#frame)' && tag === 'circle'
    if (filled) delete a.fill
    if (!known || Object.keys(a).sort().join() !== known.slice().sort().join() || !(+sw > 0)) fail(`<${tag}${rest}>`)
    const line = { w: +sw, ...(+opacity < 1 ? { o: +opacity } : {}) }
    const n = (v) => Math.round(+v * 100) / 100
    if (tag === 'polygon') draw.push(['polygon', { points: a.points.trim().split(/\s+/).map((p) => p.split(',').map(n).join()).join(' ') }, line])
    else if (tag === 'path') {
      const p = a.d.match(/^M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)$/)
      if (!p) fail(`a path: ${a.d}`)
      draw.push(['path', { d: `M${n(p[1])} ${n(p[2])}L${n(p[3])} ${n(p[4])}` }, line])
    } else if (tag === 'ellipse') {
      // as four curves from its foot round to its foot, so the reveal can draw it from the top both ways
      const [cx, cy, rx, ry] = known.map((k) => +a[k])
      const c = 0.5522847
      const pt = (x, y) => `${n(cx + rx * x)} ${n(cy + ry * y)}`
      draw.push(['path', { d: `M${pt(0, 1)}C${pt(-c, 1)} ${pt(-1, c)} ${pt(-1, 0)}C${pt(-1, -c)} ${pt(-c, -1)} ${pt(0, -1)}C${pt(c, -1)} ${pt(1, -c)} ${pt(1, 0)}C${pt(1, c)} ${pt(c, 1)} ${pt(0, 1)}` }, line])
    } else if (+a.r === 286 && +a.cx === 500 && +a.cy === 500) ring = ['circle', { cx: 500, cy: 500, r: 286 }, line]
    else {
      // a filled dot is one ring as wide as the dot: the same disc, and it can be drawn as the other nodes are
      const r = filled ? (+a.r + +sw / 2) / 2 : +a.r
      draw.push(['circle', { cx: n(a.cx), cy: n(a.cy), r: n(r) }, filled ? { w: n(2 * r) } : line])
    }
  }
  if (read !== body[1].length) fail('holds text among its shapes')
  if (!ring || !draw.length) fail('has no ring round the letters')
  return { draw, ring }
}

/** A figure at a level: his own weights, or the level's three, without his rings and dots of 12 units or less and the
    Vesica's two short lines, which only carry a dot. */
function atLevel({ draw, ring }, lines) {
  if (!lines) return { draw, ring }
  const heavy = ([tag, a, { w }]) => [tag, a, { w: w >= 4.9 ? lines[0] : w >= 3.9 ? lines[1] : lines[2] }]
  const short = (d) => {
    const v = d.match(/^M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)$/)
    return !!v && Math.hypot(v[3] - v[1], v[4] - v[2]) < 50
  }
  return { draw: draw.filter(([tag, a]) => (tag === 'circle' ? a.r > 12 : tag !== 'path' || !short(a.d))).map(heavy), ring: heavy(ring) }
}

/** The stops of one of a file's gradients. */
const stops = (svg, id) => {
  const g = svg.match(new RegExp(`<(linear|radial)Gradient id="${id}"[^>]*>([\\s\\S]*?)</`))
  const list = g ? [...g[2].matchAll(/<stop offset="([\d.]+)" stop-color="(#[0-9a-f]{6})"\/>/g)].map((m) => [+m[1], m[2]]) : []
  if (list.length < 2) throw new Error(`no gradient ${id}`)
  return list
}
/** His black finish as the site can lay it over any place's ink: how much white makes his grey on ink. */
const blacks = (svg, id) => stops(svg, id).map(([o, c]) => [o, Math.max(0, Math.round(((parseInt(c.slice(1, 3), 16) - INK) / (255 - INK)) * 1000) / 1000)])

function drawings() {
  const gold = load(LOGOS[0][1], 'Gold')
  const black = load(LOGOS[0][1], 'Black')
  const white = load(LOGOS[0][1], 'White')
  const part = (re) => {
    const all = LOGOS.map(([, f]) => (load(f, 'Gold').match(re) || [])[1])
    if (!all[0] || all.some((d) => d !== all[0])) throw new Error('his monogram is not one and the same in every file')
    return all[0]
  }
  const gems = { star: part(/<g id="left-star"><path d="([^"]*)"/), drop: part(/<path d="(M164 190[^"]*)"/), shine: part(/<path d="(M160\.2 209[^"]*)"/) }
  const levels = Object.entries(LEVELS)
  const metal = (svg) => Object.fromEntries(['frame', 'edge', 'metal', 'rail', 'gem'].map((id) => [id, stops(svg, id)]))
  return {
    view: VIEW,
    gold: metal(gold),
    white: metal(white),
    black: { rail: blacks(black, 'rail'), gem: blacks(black, 'gem') },
    letters: Object.fromEntries(levels.map(([level, L]) => [level, monogram(gems, L.letters)])),
    marks: LOGOS.map(([name, file]) => {
      const F = figure(file)
      return { name, ...Object.fromEntries(levels.map(([level, L]) => [level, atLevel(F, L.lines)])) }
    }),
  }
}

/** Logo n (from 1) at a level, in his gold (or his 'white'), as inline SVG `size` px square: what src/mark/Mark.tsx draws on black.
    It is for pictures, one logo to a page (its gradients' names are fixed). */
function mark(n, level, size, finish = 'gold') {
  const D = drawings()
  const { draw, ring } = D.marks[n - 1][level]
  const L = D.letters[level]
  const st = (id) => D[finish][id].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')
  const [x1, y1, x2, y2] = L.light
  const at = (id) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(id)}</linearGradient>`
  const shape = ([tag, a, { w, o }]) => `<${tag} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')} stroke-width="${w}"${o ? ` stroke-opacity="${o}"` : ''}/>`
  const rails = (name) => `<g stroke="url(#${name})" stroke-width="${L[name].w}">${L[name].rails.map(([d, c]) => `<path d="${d}"${c ? ` clip-path="url(#${c})"` : ''}/>`).join('')}${name === 'rail' ? '' : `<path d="${L.joins[0]}" stroke-width="${L.joins[1]}"/>`}</g>`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW[0]} ${VIEW[1]} ${VIEW[2]} ${VIEW[2]}" width="${size}" height="${size}" aria-hidden="true"><defs>` +
    `<linearGradient id="frame" gradientUnits="userSpaceOnUse" x1="60" y1="60" x2="940" y2="940">${st('frame')}</linearGradient>${at('edge')}${at('metal')}${at('rail')}` +
    `<radialGradient id="gem" cx="0.34" cy="0.23" r="0.82">${st('gem')}</radialGradient>` +
    Object.entries(L.cuts).map(([id, d]) => `<clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath>`).join('') +
    `<mask id="clear" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="#fff"/><circle cx="500" cy="500" r="286" fill="#000"/></mask></defs>` +
    `<g fill="none" stroke="url(#frame)" stroke-linecap="round" stroke-linejoin="round"><g mask="url(#clear)">${draw.map(shape).join('')}</g>${shape(ring)}</g>` +
    `<g fill="none" stroke-miterlimit="6">${rails('edge')}${rails('metal')}${rails('rail')}</g>` +
    `<g>${L.gems.map(([e, g]) => `<path d="${e}" fill="url(#edge)"/><path d="${g}" fill="url(#gem)" stroke="url(#metal)" stroke-width="${L.rim}"/>`).join('')}<path d="${L.shine}" fill="${finish === 'white' ? '#fff' : '#fff3d2'}" fill-opacity="0.68"/></g></svg>`
  )
}

module.exports = { DIR, SHARE, drawings, mark }

if (require.main === module) {
  const text = JSON.stringify(drawings()) + '\n'
  if (process.argv.includes('--check')) {
    const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text
    console.log(same ? 'src/mark/drawings.json is what his files give' : 'src/mark/drawings.json is not what his files give: run node docs/qa/marks.cjs')
    if (!same) process.exitCode = 1
  } else {
    fs.writeFileSync(OUT, text)
    console.log(`wrote src/mark/drawings.json (${text.length} bytes, ${LOGOS.length} logos)`)
  }
}
