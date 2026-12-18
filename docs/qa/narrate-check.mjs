// Checks every narration line word for word: each file transcribed back and compared with the passage
// (spelling such as labour/labor, numbers and "to day" aside). Dev server running; ONLY=<regex> or CHAPTER=<id> for some.
//   NODE_USE_ENV_PROXY=1 node docs/qa/narrate-check.mjs
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const d = JSON.parse(readFileSync(new URL('../../src/content/narration.json', import.meta.url), 'utf8'))
const key = (t) => { const s = t.replace(/\s+/g, '').toLowerCase(); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 } return h.toString(36).padStart(7, '0') }
const b = await chromium.launch(); const p = await b.newPage()
await p.goto('http://localhost:5199/?gl=off', { waitUntil: 'networkidle' })
// As narrate.mjs reads a passage: without its drawings (the seals' Hebrew and Greek) and what is not read ([data-unspoken]).
const all = await p.$$eval('.env > .passage, .fth-passage, .brk-passage, .brk-scripture, .dz-passage', (e) => (e.forEach((x) => x.querySelectorAll('svg, [data-unspoken]').forEach((n) => n.remove())), e.map((x) => ({ c: x.closest('section.chapter').dataset.chapter, text: x.textContent, read: [...x.querySelectorAll('.brk-translation')].reduce((t, n) => t.replace(n.innerText, ''), x.innerText), s: x.matches('.fth-scripture, .brk-scripture') }))))
await b.close()
// ONLY=<regex> on the words, CHAPTER=<id> (e.g. life) for one chapter.
const pick = all.filter((x) => (!process.env.ONLY || new RegExp(process.env.ONLY).test(x.read)) && (!process.env.CHAPTER || x.c === process.env.CHAPTER))
const norm = (t) => t.toLowerCase().replace(/\bto day\b/g, 'today').replace(/labour/g, 'labor').replace(/['’]/g, '').replace(/[—–-]/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean)
let bad = 0
const one = async (x) => {
  // As shown, or as written (his straight apostrophes are shown as true ones: src/content/typeset.ts).
  const l = d.lines[key(x.text)] ?? d.lines[key(x.text.replace(/’/g, "'"))]
  const fd = new FormData()
  fd.append('model', 'gpt-4o-transcribe')
  fd.append('file', new Blob([readFileSync(new URL('../../public/' + l.src, import.meta.url))], { type: 'audio/mpeg' }), 'a.mp3')
  const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', body: fd })
  const j = await r.json()
  const a = norm(x.read), h = norm(j.text ?? '')
  // word-level diff count via LCS
  const dp = Array.from({ length: a.length + 1 }, () => Array.from({ length: h.length + 1 }, () => 0))
  for (let i = 1; i <= a.length; i++) for (let k = 1; k <= h.length; k++) dp[i][k] = a[i - 1] === h[k - 1] ? dp[i - 1][k - 1] + 1 : Math.max(dp[i - 1][k], dp[i][k - 1])
  const lcs = dp[a.length][h.length], missing = a.length - lcs, extra = h.length - lcs
  if (missing || extra) bad++
  if (missing || extra) console.log(`${x.c.padEnd(9)} ${x.s ? 'verse' : '     '} words ${a.length} missing ${missing} extra ${extra}  ${x.read.slice(0, 45).replace(/\n/g, ' ')}`)
  if (missing || extra) { let i = a.length, k = h.length; const out = []; while (i > 0 || k > 0) { if (i > 0 && k > 0 && a[i - 1] === h[k - 1]) { i--; k-- } else if (k > 0 && (i === 0 || dp[i][k - 1] >= dp[i - 1][k])) { out.unshift('+' + h[--k]) } else { out.unshift('-' + a[--i]) } } console.log('   diff:', out.join(' ')) }
}
for (let i = 0; i < pick.length; i += 6) await Promise.all(pick.slice(i, i + 6).map((x) => one(x).catch((e) => console.log('ERR', e.message, x.read.slice(0, 40)))))
console.log('checked', pick.length, 'flagged', bad)
