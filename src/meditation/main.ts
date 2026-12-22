/**
 * The meditation room, becomingnn.com/meditation/ (the artist, 2026-12-18; his approved mockup, built as it was):
 * the door, his words with her voice on the breath, the ember behind closed eyes, the return, and then the room stays
 * as long as wanted, the music going on through the three calm songs.
 *
 * On the site (the approved board): Leave goes back to where the visitor was in BECOMING (to its first page when the
 * room was opened from elsewhere); Share sends the room's address with his first line; an iPhone plays it with the
 * ring switch on silent and keeps the screen awake. The session waits while a call or the lock screen holds the
 * sound, and carries on from where it was.
 */
import './room.css'
import { ROOM_LINES, ROOM_MUSIC, ROOM_VOICE, type RoomSong } from '../content/meditation'
import { RoomLight } from './light'
import { RoomMusic, graph, scheduleBreaths, scheduleOnce, scheduleVoices, toneAt, type Graph } from './sound'
import { AT, AUTO, FRAMES, QA, RETURN, SETTLED, STILL, STILL_IN, breathAt, clamp, lightAt } from './session'
import { RoomWords } from './words'

/** The site's root, where the music and her voice are: the room's script sits one folder below it (assets/), wherever
 * the site is served from. */
const ROOT = import.meta.env.DEV ? '/' : new URL('../', import.meta.url).href
/** The room's own address, as shared. */
const SITE = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '')
const ADDRESS = SITE ? `${SITE}/meditation/` : new URL('./', location.href).href

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const root = document.documentElement
const light = new RoomLight($<HTMLCanvasElement>('light'), $('fallback'))
const words = new RoomWords($('words'), $('said'))
const enterBtn = $<HTMLButtonElement>('enter')
const door = [$('mast'), $('label'), $('hint'), enterBtn]
const quiet = $('quiet')
const credit = $('credit')
const toast = $('toast')
const shareBtn = $<HTMLButtonElement>('share')
const voiceBtn = $<HTMLButtonElement>('voice')

// ---------------------------------------------------------------------------------------------------------------
// Before Enter: her four lines (about 170 KB; the door's circle draws itself as they come) and the type. The music
// streams once the visitor is in: it rises over the first 16 seconds, so it needs nothing in advance.
let load = 0
let ready = false
const voiceBytes: Promise<(ArrayBuffer | null)[]> = (async () => {
  const got = ROOM_VOICE.map(() => 0)
  const size = ROOM_VOICE.map(() => 45e3)
  return Promise.all(
    ROOM_VOICE.map(async (path, i) => {
      try {
        const r = await fetch(ROOT + path)
        if (!r.ok || !r.body) throw new Error(String(r.status))
        size[i] = Number(r.headers.get('content-length')) || size[i]
        const reader = r.body.getReader()
        const parts: Uint8Array[] = []
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          parts.push(value)
          got[i] += value.length
          load = clamp(got.reduce((a, b) => a + b, 0) / size.reduce((a, b) => a + b, 0))
        }
        return await new Blob(parts as BlobPart[]).arrayBuffer()
      } catch {
        return null // the room goes on without this line
      }
    }),
  )
})()
// both faces now, his words' too: they first appear 20 seconds in, and must never wait for their type then
const fonts = Promise.all([document.fonts.load('italic 400 40px "Bodoni Moda"'), document.fonts.load('500 12px "Space Grotesk"')]).catch(() => [])
const fontsReady = Promise.race([fonts, new Promise((ok) => setTimeout(ok, 2500))])
void fontsReady.then(() => root.classList.remove('loading'))
const doorReady = Promise.all([voiceBytes, fontsReady]).then(() => {
  load = 1
  ready = true
  enterBtn.disabled = false
})

/** Arriving through the door in the site's Menu (RoomDoor.tsx), its circle has already drawn itself there: here it
 * opens whole, so the way in ends on the picture it began (Enter still waits for her lines). */
