// His logos, read from their files (src/assets/brand/marks/: since 2026-12-21 his Hexagon and his Star, redrawn from
// his own pictures by docs/qa/logos/ and approved by him; before them his pack "BECOMING NN - Four Sacred Seals",
// 2026-12-20, now in archive/logos/; the record: docs/licences/becoming-nn-logos.md), for the site and for the
// pictures made in Chromium.
//
//   node docs/qa/marks.cjs            writes src/mark/drawings.json (the drawings the site draws: all three levels)
//   node docs/qa/marks.cjs --check    reads every file and says what it holds, writing nothing; it fails if
//                                     src/mark/drawings.json is not what the files give
//
//   const { mark } = require('./marks.cjs')
//   mark(1, 'Desktop', 452)           logo 1 as inline SVG in currentColor, 452 px, as the site draws it
//
// To change the logos (the artist, 2026-12-20: "I'll be creating more evolved design for the logo next week but
// let's use these for now"): put his new files in that folder under the same kind of name
// (BNN-<number>-<Name>-<Level>-Black.svg), take the old ones out, run this, then the share pictures' scripts. The
// site takes the logos, their number and their order from drawings.json; nothing else names them.
//
// Each file is his logo's drawing, used as it is: lines of sacred geometry (circles, polygons, paths) in one weight, cut
// clear of the letters by a mask, and the letters BNN as filled shapes. This script only reads it: it changes no
// shape, weight or position. It stops at anything it does not know (another element, a link, a script, a style,
// a canvas that is not 0 0 width height, a path that moves and draws nothing), so a file is never drawn half
// understood. The one thing it adds is the view: a square about the drawing's own
// centre that holds all of it, PAD units clear, so every logo fills its place alike.
const fs = require('node:fs')
const path = require('node:path')

const DIR = path.resolve(__dirname, '../../src/assets/brand/marks')
const OUT = path.resolve(__dirname, '../../src/mark/drawings.json')
/** The levels of detail the site draws (his own names): Mobile and Tablet where the logo is small, Desktop for the
    opening, where it is drawn large as it is revealed (mark/Reveal.tsx), and on the share card. */
const SITE = ['Mobile', 'Tablet', 'Desktop']
const LEVELS = ['Mobile', 'Tablet', 'Desktop']
const PAD = 4
/** The logo the share pictures keep: a picture made once cannot follow the days (the board he approved, 2026-12-20). */
const SHARE = 1

const fail = (file, why) => {
  throw new Error(`${path.basename(file)}: ${why}`)
}

