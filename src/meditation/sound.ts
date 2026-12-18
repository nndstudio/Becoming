/**
 * The meditation room's sound (approved mockup, 2026-12-18): his site's music, her voice saying his words, a bowl to
 * begin and to come back, and the breath itself: the music's tone opens on the in-breath and closes on the
 * out-breath, and a soft air rises and falls with it. Levels as approved: the whole session measured −18.5 LUFS,
 * true peak −2.3 dBFS (the research notes, §5).
 */
import { ROOM_MUSIC, type RoomSong } from '../content/meditation'
import { CYCLE, FIRST, IN, OUT, RETURN, SAY, VOICE_LAG, clamp, ease, lightAt } from './session'

/** The music's level in the room: the site's own loudness-matched gain for each song (about −17 LUFS), then a little
 * lower (the mockup's 0.589 × 0.8 for Regenerative Reset). */
const ROOM_LEVEL = 0.8
const TONE = (b: number) => 3000 * Math.pow(11000 / 3000, b)
const AIR = (b: number, dim: number) => (0.0015 + 0.013 * b) * (0.55 + 0.45 * dim)
/** Seconds over which one song hands over to the next, equal power, as the site's programme. */
const XF = 7

type Ctx = BaseAudioContext

function pinkNoise(ctx: Ctx, seconds: number) {
  const n = Math.floor(ctx.sampleRate * seconds)
  const buf = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0
    let seed = 1234567 + c * 7654321
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return (seed / 4294967296) * 2 - 1
    }
    for (let i = 0; i < n; i++) {
      const w = rnd()
      b0 = 0.99886 * b0 + w * 0.0555179
      b1 = 0.99332 * b1 + w * 0.0750759
      b2 = 0.969 * b2 + w * 0.153852
      b3 = 0.8665 * b3 + w * 0.3104856
      b4 = 0.55 * b4 + w * 0.5329522
      b5 = -0.7616 * b5 - w * 0.016898
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
      b6 = w * 0.115926
    }
    // a seamless loop: the last half second fades into the first
    const f = Math.floor(ctx.sampleRate * 0.5)
    for (let i = 0; i < f; i++) {
      const u = i / f
      d[n - f + i] = d[n - f + i] * (1 - u) + d[i] * u
    }
  }
  return buf
}

/** A hall: 3.6 s of decaying stereo noise, darker as it fades. */
function hall(ctx: Ctx) {
  const n = Math.floor(ctx.sampleRate * 3.6)
  const buf = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    let seed = 99 + c * 31,
      lp = 0
    for (let i = 0; i < n; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0
      const w = (seed / 4294967296) * 2 - 1
      const tt = i / ctx.sampleRate
      const k = 0.55 - 0.4 * Math.min(1, tt / 3)
      lp += (w - lp) * k
      d[i] = tt < 0.022 ? 0 : lp * Math.exp(-tt / 0.62)
    }
  }
  return buf
}

export interface Graph {
  master: GainNode
  /** Every song comes in here: the music's fade in, then stepping back under her voice, then the breath's tone. */
  music: GainNode
  duck: GainNode
  tone: BiquadFilterNode
  voice: GainNode
  bowl: GainNode
  air: AudioBufferSourceNode
  airGain: GainNode
}

export function graph(ctx: Ctx): Graph {
  // about 1.5 LU under the music's own level, and never over −1 dB at the peaks
  const master = ctx.createGain()
  master.gain.value = 0.78
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -16
  comp.knee.value = 12
  comp.ratio.value = 2.2
  comp.attack.value = 0.03
  comp.release.value = 0.5
  const limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -2.5
  limit.knee.value = 0
  limit.ratio.value = 20
  limit.attack.value = 0.002
  limit.release.value = 0.2
  const trim = ctx.createGain()
  trim.gain.value = 0.83 // the compressors add make-up gain: this sets the room's level
  master.connect(comp).connect(limit).connect(trim).connect(ctx.destination)
  const room = ctx.createConvolver()
  room.buffer = hall(ctx)
  room.connect(master)
  const music = ctx.createGain()
  music.gain.value = 0
  const duck = ctx.createGain()
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.Q.value = 0.35
  tone.frequency.value = TONE(0)
  music.connect(duck).connect(tone).connect(master)
  const voice = ctx.createGain()
  voice.gain.value = 0.95
  const vSend = ctx.createGain()
  vSend.gain.value = 0.17
  voice.connect(master)
  voice.connect(vSend).connect(room)
  const bowl = ctx.createGain()
  bowl.gain.value = 0.5
  const bSend = ctx.createGain()
  bSend.gain.value = 0.32
  bowl.connect(master)
  bowl.connect(bSend).connect(room)
  const air = ctx.createBufferSource()
  air.buffer = pinkNoise(ctx, 7)
  air.loop = true
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 560
  band.Q.value = 0.55
  const airGain = ctx.createGain()
  airGain.gain.value = 0
  const aSend = ctx.createGain()
  aSend.gain.value = 0.25
  air.connect(band).connect(airGain).connect(master)
  airGain.connect(aSend).connect(room)
  return { master, music, duck, tone, voice, bowl, air, airGain }
}