const THROUGH_DOOR = (() => {
  try {
    const at = Number(sessionStorage.getItem('becoming.door'))
    sessionStorage.removeItem('becoming.door')
    return at > 0 && Date.now() - at < 10000
  } catch {
    return false
  }
})()
// without WebGL the door went into the dark: the room's CSS light rises out of it (room.css)
if (THROUGH_DOOR) document.documentElement.classList.add('through-door')

// ---------------------------------------------------------------------------------------------------------------
// The session.
let entered = false
let leaving = false
let ctx: AudioContext | null = null
let G: Graph | null = null
let music: RoomMusic | null = null
/** The context's time at session second 0; the session runs on the sound's own clock, so it waits when the sound is
 * held (a call, the lock screen's pause) and the light and the words never drift from her voice. */
let t0 = 0
/** Where the sound never starts (no Web Audio, or never allowed), the light keeps the time itself. */
let wall = false
let wallFrom = 0
let wallAt = 0
let voiceOn = true
let held = false
let lock: WakeLockSentinel | null = null
let breathK = 0

function sessionTime() {
  if (!entered) return 0
  if (ctx && !wall) return Math.max(0, ctx.currentTime - t0)
  return wallAt + (performance.now() - wallFrom) / 1000
}

function playbackSession() {
  // iOS: play through the ring/silent switch, as a film would (as the site's engine does)
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
  } catch {
    /* not offered */
  }
}

async function keepAwake() {
  if (document.visibilityState !== 'visible' || leaving) return
  try {
    lock = (await navigator.wakeLock?.request('screen')) ?? null
  } catch {
    lock = null // the screen may sleep; the sound goes on while it is allowed to
  }
}

function credits(song: RoomSong) {
  credit.textContent = `Music · ${song.title} — ${song.artist}`
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title,
      artist: song.artist,
      album: 'The meditation room',
      artwork: [{ src: new URL('share-seal.jpg', ADDRESS).href, sizes: '1200x630', type: 'image/jpeg' }],
    })
  }
}

function enter() {
  if (entered || !ready) return
  entered = true
  for (const e of door) e.classList.add('fade-out')
  wallFrom = performance.now()
  wallAt = AT
  playbackSession()
  // Everything that needs the tap happens before the first wait: phones refuse sound once the tap's moment has passed.
  try {
    const c = new AudioContext({ latencyHint: 'playback' })
    ctx = c
    const g = graph(c)
    G = g
    const m = new RoomMusic(c, g.music, ROOT)
    music = m
    m.onSong = credits
    void m.start(AT).catch(() => {})
    void c.resume()
    t0 = c.currentTime - AT
    g.air.start()
    g.tone.frequency.setValueAtTime(toneAt(breathAt(AT)), 0)
    scheduleOnce(g, c, t0, AT)
    breathK = scheduleBreaths(g, c, t0, AT, AT + 70)
    window.setInterval(() => {
      if (ctx && G && !wall) breathK = scheduleBreaths(G, ctx, t0, sessionTime(), sessionTime() + 70, breathK)
    }, 5000)
    // her lines, once decoded
    void voiceBytes
      .then((all) => Promise.all(all.map((b) => (b ? c.decodeAudioData(b.slice(0)).catch(() => null) : null))))
      .then((voices) => {
        scheduleVoices(g, c, t0, Math.max(sessionTime() + 0.2, AT), voices)
        if (!voiceOn) g.voice.gain.value = 0
      })
    // the sound never started: the light keeps its own time
    window.setTimeout(() => {
      if (c.state !== 'running' && !held) {
        wallAt = sessionTime()
        wallFrom = performance.now()
        wall = true
      }
    }, 2500)
    c.addEventListener('statechange', () => {
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = c.state === 'running' ? 'playing' : 'paused'
    })
  } catch (e) {
    console.warn('The meditation room: no sound', e)
    wall = true
  }
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('pause', () => hold(true))
      navigator.mediaSession.setActionHandler('play', () => hold(false))
    } catch {
      /* not offered */
    }
  }
  void keepAwake()
}

/** The lock screen's pause: the whole room waits, sound and light. */
function hold(paused: boolean) {
  held = paused
  music?.hold(paused)
  if (ctx) void (paused ? ctx.suspend() : ctx.resume())
}

