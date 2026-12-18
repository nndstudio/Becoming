// The narrator's lines (src/content/narration.ts): every passage of the long
// stories, read verbatim by a stock generated voice (never an imitation of
// the artist's), loudness-matched, listed in src/content/narration.json.
//
//   dev server running:  npx vite --port 5199 --strictPort
//   (in a cloud session, run node with NODE_USE_ENV_PROXY=1 so fetch goes through the proxy that adds the key)
//   node docs/qa/narrate.mjs --list                 passages and keys, nothing generated
//   node docs/qa/narrate.mjs --check                what --voice would make (nothing when every line is in place)
//   node docs/qa/narrate.mjs --sample               one passage in every stock voice → scratch folder
//   node docs/qa/narrate.mjs --voice <name>         generate the missing lines into public/narration/
//   node docs/qa/narrate.mjs --voice <name> --only 5   the first five (a check)
//   --scripture <name>   scripture (I believe's and The Breaking's) in another voice (the artist, 2026-12-12: fable, scripture sage);
//                        without it, scripture keeps the voice narration.json records
//
// Auth: the environment's network secret for api.openai.com (no key in code),
// or OPENAI_API_KEY in the environment. Needs ffmpeg.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'

// Playwright as the machine has it (CommonJS resolution finds the global install).
const { chromium } = createRequire(import.meta.url)('playwright')

const ROOT = new URL('../../', import.meta.url).pathname
const MANIFEST = join(ROOT, 'src/content/narration.json')
const OUT = join(ROOT, 'public/narration')
const DEV = process.env.DEV_URL || 'http://localhost:5199/'
const NARRATED = '.env > .passage, .fth-passage, .brk-passage, .brk-scripture, .dz-passage'
const MODEL = 'gpt-4o-mini-tts'
const VOICES = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse']
const INSTRUCTIONS =
  'Read as the narrator of an artist’s own life story, in the first person. Warm, unhurried, intimate and sincere; ' +
  'a calm, low, grounded delivery with natural pauses between sentences. Never theatrical, never a performance, no accent put on. ' +
  'Scripture is read plainly and reverently. Read every word exactly as written.'

const arg = (k) => {
  const i = process.argv.indexOf(k)
  return i < 0 ? undefined : process.argv[i + 1] ?? true
}

// The same key as narrationKey() in src/content/narration.ts.
function key(text) {
  const s = text.replace(/\s+/g, '').toLowerCase()
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(36).padStart(7, '0')
}

async function passages() {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(DEV + '?gl=off', { waitUntil: 'networkidle' })
  const list = await page.$$eval(NARRATED, (els) => {
    // A passage's words as the site's spokenText takes them: without its drawings (the seals under the
    // scripture carry the verse in Hebrew or Greek as svg text, which is neither keyed nor read) and without what
    // is shown but not read ([data-unspoken]: his signature at Chapter VI's close).
    els.forEach((e) => e.querySelectorAll('svg, [data-unspoken]').forEach((s) => s.remove()))
    // The licence note under a verse ("King James Version (public domain)") is small print, not read.
    return els.map((e) => ({ chapter: e.closest('section.chapter')?.dataset.chapter ?? '', scripture: e.matches('.fth-scripture, .brk-scripture'), text: e.textContent ?? '', read: [...e.querySelectorAll('.brk-translation')].reduce((t, n) => t.replace(n.innerText, ''), e.innerText) }))
  })
  await browser.close()
  const seen = new Set()
  return list
    .map((p) => ({ ...p, key: key(p.text), read: p.read.replace(/\s*\n\s*/g, '\n').trim() }))
    .filter((p) => p.read && !seen.has(p.key) && seen.add(p.key))
}

async function speak(text, voice, file) {
  const headers = { 'Content-Type': 'application/json' }
  if (process.env.OPENAI_API_KEY) headers.Authorization = `Bearer ${process.env.OPENAI_API_KEY}`
  for (let n = 0; ; n++) {
    const r = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: MODEL, voice, input: text, instructions: INSTRUCTIONS, response_format: 'wav' }),
    })
    if (r.ok) return writeFileSync(file, Buffer.from(await r.arrayBuffer()))
    const why = await r.text()
    if (n < 4 && (r.status === 429 || r.status >= 500)) {
      await new Promise((ok) => setTimeout(ok, 2000 * 2 ** n))
      continue
    }
    throw new Error(`speech ${r.status}: ${why.slice(0, 300)}`)
  }
}