/** The file as a tree of { tag, attrs, kids }: a small reader for these files, which stops at what it does not know. */
function tree(file) {
  const s = fs.readFileSync(file, 'utf8')
  if (/<!|<\?|&/.test(s)) fail(file, 'holds a declaration, a comment or an entity')
  const root = { tag: '#root', attrs: {}, kids: [] }
  const open = [root]
  const re = /<(\/?)([A-Za-z][\w-]*)((?:\s+[\w:-]+="[^"<>]*")*)\s*(\/?)>|([^<]+)/g
  let last = 0
  for (let m; (m = re.exec(s)); last = re.lastIndex) {
    if (m.index !== last) fail(file, `cannot read it at character ${last}`)
    const top = open[open.length - 1]
    if (m[5] !== undefined) {
      if (m[5].trim() && top.tag !== 'title' && top.tag !== 'desc') fail(file, `text outside its title: ${m[5].trim().slice(0, 40)}`)
      continue
    }
    if (m[1]) {
      if (top.tag !== m[2]) fail(file, `</${m[2]}> closes <${top.tag}>`)
      open.pop()
      continue
    }
    const attrs = {}
    for (const a of m[3].matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[a[1]] = a[2]
    const node = { tag: m[2], attrs, kids: [] }
    top.kids.push(node)
    if (!m[4]) open.push(node)
  }
  if (last !== s.length || open.length !== 1) fail(file, 'does not end where it should')
  return root
}

/** Only these attributes, each of them present. */
function only(file, node, names) {
  for (const k of Object.keys(node.attrs)) if (!names.includes(k)) fail(file, `<${node.tag}> has ${k}="${node.attrs[k]}", which this script does not know`)
  for (const k of names) if (!(k in node.attrs)) fail(file, `<${node.tag}> has no ${k}`)
}
const num = (file, v) => {
  if (!/^-?\d+(\.\d+)?$/.test(v)) fail(file, `"${v}" is not a number`)
  return +v
}

/** A path's commands as absolute segments [kind, ...points]; lines and Bézier curves only. */
function segments(file, d) {
  const out = []
  const t = d.match(/[A-Za-z]|-?\d+(?:\.\d+)?/g) || []
  if (t.join('') !== d.replace(/[\s,]+/g, '')) fail(file, `cannot read the path ${d.slice(0, 40)}`)
  if (t[0] !== 'M') fail(file, `a path does not begin with a move: ${d.slice(0, 40)}`)
  let i = 0
  let x = 0
  let y = 0
  let sx = 0
  let sy = 0
  /** segments since the last move: a move that draws nothing (a dot, with round caps) is not measured, so it stops the reader */
  let made = 1
  const idle = () => fail(file, `a path moves and draws nothing: ${d.slice(0, 40)}`)
  const n = () => {
    if (i >= t.length || /[A-Za-z]/.test(t[i])) fail(file, `a path ends early: ${d.slice(0, 40)}`)
    return +t[i++]
  }
  while (i < t.length) {
    let c = t[i++]
    if (!/^[MLHVQCZ]$/.test(c)) fail(file, `a path uses "${c}", which this script does not know`)
    do {
      const from = [x, y]
      if (c === 'M') {
        if (!made) idle()
        made = 0
        sx = n()
        sy = n()
        x = sx
        y = sy
        // SVG: further pairs after a move's first are lines to those points
        c = 'L'
        continue
      }
      // the points the command gives, the last of them where it ends
      const pts = []
      if (c === 'L') pts.push([n(), n()])
      else if (c === 'H') pts.push([n(), y])
      else if (c === 'V') pts.push([x, n()])
      else if (c === 'Q') pts.push([n(), n()], [n(), n()])
      else if (c === 'C') pts.push([n(), n()], [n(), n()], [n(), n()])
      else pts.push([sx, sy])
      const to = pts[pts.length - 1]
      if (c !== 'Z' || to[0] !== x || to[1] !== y) made = out.push([c === 'Q' || c === 'C' ? c : 'L', from, ...pts])
      x = to[0]
      y = to[1]
    } while (c !== 'Z' && i < t.length && !/[A-Za-z]/.test(t[i]))
  }
  if (!made) idle()
  return out
}

/** The furthest a segment reaches: [minX, minY, maxX, maxY]. */
function reach(seg) {
  const pts = [seg[1], seg[seg.length - 1]]
  const at = (t) => {
    const u = 1 - t
    if (seg[0] === 'Q') return [0, 1].map((k) => u * u * seg[1][k] + 2 * u * t * seg[2][k] + t * t * seg[3][k])
    return [0, 1].map((k) => u * u * u * seg[1][k] + 3 * u * u * t * seg[2][k] + 3 * u * t * t * seg[3][k] + t * t * t * seg[4][k])
  }
  for (const k of [0, 1]) {
    const ts = []
    if (seg[0] === 'Q') {
      const den = seg[1][k] - 2 * seg[2][k] + seg[3][k]
      if (den) ts.push((seg[1][k] - seg[2][k]) / den)
    } else if (seg[0] === 'C') {
      // the derivative's roots: a t² + b t + c = 0
      const a = -seg[1][k] + 3 * seg[2][k] - 3 * seg[3][k] + seg[4][k]
      const b = 2 * (seg[1][k] - 2 * seg[2][k] + seg[3][k])
      const c = seg[2][k] - seg[1][k]
      if (Math.abs(a) < 1e-12) {
        if (b) ts.push(-c / b)
      } else {
        const q = b * b - 4 * a * c
        if (q >= 0) ts.push((-b + Math.sqrt(q)) / (2 * a), (-b - Math.sqrt(q)) / (2 * a))
      }
    }
    for (const t of ts) if (t > 0 && t < 1) pts.push(at(t))
  }
  return [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))]
}