/** Back from a call, another app or the lock screen: the sound carries on, and the screen is kept awake again. */
function comeBack() {
  if (!entered || leaving || held) return
  if (ctx && ctx.state !== 'running') void ctx.resume()
  music?.resume()
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return
  comeBack()
  void keepAwake()
})
// A page brought back from the browser's memory (Back, after leaving) opens at the door again.
addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})

enterBtn.addEventListener('click', enter)
addEventListener('keydown', (e) => {
  if (!entered && ready && (e.key === 'Enter' || e.key === ' ') && !(e.target instanceof HTMLAnchorElement)) {
    e.preventDefault()
    enter()
  }
})

// The quiet controls: a touch, a move or a key brings them for a few seconds; after the return they stay.
let quietUntil = 0
function wake() {
  if (entered) quietUntil = performance.now() + 3500
}
addEventListener('pointermove', (e) => {
  light.pointer(e.clientX, e.clientY)
  wake()
})
addEventListener('pointerdown', () => {
  wake()
  comeBack()
})
addEventListener('keydown', wake)

voiceBtn.addEventListener('click', () => {
  voiceOn = !voiceOn
  voiceBtn.textContent = voiceOn ? 'Voice · on' : 'Voice · off'
  voiceBtn.setAttribute('aria-pressed', String(voiceOn))
  if (ctx && G) G.voice.gain.setTargetAtTime(voiceOn ? 0.95 : 0, ctx.currentTime, 0.3)
  wake()
})

let toastTimer = 0
function say(text: string) {
  toast.textContent = text
  toast.classList.add('on')
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => toast.classList.remove('on'), 3800)
}