// −16 LUFS, a breath of silence trimmed from each end, mono MP3 at 64 kb/s.
function master(wav, mp3) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-af',
    'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11',
    '-ac', '1', '-ar', '44100', '-b:a', '64k', mp3])
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3]).toString()
  return Math.round(parseFloat(out) * 100) / 100
}

const list = await passages()
console.log(`${list.length} passages (${[...new Set(list.map((p) => p.chapter))].join(', ')})`)

// His straight apostrophes are shown as true ones (src/content/typeset.ts), and the lines were made from his
// words as written. As narrationOf() does, a passage keeps the line found by its words as written when not as
// shown: their key, and the words its file is named for, so a change of typography alone makes nothing again.
const kept = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')).lines : {}
for (const p of list) {
  if (kept[p.key] || !p.text.includes('’')) continue
  const written = key(p.text.replace(/’/g, "'"))
  if (kept[written]) Object.assign(p, { key: written, read: p.read.replace(/’/g, "'") })
}

if (arg('--list')) {
  for (const p of list) console.log(p.key, p.chapter, JSON.stringify(p.read.slice(0, 70)))
} else if (arg('--sample')) {
  const dir = mkdtempSync(join(tmpdir(), 'narration-samples-'))
  const p = list.find((x) => x.chapter === 'beginning' && x.read.length > 200) ?? list[0]
  console.log('sample passage:', JSON.stringify(p.read))
  for (const v of VOICES) {
    const wav = join(dir, `${v}.wav`)
    await speak(p.read, v, wav)
    console.log(v, master(wav, join(dir, `${v}.mp3`)), 's')
  }
  console.log('samples in', dir)
} else if (typeof arg('--voice') === 'string') {
  const main = arg('--voice')
  const only = Number(arg('--only')) || Infinity
  const data = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { voice: '', lines: {} }
  // Scripture keeps the voice the manifest records ("fable; scripture sage") unless --scripture names another, as
  // --check reads it: without that, `--voice fable` began to remake the sage scripture in fable (2026-12-18).
  const scripture = typeof arg('--scripture') === 'string' ? arg('--scripture') : (data.voice.split('; scripture ')[1] ?? main)
  data.voice = scripture === main ? main : `${main}; scripture ${scripture}`
  mkdirSync(OUT, { recursive: true })
  const tmp = mkdtempSync(join(tmpdir(), 'narration-'))
  let made = 0
  for (const p of list) {
    if (made >= only) break
    const voice = p.scripture ? scripture : main
    // The file is named for its text too, so changed words never reuse old sound.
    const name = `${p.key}-${createHash('sha1').update(voice + p.read).digest('hex').slice(0, 8)}.mp3`
    const src = `narration/${name}`
    if (data.lines[p.key]?.src === src && existsSync(join(ROOT, 'public', src))) continue
    const wav = join(tmp, p.key + '.wav')
    await speak(p.read, voice, wav)
    data.lines[p.key] = { src, dur: master(wav, join(ROOT, 'public', src)) }
    writeFileSync(MANIFEST, JSON.stringify(data, null, 2) + '\n')
    made++
    console.log(`${made}  ${p.chapter}  ${data.lines[p.key].dur}s  ${p.read.slice(0, 60)}`)
  }
  // Lines whose passage is gone.
  const live = new Set(list.map((p) => p.key))
  for (const k of Object.keys(data.lines)) if (!live.has(k)) delete data.lines[k]
  writeFileSync(MANIFEST, JSON.stringify(data, null, 2) + '\n')
  // Files no line uses any more (a passage changed, or its voice).
  const used = new Set(Object.values(data.lines).map((l) => l.src.replace(/^narration\//, '')))
  for (const f of readdirSync(OUT)) if (f.endsWith('.mp3') && !used.has(f)) unlinkSync(join(OUT, f))
  console.log(`${made} made, ${Object.keys(data.lines).length} of ${list.length} passages narrated`)
} else if (arg('--check')) {
  // What --voice would make, without making it: each passage whose line or file is missing or out of date.
  const data = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { voice: '', lines: {} }
  const [main, scripture = main] = data.voice.split('; scripture ')
  const stale = list.filter((p) => {
    const src = `narration/${p.key}-${createHash('sha1').update((p.scripture ? scripture : main) + p.read).digest('hex').slice(0, 8)}.mp3`
    return data.lines[p.key]?.src !== src || !existsSync(join(ROOT, 'public', src))
  })
  for (const p of stale) console.log('would make', p.key, p.chapter, JSON.stringify(p.read.slice(0, 70)))
  console.log(`${list.length - stale.length} of ${list.length} passages have their line`)
} else {
  console.log('use --list, --check, --sample or --voice <name>')
}