/** One strike of a bowl tuned to A (the music's key), with the slow beating of a real bowl's paired modes. */
function strike(ctx: Ctx, out: AudioNode, at: number, level = 1) {
  const f0 = 220
  for (const [r, a, d] of [
    [1, 1, 24],
    [2.71, 0.5, 15],
    [5.12, 0.22, 8],
    [8.18, 0.1, 5],
    [11.9, 0.045, 3],
  ]) {
    for (const det of [-1, 1]) {
      const o = ctx.createOscillator()
      o.frequency.value = f0 * r + det * (0.42 + r * 0.11)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, at)
      g.gain.linearRampToValueAtTime(a * level * 0.32, at + 0.015)
      g.gain.exponentialRampToValueAtTime(0.00008, at + d)
      o.connect(g).connect(out)
      o.start(at)
      o.stop(at + d + 0.05)
    }
  }
  const n = Math.floor(ctx.sampleRate * 0.09)
  const kb = ctx.createBuffer(1, n, ctx.sampleRate)
  const kd = kb.getChannelData(0)
  let seed = 4242
  for (let i = 0; i < n; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    kd[i] = ((seed / 4294967296) * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.012))
  }
  const k = ctx.createBufferSource()
  k.buffer = kb
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 900
  const kg = ctx.createGain()
  kg.gain.value = 0.22 * level
  k.connect(lp).connect(kg).connect(out)
  k.start(at)
}

function curve(fn: (u: number) => number, n = 40) {
  const c = new Float32Array(n)
  for (let i = 0; i < n; i++) c[i] = fn(i / (n - 1))
  return c
}

/** The breath's sound between session seconds a and b (t0: the context's time at session second 0), from breath
 * `from` on. Returns the first breath not yet scheduled. */
export function scheduleBreaths(g: Graph, ctx: Ctx, t0: number, a: number, b: number, from = 0) {
  let k = Math.max(from, Math.ceil((a - FIRST) / CYCLE - 1e-6))
  for (; ; k++) {
    const s = FIRST + k * CYCLE
    if (s >= b) break
    const at = t0 + s
    if (at < ctx.currentTime + 0.05) continue
    const dim = lightAt(s + 5, true).dim
    g.tone.frequency.setValueCurveAtTime(curve((u) => TONE(ease(u))), at, IN - 0.004)
    g.tone.frequency.setValueCurveAtTime(curve((u) => TONE(1 - ease(u))), at + IN, OUT - 0.004)
    g.airGain.gain.setValueCurveAtTime(curve((u) => AIR(ease(u), dim)), at, IN - 0.004)
    g.airGain.gain.setValueCurveAtTime(curve((u) => AIR(1 - ease(u), dim)), at + IN, OUT - 0.004)
  }
  return k
}

/** Where the tone stands at session second a (for a session that starts there). */
export const toneAt = (b: number) => TONE(b)

/** Everything that happens once, from session second a: the bowls and the music's arrival. */
export function scheduleOnce(g: Graph, ctx: Ctx, t0: number, a: number) {
  const at = (s: number) => t0 + s
  if (a < 1) strike(ctx, g.bowl, at(0.05), 1)
  for (const s of [RETURN, RETURN + 4.2]) if (s >= a) strike(ctx, g.bowl, at(s), s === RETURN ? 0.9 : 0.6)
  const m = g.music.gain
  if (a < 16) {
    m.setValueAtTime(ROOM_LEVEL * clamp(a / 16) ** 2, at(a))
    m.linearRampToValueAtTime(ROOM_LEVEL, at(16))
  } else m.setValueAtTime(ROOM_LEVEL, at(a))
}

/** Her lines from session second a, and the music stepping back under each. */
export function scheduleVoices(g: Graph, ctx: Ctx, t0: number, a: number, voices: (AudioBuffer | null)[]) {
  const at = (s: number) => t0 + s
  for (const s of SAY) {
    const v = voices[s.line]
    const when = s.at + VOICE_LAG
    if (!v || when < a) continue
    const src = ctx.createBufferSource()
    src.buffer = v
    const lg = ctx.createGain()
    lg.gain.value = s.level < 0.5 ? 0.7 : 1
    src.connect(lg).connect(g.voice)
    src.start(at(when))
    g.duck.gain.setTargetAtTime(0.72, at(when - 0.3), 0.25)
    g.duck.gain.setTargetAtTime(1, at(when + v.duration + 0.2), 0.7)
  }
}

/** An equal-power fade of p from where it stands to `to` over `dur` seconds (as the site's programme). */
function powerFade(p: AudioParam, to: number, now: number, dur: number) {
  const from = p.value
  const c = curve((x) => (to > from ? from + (to - from) * Math.sin((x * Math.PI) / 2) : to + (from - to) * Math.cos((x * Math.PI) / 2)), 64)
  p.cancelScheduledValues(now)
  p.setValueAtTime(from, now)
  try {
    p.setValueCurveAtTime(c, now + 0.001, dur)
  } catch {
    p.linearRampToValueAtTime(to, now + dur)
  }
}