/** Share: the room's address with his first line (the phone's own share sheet; elsewhere, copied). */
shareBtn.addEventListener('click', async () => {
  wake()
  const text = ROOM_LINES[0]
  const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> }
  if (nav.share) {
    try {
      await nav.share({ title: 'The meditation room', text, url: ADDRESS })
      return
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${ADDRESS}`)
    say('Link copied')
  } catch {
    say(ADDRESS)
  }
})

/** Leave: the light and the sound go down together, then back to where the visitor was in the site. */
$('leave').addEventListener('click', () => {
  if (leaving) return
  leaving = true
  if (ctx && G) G.master.gain.setTargetAtTime(0, ctx.currentTime, 0.35)
  $('veil').classList.add('on')
  void lock?.release().catch(() => {})
  let fromSite = false
  try {
    const from = new URL(document.referrer)
    fromSite = from.origin === location.origin && !from.pathname.includes('/meditation') && history.length > 1
  } catch {
    fromSite = false
  }
  window.setTimeout(() => {
    if (fromSite) history.back()
    else location.assign(ROOT)
  }, 1300)
})

// ---------------------------------------------------------------------------------------------------------------
// One frame.
let shareShown = false
function frame(t: number, isIn: boolean, tPre: number) {
  const L = isIn ? lightAt(t, true) : { ...lightAt(0, false), b: breathAt(tPre, 0) }
  light.draw(isIn ? t : tPre, L, load, ready || THROUGH_DOOR)
  words.draw(t, isIn)
  const settled = isIn && t > SETTLED
  const show = isIn && (settled || performance.now() < quietUntil)
  quiet.classList.toggle('on', show)
  credit.classList.toggle('on', show || (isIn && quiet.matches(':focus-within')))
  if (settled !== shareShown) {
    shareShown = settled
    shareBtn.hidden = !settled
  }
}

// The pace: 60 frames a second at most; 30 through the long stillness, where the light moves too slowly for the
// difference to show (it saves a phone's battery); a device that cannot keep up draws the light at fewer pixels.
let lastDraw = 0
let draws = 0
let drawn = 0
let late = 0
let span = 0
function loop(now: number) {
  requestAnimationFrame(loop)
  const t = sessionTime()
  const still = entered && t > 24 && (t < RETURN - 1 || t > SETTLED + 10)
  const interval = still ? 1000 / 30 : 1000 / 60
  const since = now - lastDraw
  if (since < interval - 3) return
  if (since < 250) {
    drawn++
    if (since > interval * 1.6) late++
  }
  if (now - span > 3000) {
    if (drawn > 20 && late / drawn > 0.3) light.lower()
    drawn = 0
    late = 0
    span = now
  }
  lastDraw = now
  draws++
  frame(t, entered, preTime(now))
}

/** The door's own clock before Enter (its breath, its slow drift): from the page's start, or, arriving through the
 * door, from its first frame, which is the picture the way in ended on. */
let pre0 = -1
function preTime(now: number) {
  if (pre0 < 0) pre0 = THROUGH_DOOR ? now : 0
  return (now - pre0) / 1000
}

if (STILL || FRAMES) {
  // QA: draw only when asked (stills: once, at ?at=; frames: window.__frame(t) from the recorder)
  void doorReady.then(() => {
    if (STILL) qaFrame(AT, STILL_IN)
    root.dataset.ready = '1'
  })
} else {
  // the first picture is drawn now, as the script first runs, not a frame later: arriving through the door, it is the
  // door's last picture (browsers that hold the last page until the next one paints show no dark page between them)
  frame(sessionTime(), entered, preTime(performance.now()))
  requestAnimationFrame(loop)
  if (AUTO) void doorReady.then(enter)
}

function qaFrame(t: number, isIn = true) {
  if (isIn && !entered) {
    entered = true
    wall = true
    for (const e of door) {
      e.style.transition = 'none'
      e.style.opacity = '0'
    }
  }
  frame(t, isIn, t)
}

if (QA) {
  const w = window as unknown as Record<string, unknown>
  w.__frame = qaFrame
  w.__room = () => ({ state: ctx?.state, t: +sessionTime().toFixed(2), wall, draws, credit: credit.textContent, songs: music?.qa() })
  w.__seek = (seconds: number) => music?.qaSeek(seconds)
  /** The session's sound between session seconds a and b, rendered offline, as a WAV (base64), for the review film. */
  w.__render = async (a: number, b: number) => {
    const sr = 48000
    const oc = new OfflineAudioContext(2, Math.ceil((b - a) * sr), sr)
    const g = graph(oc)
    const first = ROOM_MUSIC[0]
    const buf = await oc.decodeAudioData(await (await fetch(ROOT + 'audio/' + first.file)).arrayBuffer())
    const src = oc.createBufferSource()
    src.buffer = buf
    src.loop = true
    const level = oc.createGain()
    level.gain.value = first.gain
    src.connect(level).connect(g.music)
    src.start(0, a % buf.duration)
    g.air.start(0)
    const voices = await Promise.all((await voiceBytes).map((x) => (x ? oc.decodeAudioData(x.slice(0)) : null)))
    const z = -a
    scheduleOnce(g, oc, z, a)
    scheduleVoices(g, oc, z, a, voices)
    g.tone.frequency.setValueAtTime(toneAt(breathAt(a)), 0)
    scheduleBreaths(g, oc, z, a, b)
    const out = await oc.startRendering()
    const L = out.getChannelData(0)
    const R = out.getChannelData(1)
    const n = out.length
    const ab = new ArrayBuffer(44 + n * 4)
    const v = new DataView(ab)
    const put = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
    put(0, 'RIFF')
    v.setUint32(4, 36 + n * 4, true)
    put(8, 'WAVEfmt ')
    v.setUint32(16, 16, true)
    v.setUint16(20, 1, true)
    v.setUint16(22, 2, true)
    v.setUint32(24, sr, true)
    v.setUint32(28, sr * 4, true)
    v.setUint16(32, 4, true)
    v.setUint16(34, 16, true)
    put(36, 'data')
    v.setUint32(40, n * 4, true)
    for (let i = 0; i < n; i++) {
      v.setInt16(44 + i * 4, clamp(L[i], -1, 1) * 32767, true)
      v.setInt16(46 + i * 4, clamp(R[i], -1, 1) * 32767, true)
    }
    let s = ''
    const u8 = new Uint8Array(ab)
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000))
    return btoa(s)
  }
}
