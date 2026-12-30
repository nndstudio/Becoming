// The lines of a story that reads itself (the editorial edition), as docs/qa/read-along.py wants them, from the same
// data the page is made of (src/ed/tales.ts), so their ids are the page's own (Tale.tsx, `data-say`):
//
//   node docs/qa/read-lines.mjs <story>     JSON: [{ id, shown, say, text?, cut? }, …]
//
// shown: its words on the page. say: what the narrator is given (null: the narrator has it, `text` its key's words; with
// `cut`, the n-th part of that recording: The Breaking's three verses were read as one).
import { createServer } from 'vite'

// the manifest shows itself on the window in dev
globalThis.window ??= globalThis
const id = process.argv[2]
const vite = await createServer({ configFile: false, root: new URL('../../', import.meta.url).pathname, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } })
const { taleOf } = await vite.ssrLoadModule('/src/ed/tales.ts')
const { CHAPTER_III, caseOf } = await vite.ssrLoadModule('/src/content/design.ts')
const tale = taleOf(id)
if (!tale) throw new Error(`no story ${id}`)

/** His capitals as they are said: a sentence. */
const plain = (s) =>
  s === s.toUpperCase()
    ? s
        .toLowerCase()
        .replace(/(^|[.!?]\s+)(\p{L})/gu, (m) => m.toUpperCase())
        .replace(/\bi\b/g, 'I')
    : s
const stop = (s) => (/[.!?]$/.test(s) ? s : `${s}.`)
const said = (s) => stop(plain(s.replace(/BECOMING NN|Becoming NN/g, 'Becoming N N')))
const out = []
const line = (id, shown, say = said(shown)) => out.push({ id, shown, say })

const T = tale.title
const name = T.name.map((l) => l.t).join(id === 'awakening' ? '' : ' ')
line('title', '', said(name))
if (T.sub) line('sub', T.sub)
if (T.lead) line('lead', T.lead)

const block = (b, at) => {
  if (b.kind === 'pass') return out.push({ id: at, shown: b.paras.join(' '), say: null, text: b.paras.join('\n\n') })
  if (b.kind === 'state') {
    if (b.paras.length > 1) line(`${at}.k`, b.paras[0], b.paras[0])
    return line(at, b.paras[b.paras.length - 1])
  }
  if (b.kind === 'verse') return
  const [kind, which] = b.ex.split(':')
  if (kind === 'opening') {
    const O = CHAPTER_III.opening
    line(`${at}.w`, O.words.join(' '))
    O.stats.forEach((s, j) => line(`${at}.s${j}`, `${s.value} ${s.label}`, `${{ '15+': 'Fifteen plus', '20+': 'Twenty plus' }[s.value]} ${s.label.toLowerCase()}.`))
    line(`${at}.l`, O.line)
  } else if (kind === 'brands') line(`${at}.n`, CHAPTER_III.brandMoments[which].join(' '), CHAPTER_III.brandMoments[which].join('. ').replace('JCPenney', 'J C Penney').replace('GUESS', 'Guess') + '.')
  else if (kind === 'case') {
    const c = caseOf(which)
    line(`${at}.n`, c.name, stop(c.name.replace(' / ', '. ')))
    line(`${at}.t`, c.title)
    if (c.about.replace(/\W/g, '').toLowerCase() !== c.title.replace(/\W/g, '').toLowerCase()) line(`${at}.a`, c.about)
  } else if (kind === 'disciplines') line(`${at}.n`, 'The Architecture of Imagination')
  else if (kind === 'system') line(`${at}.t`, 'Order within complexity.')
  else if (kind === 'directory') line(`${at}.n`, 'The work, by industry')
  else if (kind === 'gateway') line(`${at}.n`, CHAPTER_III.gateway.statement)
}
tale.intro.forEach((b, j) => block(b, `i${j}`))
tale.sections.forEach((s, k) => {
  // The Life's sections are numbered over their headings: the heading is said, the numeral is not
  // (nor a name that is its heading again)
  const same = (a, b) => a.replace(/\W/g, '').toLowerCase() === (b ?? '').replace(/\W/g, '').toLowerCase()
  if (id !== 'life' && !same(s.kick, s.heading ?? s.sig?.join(' '))) line(`t${k}`, s.kick)
  if (s.heading) line(`h${k}`, s.heading)
  if (s.sig) line(`h${k}`, s.sig.join(' '))
  if (s.after) line(`a${k}`, s.after)
  if (s.lead) line(`l${k}`, s.lead)
  s.blocks.forEach((b, j) => block(b, `p${k}.${j}`))
  const vs = s.blocks.map((b, j) => [b, j]).filter(([b]) => b.kind === 'verse')
  const all = vs.find(([b]) => b.say)?.[0].say
  vs.forEach(([b, j], n) => out.push({ id: `p${k}.${j}`, shown: `${b.paras.join(' ')} ${b.cite}`, say: null, text: all, cut: n, of: vs.length }))
})
await vite.close()
process.stdout.write(JSON.stringify(out))