interface Deck {
  song: RoomSong
  el: HTMLAudioElement
  gain: GainNode
  /** The whole file, fetched once, where a server could not stream it. */
  rescued: boolean
}

/**
 * The room's music: ROOM_MUSIC in order and round again, one element per song (phones allow a song to start without
 * a tap only once its element has been started in one: all three are, at Enter, as the site's engine does). Each song
 * streams from the site; where a server cannot stream it (no range requests: a preview), the whole file is fetched
 * and played instead.
 */
export class RoomMusic {
  private decks: Deck[]
  private k = 0
  private handing = false
  private started = false
  /** Called when a song begins (the credit, the lock screen). */
  onSong: (song: RoomSong) => void = () => {}

  constructor(
    private ctx: AudioContext,
    out: AudioNode,
    private root: string,
  ) {
    this.decks = ROOM_MUSIC.map((song, i) => {
      const el = new Audio()
      el.preload = 'none'
      el.src = this.url(song)
      const gain = ctx.createGain()
      gain.gain.value = 0
      ctx.createMediaElementSource(el).connect(gain).connect(out)
      const d: Deck = { song, el, gain, rescued: false }
      el.addEventListener('timeupdate', () => {
        if (i === this.k && !this.handing && el.duration && el.currentTime > Math.min(el.duration, song.tail) - XF) this.next()
      })
      el.addEventListener('ended', () => i === this.k && !this.handing && this.next())
      el.addEventListener('error', () => void this.rescue(d))
      return d
    })
  }

  private url(song: RoomSong) {
    return this.root + 'audio/' + song.file
  }

  /** At Enter (inside the tap): the first song from `from` seconds, and the others readied for later. */
  start(from: number) {
    this.started = true
    const d = this.decks[0]
    d.el.preload = 'auto'
    d.el.currentTime = from
    d.gain.gain.value = d.song.gain
    const playing = d.el.play()
    for (const o of this.decks.slice(1)) void o.el.play().then(() => this.k !== this.decks.indexOf(o) && o.el.pause(), () => {})
    this.onSong(d.song)
    // a server that neither streams the song nor refuses it (nothing at all after 12 s): fetch the file whole. A slow
    // stream has its first data long before then, and is left to play.
    window.setTimeout(() => {
      if (this.started && this.k === 0 && d.el.readyState === HTMLMediaElement.HAVE_NOTHING && !d.rescued) void this.rescue(d)
    }, 12000)
    return playing
  }

  /** The playing song hands over to the next, both sounding through the crossfade. */
  private next() {
    const out = this.decks[this.k]
    this.handing = true
    const now = this.ctx.currentTime
    powerFade(out.gain.gain, 0, now, XF)
    window.setTimeout(() => this.k !== this.decks.indexOf(out) && out.el.pause(), XF * 1000 + 300)
    this.k = (this.k + 1) % this.decks.length
    const d = this.decks[this.k]
    d.el.preload = 'auto'
    d.el.currentTime = d.song.head
    d.gain.gain.cancelScheduledValues(now)
    d.gain.gain.setValueAtTime(0, now)
    powerFade(d.gain.gain, d.song.gain, now, XF)
    void d.el.play().catch(() => {})
    this.onSong(d.song)
    window.setTimeout(() => (this.handing = false), XF * 1000 + 500)
  }

  private async rescue(d: Deck) {
    if (d.rescued) return
    d.rescued = true
    try {
      const r = await fetch(this.url(d.song))
      if (!r.ok) return
      const at = d.el.currentTime
      d.el.src = URL.createObjectURL(await r.blob())
      d.el.currentTime = at
      if (this.decks[this.k] === d && this.started) void d.el.play().catch(() => {})
    } catch {
      /* the room goes on without this song */
    }
  }

  /** The song playing now. */
  get song() {
    return this.decks[this.k].song
  }

  /** Hold the music (the lock screen's pause), or carry on. */
  hold(paused: boolean) {
    const d = this.decks[this.k]
    if (paused) d.el.pause()
    else void d.el.play().catch(() => {})
  }

  /** QA: each song's state, and a jump within the song playing (to hear a handover). */
  qa() {
    return this.decks.map((d, i) => ({ song: d.song.title, playing: !d.el.paused, at: +d.el.currentTime.toFixed(2), gain: +d.gain.gain.value.toFixed(3), now: i === this.k, rescued: d.rescued }))
  }
  qaSeek(seconds: number) {
    this.decks[this.k].el.currentTime = seconds
  }

  /** After an interruption (a call, the phone locked), the song carries on if the system stopped it. */
  resume() {
    const d = this.decks[this.k]
    if (this.started && d.el.paused && !d.el.ended) void d.el.play().catch(() => {})
  }
}