/** rotate(a cx cy), the one transform his files use: the same turn applied to a point. */
function turn(file, transform) {
  const m = /^rotate\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)$/.exec(transform)
  if (!m) fail(file, `the transform "${transform}" is not a rotate(angle cx cy)`)
  const [a, cx, cy] = [(+m[1] * Math.PI) / 180, +m[2], +m[3]]
  return ([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]
}

const join = (a, b) => (a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b)
const grow = (b, by) => [b[0] - by, b[1] - by, b[2] + by, b[3] + by]

/** One file, read: what the site needs to draw it, and what it measures. */
function read(file) {
  const root = tree(file)
  const svg = root.kids[0]
  if (root.kids.length !== 1 || svg.tag !== 'svg') fail(file, 'is not one <svg>')
  only(file, svg, ['xmlns', 'width', 'height', 'viewBox'])
  const canvas = [num(file, svg.attrs.width), num(file, svg.attrs.height)]
  if (svg.attrs.xmlns !== 'http://www.w3.org/2000/svg') fail(file, 'is not in the SVG namespace')
  if (svg.attrs.viewBox !== `0 0 ${svg.attrs.width} ${svg.attrs.height}`) fail(file, 'its canvas is not 0 0 width height')
  const [title, desc, defs, wrap, ...more] = svg.kids
  if (more.length || title?.tag !== 'title' || desc?.tag !== 'desc' || defs?.tag !== 'defs' || wrap?.tag !== 'g') fail(file, 'is not title, desc, defs and one group')
  for (const node of [title, desc, defs]) only(file, node, [])
  if (title.kids.length || desc.kids.length) fail(file, 'its title or desc holds an element')

  // the mask that keeps the geometry clear of the letters: a white field with one black shape cut out of it
  const mask = defs.kids[0]
  if (defs.kids.length !== 1 || mask.tag !== 'mask') fail(file, 'its defs are not one mask')
  only(file, mask, ['id', 'maskUnits', 'x', 'y', 'width', 'height'])
  if (mask.attrs.maskUnits !== 'userSpaceOnUse') fail(file, 'its mask is not in user units')
  const field = ['x', 'y', 'width', 'height'].map((k) => num(file, mask.attrs[k]))
  const [white, cut, ...extra] = mask.kids
  if (extra.length || white?.tag !== 'rect' || cut?.tag !== 'path') fail(file, 'its mask is not a field and one shape')
  only(file, white, ['width', 'height', 'fill'])
  if (white.attrs.fill !== 'white' || num(file, white.attrs.width) !== field[2] || num(file, white.attrs.height) !== field[3] || field[0] || field[1])
    fail(file, 'its mask is not a white field over the whole of it')
  only(file, cut, ['d', 'fill', 'stroke', 'stroke-width', 'stroke-linejoin'])
  if (cut.attrs.fill !== 'black' || cut.attrs.stroke !== 'black' || cut.attrs['stroke-linejoin'] !== 'round') fail(file, 'its mask cuts in another way')
  segments(file, cut.attrs.d)

  // one group moved as a whole, holding the geometry and then the letters
  only(file, wrap, ['transform'])
  const shift = /^translate\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)$/.exec(wrap.attrs.transform)
  if (!shift) fail(file, `its group's transform "${wrap.attrs.transform}" is not a translate(x y)`)
  const [geo, letters, ...rest] = wrap.kids
  if (rest.length || geo?.tag !== 'g' || letters?.tag !== 'g') fail(file, 'is not geometry and letters')
  only(file, geo, ['id', 'mask', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'])
  if (geo.attrs.mask !== `url(#${mask.attrs.id})` || geo.attrs.fill !== 'none' || geo.attrs.stroke !== '#000000' || geo.attrs['stroke-linecap'] !== 'round' || geo.attrs['stroke-linejoin'] !== 'round')
    fail(file, 'its geometry is drawn in another way')
  const line = num(file, geo.attrs['stroke-width'])

  const draw = []
  let bounds = null
  const shape = (node) => {
    if (node.tag === 'g') {
      only(file, node, ['id'])
      return node.kids.forEach(shape)
    }
    if (node.kids.length) fail(file, `<${node.tag}> holds something`)
    if (node.tag === 'circle') {
      only(file, node, ['cx', 'cy', 'r'])
      const [cx, cy, r] = ['cx', 'cy', 'r'].map((k) => num(file, node.attrs[k]))
      draw.push(['circle', { cx, cy, r }])
      bounds = join(bounds, [cx - r, cy - r, cx + r, cy + r])
    } else if (node.tag === 'polygon') {
      only(file, node, ['points'])
      const pts = node.attrs.points.split(' ').map((p) => p.split(',').map((v) => num(file, v)))
      if (pts.length < 3 || pts.some((p) => p.length !== 2)) fail(file, `a polygon's points: ${node.attrs.points.slice(0, 40)}`)
      draw.push(['polygon', { points: pts.map((p) => p.join(',')).join(' ') }])
      for (const [x, y] of pts) bounds = join(bounds, [x, y, x, y])
    } else if (node.tag === 'path') {
      const turned = 'transform' in node.attrs
      only(file, node, turned ? ['transform', 'd'] : ['d'])
      const to = turned ? turn(file, node.attrs.transform) : (p) => p
      for (const seg of segments(file, node.attrs.d)) bounds = join(bounds, reach([seg[0], ...seg.slice(1).map(to)]))
      draw.push(['path', turned ? { d: node.attrs.d, transform: node.attrs.transform } : { d: node.attrs.d }])
    } else fail(file, `<${node.tag}> in the geometry, which this script does not know`)
  }
  geo.kids.forEach(shape)
  if (!draw.length || !bounds) fail(file, 'has no geometry')
  // round caps and joins: a line reaches half its weight past its points, whichever way it runs
  bounds = grow(bounds, line / 2)

  only(file, letters, ['id', 'fill', 'stroke'])
  if (letters.attrs.fill !== '#000000' || letters.attrs.stroke !== 'none') fail(file, 'its letters are drawn in another way')
  const glyphs = letters.kids.map((node) => {
    if (node.tag !== 'path' || node.kids.length) fail(file, `<${node.tag}> among the letters`)
    const rule = 'fill-rule' in node.attrs
    only(file, node, rule ? ['id', 'fill-rule', 'd'] : ['id', 'd'])
    if (rule && node.attrs['fill-rule'] !== 'evenodd') fail(file, `a letter's fill-rule is ${node.attrs['fill-rule']}`)
    for (const seg of segments(file, node.attrs.d)) bounds = join(bounds, reach(seg))
    return rule ? [node.attrs.d, 'evenodd'] : [node.attrs.d]
  })
  if (!glyphs.length) fail(file, 'has no letters')

  // The geometry, the letters and the mask's shape share one set of coordinates, inside the group's own move; the
  // site draws them there and leaves the move out, since the view below is taken from the drawing itself.
  const [x0, y0, x1, y1] = bounds
  if (x0 < field[0] || y0 < field[1] || x1 > field[0] + field[2] || y1 > field[1] + field[3]) fail(file, 'draws outside its mask, which would cut it')
  if (x0 + +shift[1] < 0 || y0 + +shift[2] < 0 || x1 + +shift[1] > canvas[0] || y1 + +shift[2] > canvas[1]) fail(file, 'draws outside its own canvas')
  const half = Math.max(x1 - x0, y1 - y0) / 2 + PAD
  const r2 = (v) => Math.round(v * 100) / 100
  return {
    view: [r2((x0 + x1) / 2 - half), r2((y0 + y1) / 2 - half), r2(2 * half)],
    field,
    clear: [cut.attrs.d, num(file, cut.attrs['stroke-width'])],
    line,
    draw,
    letters: glyphs,
    // not written to the site's data: for the checks
    bounds: bounds.map(r2),
    shift: [+shift[1], +shift[2]],
  }
}

/** His logos in their own order, each with the levels of detail he sent: [{ n, name, base, levels: { Mobile: file, … } }]. */
function files() {
  const found = new Map()
  for (const f of fs.readdirSync(DIR).sort()) {
    const m = /^(BNN-(\d+)-([A-Za-z-]+))-(Desktop|Tablet|Mobile)-Black\.svg$/.exec(f)
    if (!m) throw new Error(`${f}: not named BNN-<number>-<Name>-<Level>-Black.svg`)
    if (!found.has(m[1])) found.set(m[1], { n: +m[2], name: m[3].replace(/-/g, ' '), base: m[1], levels: {} })
    found.get(m[1]).levels[m[4]] = path.join(DIR, f)
  }
  const all = [...found.values()].sort((a, b) => a.n - b.n)
  if (!all.length) throw new Error(`no logos in ${DIR}`)
  all.forEach((m, i) => {
    if (m.n !== i + 1) throw new Error(`${m.base}: the logos should be numbered 1, 2, 3 … in the order they take their turn`)
    for (const level of SITE) if (!m.levels[level]) throw new Error(`${m.base}: no ${level} file`)
  })
  return all
}

/** The site's data: every logo at the levels the site draws. */
function drawings() {
  return {
    marks: files().map((m) => ({
      name: m.name,
      ...Object.fromEntries(
        SITE.map((level) => {
          const { view, field, clear, line, draw, letters } = read(m.levels[level])
          return [level, { view, field, clear, line, draw, letters }]
        }),
      ),
    })),
  }
}

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
let count = 0

/**
 * Logo n (from 1) at a level of detail, as inline SVG in currentColor, `size` px square: what src/mark/Mark.tsx
 * draws on the site, for the pictures made in Chromium.
 */
function mark(n, level, size) {
  const m = files()[n - 1]
  if (!m || !m.levels[level]) throw new Error(`no logo ${n} at ${level}`)
  const d = read(m.levels[level])
  const id = `mk${++count}`
  const [fx, fy, fw, fh] = d.field
  const shapes = d.draw.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ')}/>`).join('')
  const letters = d.letters.map(([path, rule]) => `<path${rule ? ` fill-rule="${rule}"` : ''} d="${esc(path)}"/>`).join('')
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="bnn" data-mark="${n}" width="${size}" height="${size}" viewBox="${d.view[0]} ${d.view[1]} ${d.view[2]} ${d.view[2]}" aria-hidden="true">` +
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="${fx}" y="${fy}" width="${fw}" height="${fh}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="#fff"/>` +
    `<path d="${esc(d.clear[0])}" fill="#000" stroke="#000" stroke-width="${d.clear[1]}" stroke-linejoin="round"/></mask>` +
    `<g mask="url(#${id})" fill="none" stroke="currentColor" stroke-width="${d.line}" stroke-linecap="round" stroke-linejoin="round">${shapes}</g>` +
    `<g fill="currentColor">${letters}</g></svg>`
  )
}

module.exports = { DIR, LEVELS, SITE, PAD, SHARE, files, read, drawings, mark }

if (require.main === module) {
  const check = process.argv.includes('--check')
  for (const m of files())
    for (const level of LEVELS) {
      if (!m.levels[level]) continue
      const d = read(m.levels[level])
      console.log(`${String(m.n).padStart(2, '0')} ${m.name.padEnd(20)} ${level.padEnd(8)} ${String(d.draw.length).padStart(2)} shapes, line ${d.line}, clear ${d.clear[1]}, view ${d.view.join(' ')}`)
    }
  if (check && (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== JSON.stringify(drawings()) + '\n')) {
    console.error('src/mark/drawings.json is not what these files give: run node docs/qa/marks.cjs')
    process.exitCode = 1
  }
  if (!check) {
    fs.mkdirSync(path.dirname(OUT), { recursive: true })
    fs.writeFileSync(OUT, JSON.stringify(drawings()) + '\n')
    console.log('wrote', path.relative(path.resolve(__dirname, '../..'), OUT), `(${fs.statSync(OUT).size} bytes)`)
  }
}
