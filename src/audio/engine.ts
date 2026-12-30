/**
 * The audiovisual engine.
 *
 *   soundtrack <audio> ─┐
 *   local recording ────┼─▶ bus ─▶ analyser ─▶ destination
 *   string synthesis ───┘                │
 *                                         └─▶ levels (read every frame by scenes)
 *
 * Sources:
 * - The programme (the artist, 2026-12-10: "the music consistent across all
 *   scenes and never stop"): the artist's tracks (manifest TRACKS) play one
 *   after another, each handing over to the next in a long crossfade, and
 *   round again. Moving between scenes never changes or restarts the music;
 *   the scene a visitor arrives in only chooses the song it starts with.
 *   Pause holds it; the DJ player takes over from it and gives it back.
 * - SOUNDTRACK (content/story.ts): an original or licensed track served from
 *   this origin, with per-chapter cue points the director follows.
 * - A recording the artist chooses on their own machine (?audio=local), for
 *   rehearsing sync before a track is cleared. It never leaves the browser.
 * - The plucked string in "I listen": synthesised here (Karplus–Strong), so it
 *   is original sound, not a sample.
 * - Environmental sound (audio/ambience.ts): each world's air, synthesised —
 *   desert wind, a church, birds at a window, surf, a crowd, crickets — routed
 *   straight to the output, past the analyser.
 *
 * Nothing makes a sound until the visitor turns Sound on (a user gesture, as
 * browsers require). The Spotify embed is separate and is never analysed.
 */
import { ART_BASE, CHAPTERS, SOUNDTRACK, type ChapterId } from '../content/story'
import { CHAPTER_II_STEPS, ENVIRONMENTS, sceneMusic, TRACKS, type MusicSlot } from '../content/manifest'
import { Ambience, type AmbienceKind } from './ambience'
import MUSIC_MAP from '../content/music-map.json'
import { phrase } from './phrase'
import { DUET, NAV_VOICE, VOICE, keyName, type DuetKind } from '../content/recordings'
import { narrationOf } from '../content/narration'
import { director } from '../director/director'

const BASE = ART_BASE.replace(/artwork\/$/, '')
/** Standard tuning, low E to high E (Hz): the strings with no song under them. */
const STANDARD = [82.41, 110.0, 146.83, 196.0, 246.94, 329.63]
/** How much of the narrator's voice goes to the room (0.07 read as dry to the artist). */
const NARR_ROOM = 0.22
/** s: between two lines of a page read aloud (its title and its heading): the same breath as in the editorial edition. */
const LINE_GAP = 0.45
/** A line to be read aloud, and what the page answers at which second of it. */
export interface Telling {
  src: string
  marks?: [number, object][]
}
interface Page {
  key: string
  lines: readonly Telling[]
  /** The first line's and the second's earliest moment (performance.now()). */
  first: number
  second: number
  mark?: (m: object) => void
}
/** The music's volume until the visitor moves the slider (the artist, 2026-12-10: "maybe 40%"). */
const DEFAULT_VOLUME = 0.4
const FADE = 1.4 // seconds: stepping aside for the DJ, or for silence
/** Seconds over which one song hands over to the next. */
const XF = 7
/**
 * How songs blend (the artist, 2026-12-11: "make sure all of the songs blend
 * together across the entire site"), as a DJ mixes: an equal-power
 * crossfade (no dip in loudness halfway), and a bass swap, so two kick drums
 * and two basslines never sound together: the incoming song enters with its
 * low end cut, and halfway through the low end passes from the outgoing song
 * to the incoming one. Each song starts where its sound begins and hands over
 * before its own fade into silence (`head`, `tail` in music-map.json).
 */
const OPEN = 12 // Hz: a song's high-pass at rest (inaudible)
const CUT = 320 // Hz: the low end held back through the swap
type Edges = { head?: number; tail?: number }
const edgesOf = (m: MusicSlot): Edges => (MUSIC_MAP as Record<string, Edges>)[m.src?.split('/').pop() ?? ''] ?? {}
/** An equal-power fade of `p` from its value now to `to` over `dur` seconds. */
function powerFade(p: AudioParam, to: number, now: number, dur: number) {
  const from = p.value
  const n = 64
  const curve = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1)
    // Rising: sin; falling: cos (both of the quarter turn), between the two levels.
    curve[i] = to > from ? from + (to - from) * Math.sin((x * Math.PI) / 2) : to + (from - to) * Math.cos((x * Math.PI) / 2)
  }
  p.cancelScheduledValues(now)
  p.setValueAtTime(from, now)
  try {
    p.setValueCurveAtTime(curve, now + 0.001, dur)
  } catch {
    p.linearRampToValueAtTime(to, now + dur)
  }
}

export interface Levels {
  /** Overall loudness, 0..1 (smoothed RMS). */
  rms: number
  low: number
  mid: number
  high: number
  /** Spectral flux spike, 0..1, decays quickly: a note or hit just began. */
  onset: number
}

type Listener = () => void

class AudioEngine {
  ctx: AudioContext | null = null
  private bus: GainNode | null = null
  private analyser: AnalyserNode | null = null
  private freq = new Uint8Array(0)
  private wave = new Float32Array(0)
  private prevSpectrum = new Float32Array(0)
  private track: HTMLAudioElement | null = null
  private trackUrl: string | null = null
  private cues: Partial<Record<ChapterId, number>> = {}
  private listeners = new Set<Listener>()
  /** Scene music: one element per track, each with its own fader. */
  private scenes = new Map<string, { el: HTMLAudioElement; gain: GainNode; low: BiquadFilterNode; music: MusicSlot }>()
  private sceneSrc: string | null = null
  private sceneIndex = -1
  /** Which of TRACKS is playing in the programme. */
  private prog = -1
  private handing = false
  private held = false
  /** The DJ (audio/dj.ts) has the floor: scene music steps aside. */
  private djOn = false
  private amb: Ambience | null = null
  private ambOut: GainNode | null = null
  /** The room the strings and chimes sound in (a generated impulse response). */
  private room: ConvolverNode | null = null
  /** All music (the programme, the DJ's decks) passes through `music`, at `volume`. */
  private music: GainNode | null = null
  /** Feeds the analyser the music the volume took away, so the visuals answer the song alike at any volume. */
  private meter: GainNode | null = null

  /**
   * The music's volume, 0..1 (the artist, 2026-12-10: the tracks "a bit
   * loud … maybe 40%"). The strings, chimes and air keep their own level.
   * Remembered in the browser.
   */
  volume = (() => {
    try {
      const v = Number(localStorage.getItem('becoming.volume'))
      return localStorage.getItem('becoming.volume') !== null && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : DEFAULT_VOLUME
    } catch {
      return DEFAULT_VOLUME
    }
  })()

  /** The artist's recordings (content/recordings.ts), decoded once. */
  private buffers = new Map<string, Promise<AudioBuffer | null>>()
  private answerTimer = 0
  private answers = 0
  private lastAnswer = ''
  /** The artist's voice now speaking, and the beat it was started for. */
  private voiceEl: HTMLAudioElement | null = null
  private voiceBeat = ''
  /** Under his voice the music steps back. */
  private dip = 1
  /** A chapter's own music level, relative to the visitor's volume (setPlace). */
  private lift = 1
  /** Chapter V's shading of the music (1 elsewhere): it steps back, and falls almost silent before the light. */
  private shade = 1
  /** A chapter's own programme (Chapter V: the mellow songs), or null for all of TRACKS. */
  private within: number[] | null = null
  /** Song elements a tap has started once, so phones let them play later. */
  private unlocked = new WeakSet<HTMLAudioElement>()
  /** The song the current section asks for (its src), to notice arriving in a new one. */
  private wanted: string | undefined = undefined

  /** The artist's voice reads its lines (only once he has recorded them). Remembered. */
  voiceOn = (() => {
    try {
      return localStorage.getItem('becoming.voice') !== '0'
    } catch {
      return true
    }
  })()

  /** The narrator (content/narration.ts) reads the stories. On by default (the artist, 2026-12-12); a visitor's choice is remembered. */
  narratorOn = (() => {
    try {
      return localStorage.getItem('becoming.narrator') !== '0'
    } catch {
      return true
    }
  })()
  /** The narrator's own volume (0..1), separate from the music's; 0.85 leaves headroom for its room. Remembered. */
  narratorVolume = (() => {
    try {
      const v = parseFloat(localStorage.getItem('becoming.narratorVolume') ?? '')
      return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.85
    } catch {
      return 0.85
    }
  })()
  /** The narrator's fader: every line passes through it, and so does its touch of the room. */
  private narrOut: GainNode | null = null
  /** The page being read aloud (tell): its lines, the one it is at, the sound of it, and until when it is waited for. */
  private page: Page | null = null
  private pageAt = 0
  private narrRun = 0
  private narrSrc: AudioBufferSourceNode | null = null
  private narrTimer = 0
  private narrMarks: number[] = []
  private narrUntil = 0
  /** The next page's first line, fetched ahead. */
  private narrAhead = ''

  /**
   * The guide's voice at the navigation (content/guide-voice.ts; the artist, 2026-12-17): the line she is saying (its
   * key, its sound, its own fade, when it starts on the context's clock) and what waits for its end. Her own
   * analyser feeds the waveform beside GUIDE. A few of her lines are kept decoded (phones hold little).
   */
  private sayKey = ''
  private sayN = 0
  private saySrc: AudioBufferSourceNode | null = null
  private sayGain: GainNode | null = null
  private sayAt = -1
  private sayFrom = 0
  private sayDone: ((said: boolean) => void) | null = null
  private sayMeter: AnalyserNode | null = null
  private sayBins = new Uint8Array(0)
  private sayKept: string[] = []

  /** The work's melody now sounding (faded when another begins). */
  private line: GainNode | null = null

  /**
   * Headphone mode: the strings and the works' melodies are placed around the
   * listener (HRTF) in a room; off, a gentle stereo spread. Remembered.
   */
  headphones = (() => {
    try {
      return localStorage.getItem('becoming.headphones') === '1'
    } catch {
      return false
    }
  })()

  enabled = false
  /** Name of what is playing, for the UI. */
  source: string | null = null
  levels: Levels = { rms: 0, low: 0, mid: 0, high: 0, onset: 0 }

  subscribe = (fn: Listener) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  private notify() {
    this.listeners.forEach((fn) => fn())
  }

  /** The visitor turned sound off themselves: never start it again unasked. */
  declined = false
  /** A browser refused to start playback outside a gesture; the next tap retries. */
  blocked = false

  /**
   * Must be called from a user gesture. Everything that needs the gesture
   * (resuming the context, starting every element) happens synchronously,
   * before the first await: iOS and some Android browsers refuse play()
   * once the gesture's turn has passed.
   */
  enable(): Promise<void> {
    this.declined = false
    if (!this.ctx) {
      const ctx = new AudioContext({ latencyHint: 'interactive' })
      const bus = ctx.createGain()
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      analyser.smoothingTimeConstant = 0.6
      // The bus goes to the speakers; the analyser listens beside it (pulled by a silent output).
      bus.connect(ctx.destination)
      bus.connect(analyser)
      const pull = ctx.createGain()
      pull.gain.value = 0
      analyser.connect(pull).connect(ctx.destination)
      this.music = ctx.createGain()
      this.music.gain.value = this.musicLevel()
      this.music.connect(bus)
      this.meter = ctx.createGain()
      this.meter.gain.value = meterGain(this.volume)
      this.music.connect(this.meter)
      this.meter.connect(analyser)
      this.ctx = ctx
      this.bus = bus
      // A call, Siri or the lock screen may stop the sound under the page (iPhone): it goes on when the page is back.
      ctx.addEventListener('statechange', () => this.notify())
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && this.enabled && !this.declined && ctx.state !== 'running') void ctx.resume().catch(() => undefined)
      })
      this.analyser = analyser
      this.freq = new Uint8Array(analyser.frequencyBinCount)
      this.wave = new Float32Array(analyser.fftSize)
      this.prevSpectrum = new Float32Array(analyser.frequencyBinCount)
      this.ambOut = ctx.createGain()
      this.ambOut.connect(ctx.destination)
      this.amb = new Ambience(ctx, this.ambOut)
      this.room = ctx.createConvolver()
      this.room.buffer = roomImpulse(ctx)
      this.room.connect(bus)
      if (SOUNDTRACK.src) this.setTrack(SOUNDTRACK.src, SOUNDTRACK.title || 'Soundtrack', SOUNDTRACK.cues)
    }
    // iOS: let the music play through the ring/silent switch, like a video would.
    try {
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
      if (session) session.type = 'playback'
    } catch {
      /* not supported */
    }
    const resumed = this.ctx.resume()
    this.blocked = false
    this.bus!.gain.setTargetAtTime(1, this.ctx.currentTime, 0.1)
    this.ambOut?.gain.setTargetAtTime(1, this.ctx.currentTime, 0.3)
    this.enabled = true
    this.voiceBeat = ''
    this.followAmbience()
    if (this.track) void this.track.play().catch(() => {})
    this.sceneSrc = null
    this.followScene(director.to)
    this.unlock()
    this.tellOn()
    this.notify()
    return resumed.catch(() => {})
  }

  /** A tap after a refused start: start what should be sounding. */
  retry() {
    if (!this.enabled || !this.ctx) return
    void this.ctx.resume()
    this.unlock()
    const s = this.sceneSrc ? this.scenes.get(this.sceneSrc) : null
    if (s && !director.paused && !this.djOn) this.start(s.el)
  }

  /**
   * Phones (iOS above all) let an audio element start only from a tap, or
   * once a tap has started it. Every song changes later without one (a new
   * section, a song's end), so within the tap that turns sound on, every
   * song's element is started once, on a tenth of a second of silence made
   * here, and held; play() gives it its song. Never on the song itself: the
   * nineteen files opened together brought some 70 MB through in the first
   * seconds of the way in, and his iPhone froze after it (2026-12-22). An
   * element a tap has started may start again without one, whatever it then
   * plays (WebKit: the element's own session, its gesture restrictions
   * lifted for good).
   */
  private unlock() {
    if (!this.ctx) return
    for (const m of TRACKS) {
      const s = this.slot(m)
      if (!s || this.unlocked.has(s.el) || this.sceneSrc === BASE + m.src) continue
      const el = s.el
      if (el.getAttribute('src') && (!el.paused || el.currentTime > 0)) continue // it has sounded already
      this.unlocked.add(el)
      el.src = silence()
      const quiet = el.src
      void el.play().then(
        () => {
          if (el.src !== quiet) return // its song has been called for meanwhile
          el.pause()
          el.removeAttribute('src')
          el.load()
        },
        () => el.src === quiet && this.unlocked.delete(el),
      )
    }
  }

  private start(el: HTMLAudioElement) {
    void el.play().then(
      () => {
        if (this.blocked) {
          this.blocked = false
          this.notify()
        }
      },
      (e: unknown) => {
        if ((e as Error)?.name === 'NotAllowedError' && !this.blocked) {
          this.blocked = true
          this.notify()
        }
      },
    )
  }

  disable() {
    this.declined = true
    if (!this.ctx || !this.bus) return
    this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08)
    this.ambOut?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08)
    this.track?.pause()
    this.scenes.forEach((s) => s.el.pause())
    this.hush()
    this.silence()
    this.unsay()
    this.sceneSrc = null
    this.enabled = false
    this.notify()
  }

  /**
   * The programme, called on every director change; idempotent. The music
   * never stops, but every section has its own song (the artist,
   * 2026-12-10: "when you go to that section it's not playing the music i
   * selected"): arriving in a chapter, or a Chapter II world with its own
   * track, the playing song hands over to that one in the crossfade; within
   * the section the programme carries on from it. A held or refused start
   * is retried.
   */
  followScene(index: number) {
    this.sceneIndex = index
    if (this.djOn || !this.ctx || !this.bus || !this.enabled) return
    const want = this.entrance?.music ?? sceneMusic(index, director.beat)
    const k = want ? TRACKS.findIndex((t) => t.src === want.src) : -1
    const arrived = (want?.src ?? undefined) !== this.wanted
    this.wanted = want?.src ?? undefined
    const cur = this.sceneSrc ? this.scenes.get(this.sceneSrc) : null
    if (cur) {
      if (arrived && k >= 0 && cur.music.src !== want!.src) return this.handTo(k)
      if (cur.el.paused && !director.paused) this.start(cur.el)
      return
    }
    if (this.prog >= 0 && (!arrived || k < 0)) this.play(this.prog, 'resume')
    else this.play(Math.max(0, k), 'start')
  }

  /** The song the House of Light opens on (house/House.tsx) and the second it starts from, until the wheel takes over. */
  private entrance: { music: MusicSlot; at: number } | null = null
  /** Its element made ahead of the first tap, so it is already loading and answers the touch. */
  private early: { src: string; el: HTMLAudioElement } | null = null

  /** The doors stand: the next sound to start is `music`, from second `at`. */
  enterOn(music: MusicSlot, at: number) {
    this.entrance = { music, at }
    const src = BASE + music.src
    if (this.ctx || this.early || this.declined) return
    const el = new Audio()
    el.preload = 'auto'
    el.src = src
    this.early = { src, el }
  }

  /** The light is touched (a gesture): the entrance's song starts, whatever else was playing. */
  enter() {
    const e = this.entrance
    if (!e || this.declined) return
    if (!this.enabled) void this.enable()
    if (this.djOn || !this.ctx) return
    const cur = this.sceneSrc ? this.scenes.get(this.sceneSrc) : null
    if (cur?.music.src === e.music.src) {
      if (Math.abs(cur.el.currentTime - e.at) > 1.5) {
        cur.el.currentTime = e.at
        cur.gain.gain.cancelScheduledValues(this.ctx.currentTime)
        cur.gain.gain.setValueAtTime(0, this.ctx.currentTime)
        powerFade(cur.gain.gain, cur.music.gain, this.ctx.currentTime, 0.3)
      }
      if (cur.el.paused) this.start(cur.el)
      return
    }
    if (cur) {
      powerFade(cur.gain.gain, 0, this.ctx.currentTime, 0.8)
      window.setTimeout(() => this.scenes.get(this.sceneSrc ?? '') !== cur && cur.el.pause(), 1000)
    }
    this.play(Math.max(0, TRACKS.findIndex((t) => t.src === e.music.src)), 'start', 0.3)
  }

  /** The entrance's song as it is heard now, in its own seconds; null while it does not sound. */
  enterTime(): number | null {
    const s = this.entrance && this.enabled && !this.djOn ? this.scenes.get(BASE + this.entrance.music.src) : null
    if (!s || !this.ctx || this.sceneSrc !== BASE + s.music.src || s.el.paused || s.el.seeking || s.el.readyState < 3 || this.ctx.state !== 'running') return null
    const lag = this.ctx.outputLatency || this.ctx.baseLatency || 0
    return s.el.currentTime - Math.min(0.3, lag)
  }

  /** The picture went on without the song: the song joins it. */
  enterSeek(t: number) {
    const s = this.entrance ? this.scenes.get(BASE + this.entrance.music.src) : null
    if (s) s.el.currentTime = t
  }

  /**
   * The wheel has the page: the entrance's song plays on until the visitor goes somewhere with its own (followScene),
   * or until `hand`, when the song of where they are takes over.
   */
  entered(hand: boolean) {
    this.entrance = null
    this.wanted = hand ? undefined : sceneMusic(director.to, director.beat)?.src ?? undefined
    if (hand) this.followScene(director.to)
  }

  /**
   * The navigator (Navigator.tsx): the programme hands over to `music` now,
   * unless it is the song playing. The chapter chosen there hands over to
   * its own song as usual (followScene).
   */
  playSong(music: MusicSlot) {
    const k = TRACKS.findIndex((t) => t.src === music.src)
    if (k < 0 || this.djOn || !this.ctx || !this.bus || !this.enabled) return
    const cur = this.sceneSrc ? this.scenes.get(this.sceneSrc) : null
    if (cur?.music.src === music.src) {
      if (cur.el.paused && !director.paused) this.start(cur.el)
      return
    }
    if (cur) this.handTo(k)
    else this.play(k, 'start')
  }

  /**
   * A chapter's note in the navigator (the artist, 2026-12-11: "as user hover
   * over each section, have a note play"): chapter k's degree of the playing
   * song's pentatonic scale, rising round the ring from its root, as a chime
   * placed on the next sixteenth when that is a breath away. With no song, D minor.
   */
  navNote(k: number, velocity = 0.5) {
    const ctx = this.ctx
    if (!ctx || !this.enabled) return
    const song = this.songNow()
    const root = song ? song.root : 2
    const scale = !song || song.mode === 'minor' ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]
    const degree = scale[k % 5] + 12 * Math.floor(k / 5)
    // The root between D4 and C#5.
    const f = 293.66 * Math.pow(2, ((root - 2 + 12) % 12) / 12) * Math.pow(2, degree / 12)
    let wait = 0
    if (song && song.beatStrength >= 0.3) {
      const grid = 60 / song.bpm / 4
      const into = (song.t - song.offset) / grid
      const next = (Math.ceil(into) - into) * grid
      if (next < 0.07) wait = next
    }
    this.chime(f, velocity, ctx.currentTime + wait)
  }

  /** The playing song's place on its beat grid, in beats (for the navigation's breath), or null with no song or no pulse. */
  beats(): number | null {
    const s = this.songNow()
    if (!s || s.beatStrength < 0.2) return null
    return ((s.t - s.offset) * s.bpm) / 60
  }

  /**
   * The playing song's beat, for the chapter cards (ChapterCard.tsx):
   * seconds per beat and seconds until the next one, or null with no song
   * or no clear pulse.
   */
  pulse(): { beat: number; next: number } | null {
    const s = this.songNow()
    if (!s || s.beatStrength < 0.3) return null
    const b = 60 / s.bpm
    const into = (s.t - s.offset) / b
    return { beat: b, next: (Math.ceil(into) - into) * b }
  }

  /** The song playing fades out while song k fades in from its start point, both sounding through the crossfade. */
  private handTo(k: number) {
    if (!this.ctx) return
    const out = this.sceneSrc ? this.scenes.get(this.sceneSrc) : null
    this.handing = true
    if (out) {
      const now = this.ctx.currentTime
      powerFade(out.gain.gain, 0, now, XF)
      // The outgoing song gives up its low end halfway through.
      const f = out.low.frequency
      f.cancelScheduledValues(now)
      f.setValueAtTime(f.value, now)
      f.setValueAtTime(f.value, now + XF * 0.4)
      f.exponentialRampToValueAtTime(CUT, now + XF * 0.55)
      const el = out.el
      window.setTimeout(() => this.scenes.get(this.sceneSrc ?? '') !== out && el.pause(), XF * 1000 + 300)
    }
    this.play(k, 'start', XF)
    window.setTimeout(() => (this.handing = false), XF * 1000 + 500)
  }

  /** One element and fader per track, made once. */
  private slot(music: MusicSlot) {
    const src = BASE + music.src
    let s = this.scenes.get(src)
    if (!s && this.ctx && this.bus) {
      const early = this.early?.src === src ? this.early.el : null
      const el = early ?? new Audio()
      // only the song playing loads (phones): play() gives an element its file
      if (!early) el.preload = 'none'
      el.loop = false
      const gain = this.ctx.createGain()
      gain.gain.value = 0
      const low = this.ctx.createBiquadFilter()
      low.type = 'highpass'
      low.frequency.value = OPEN
      low.Q.value = 0.7
      this.ctx.createMediaElementSource(el).connect(low)
      low.connect(gain)
      gain.connect(this.music ?? this.bus)
      s = { el, gain, low, music }
      this.scenes.set(src, s)
      // Before its own fade into silence a song hands over to the next; 'ended' is the safety net.
      const end = edgesOf(music).tail
      el.addEventListener('timeupdate', () => {
        if (this.sceneSrc === src && !this.handing && el.duration && el.currentTime > Math.min(el.duration, end ?? Infinity) - XF) this.next()
      })
      el.addEventListener('ended', () => this.sceneSrc === src && this.next())
    }
    return s
  }

  /** Start (or resume) song k of the programme, fading in over `fade` seconds. */
  private play(k: number, how: 'start' | 'resume' | 'next', fade = FADE) {
    if (!this.ctx || !TRACKS.length) return
    const music = TRACKS[k % TRACKS.length]
    const s = this.slot(music)
    if (!s) return
    this.prog = k % TRACKS.length
    this.sceneSrc = BASE + music.src
    const now = this.ctx.currentTime
    // its file: until now the element had none, or the silence that unlocked it (unlock)
    if (s.el.getAttribute('src') !== this.sceneSrc) s.el.src = this.sceneSrc
    s.el.preload = 'auto'
    const head = edgesOf(music).head ?? 0
    if (how === 'next') s.el.currentTime = head
    else if (how === 'start' && this.entrance?.music.src === music.src) s.el.currentTime = this.entrance.at
    else if (how === 'start') s.el.currentTime = CHAPTERS[this.sceneIndex]?.id === 'film' ? 0 : Math.max(music.from, head)
    powerFade(s.gain.gain, music.gain, now, fade)
    // Handed over to, a song enters with its low end held back and takes it
    // up halfway (the bass swap); otherwise it sounds whole at once.
    const f = s.low.frequency
    f.cancelScheduledValues(now)
    if (fade >= XF) {
      f.setValueAtTime(CUT, now)
      f.setValueAtTime(CUT, now + fade * 0.45)
      f.exponentialRampToValueAtTime(OPEN, now + fade * 0.6)
    } else f.setValueAtTime(OPEN, now)
    if (!director.paused) this.start(s.el)
    this.source = `${music.artist} — ${music.title}`
    this.notify()
  }

  /** The song playing hands over to the next, both sounding through the crossfade. */
  private next() {
    if (!this.ctx || this.djOn) return
    const out = this.sceneSrc ? this.scenes.get(this.sceneSrc) : null
    this.handing = true
    if (out) {
      const now = this.ctx.currentTime
      powerFade(out.gain.gain, 0, now, XF)
      // The outgoing song gives up its low end halfway through.
      const f = out.low.frequency
      f.cancelScheduledValues(now)
      f.setValueAtTime(f.value, now)
      f.setValueAtTime(f.value, now + XF * 0.4)
      f.exponentialRampToValueAtTime(CUT, now + XF * 0.55)
      const el = out.el
      window.setTimeout(() => this.scenes.get(this.sceneSrc ?? '') !== out && el.pause(), XF * 1000 + 300)
    }
    this.play(this.following(), 'next', XF)
    window.setTimeout(() => (this.handing = false), XF * 1000 + 500)
  }

  /** The song after the one playing: within a chapter's own programme if it has one. */
  private following() {
    const w = this.within
    if (!w?.length) return this.prog + 1
    const at = w.indexOf(this.prog)
    return w[(at + 1) % w.length]
  }

  /**
   * Chapter V (the artist, 2026-12-10: "use kazukii mellow tracks"): while
   * there, the programme keeps to `songs`; if another song is playing it
   * hands over now. Null returns to the whole programme, which carries on
   * from the song playing.
   */
  keepTo(songs: MusicSlot[] | null) {
    const w = songs ? songs.map((m) => TRACKS.findIndex((t) => t.src === m.src)).filter((k) => k >= 0) : null
    this.within = w?.length ? w : null
    if (!this.within || this.djOn || !this.ctx || this.prog < 0 || this.within.includes(this.prog) || this.handing) return
    this.handTo(this.within[0])
  }

  /** Shade the music (Chapter V): 1 is its full level; `seconds` is how slowly it moves. */
  setShade(s: number, seconds = 2) {
    this.shade = s
    if (this.ctx && this.music) this.music.gain.setTargetAtTime(this.musicLevel(), this.ctx.currentTime, seconds / 3)
  }

  /** Where Chapter V's sound design plays (audio/breaking.ts): the bus, after enable(). */
  fx(): { ctx: AudioContext; out: AudioNode; room: AudioNode | null } | null {
    return this.ctx && this.bus && this.enabled ? { ctx: this.ctx, out: this.bus, room: this.room } : null
  }

  /** The playback control: hold or resume the scene's music with the picture. */
  hold(paused: boolean) {
    if (paused === this.held) return
    this.held = paused
    if (paused) this.silence()
    else this.tellOn()
    if (this.djOn) return
    const s = this.sceneSrc ? this.scenes.get(this.sceneSrc) : null
    if (!s || !this.enabled) return
    if (paused) s.el.pause()
    else this.start(s.el)
  }

  /** The bus the DJ's decks play into (after enable()). */
  mixer(): { ctx: AudioContext; bus: GainNode } | null {
    return this.ctx && this.music ? { ctx: this.ctx, bus: this.music } : null
  }

  /** The music's gain: the visitor's volume, lifted where a chapter asks (never past full), the voice's dip and the chapter's shade. */
  private musicLevel() {
    return Math.min(1, this.volume * this.lift) * this.dip * this.shade
  }

  /**
   * A chapter's music level (the artist, 2026-12-12: "the background music of I believe and the
   * breaking … at 50% … that sacred but intense feeling"): `level` is where the music stands at
   * the visitor's default volume (0.4), so 0.5 lifts it by a quarter and a visitor's own slider
   * still moves it; null returns to the volume as set. Moves over two seconds, with the crossfade.
   */
  setPlace(level: number | null) {
    this.lift = level === null ? 1 : level / DEFAULT_VOLUME
    if (this.ctx && this.music) this.music.gain.setTargetAtTime(this.musicLevel(), this.ctx.currentTime, 0.7)
  }

  /** Set the music's volume (0..1): the visitor's slider. */
  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v))
    try {
      localStorage.setItem('becoming.volume', String(this.volume))
    } catch {
      /* private mode */
    }
    if (this.ctx && this.music && this.meter) {
      this.music.gain.setTargetAtTime(this.musicLevel(), this.ctx.currentTime, 0.05)
      this.meter.gain.setTargetAtTime(meterGain(this.volume), this.ctx.currentTime, 0.05)
    }
    this.notify()
  }

  /**
   * The door to the meditation room (the approved door, 2026-12-19): everything the site is playing fades out as the
   * visitor goes in, over the way in, and nothing more is said.
   */
  leave(seconds: number) {
    this.silence()
    this.unsay()
    if (!this.ctx) return
    const now = this.ctx.currentTime
    for (const g of [this.bus?.gain, this.ambOut?.gain]) {
      if (!g) continue
      g.cancelScheduledValues(now)
      g.setValueAtTime(g.value, now)
      g.setTargetAtTime(0, now, seconds / 4)
    }
  }

  /** Back from the room (the page brought back from the browser's memory): the sound comes back where it was. */
  back() {
    if (!this.ctx || !this.enabled) return
    void this.ctx.resume().catch(() => {})
    const now = this.ctx.currentTime
    this.bus?.gain.cancelScheduledValues(now)
    this.bus?.gain.setTargetAtTime(1, now, 0.5)
    this.ambOut?.gain.cancelScheduledValues(now)
    this.ambOut?.gain.setTargetAtTime(1, now, 0.8)
    // the browser paused the song as it set the page aside: it plays on from where it was (unless the story was paused)
    const s = this.sceneSrc ? this.scenes.get(this.sceneSrc) : null
    if (s && s.el.paused && !director.paused && !this.djOn) this.start(s.el)
  }

  /** The DJ takes the floor (scene music fades out) or gives it back. */
  duck(on: boolean) {
    if (on === this.djOn) return
    this.djOn = on
    if (on) {
      this.silence()
      this.unsay()
    } else this.tellOn()
    if (on && this.ctx) {
      const now = this.ctx.currentTime
      for (const s of this.scenes.values()) {
        s.gain.gain.cancelScheduledValues(now)
        s.gain.gain.setTargetAtTime(0, now, FADE / 4)
        window.setTimeout(() => this.djOn && s.el.pause(), FADE * 1000 + 200)
      }
      this.sceneSrc = null
      this.source = 'NN DJ player'
      this.notify()
    } else {
      this.sceneSrc = null
      this.followScene(director.to)
    }
  }

  /** The analyser's spectrum now (0..255 per bin), for the DJ's display. */
  spectrum(): Uint8Array {
    if (this.analyser && this.enabled) this.analyser.getByteFrequencyData(this.freq)
    return this.freq ?? EMPTY
  }

  /** The opening restarted: the music does not (it never stops between scenes). */
  restartScene() {}

  /** Attach a track (same-origin URL or object URL). Cues map chapters to seconds. */
  setTrack(url: string, name: string, cues: Partial<Record<ChapterId, number>> = {}) {
    if (!this.ctx || !this.bus) return
    if (this.track) {
      this.track.pause()
      if (this.trackUrl?.startsWith('blob:')) URL.revokeObjectURL(this.trackUrl)
    }
    const el = new Audio()
    el.src = url
    el.loop = true
    el.preload = 'auto'
    this.ctx.createMediaElementSource(el).connect(this.music ?? this.bus)
    this.track = el
    this.trackUrl = url
    this.cues = cues
    this.source = name
    if (this.enabled) void el.play().catch(() => {})
    this.notify()
  }

  /** A recording chosen by the artist on this machine. */
  loadLocalFile(file: File) {
    this.setTrack(URL.createObjectURL(file), file.name)
  }

  /** Director hook: move the soundtrack to the chapter's cue, if it has one. */
  followChapter(index: number) {
    const id = CHAPTERS[index]?.id
    const cue = id ? this.cues[id] : undefined
    if (!this.track || cue === undefined || !this.ctx || !this.bus) return
    const bus = this.bus
    const now = this.ctx.currentTime
    bus.gain.setTargetAtTime(0, now, 0.12)
    window.setTimeout(() => {
      if (!this.track) return
      this.track.currentTime = cue
      bus.gain.setTargetAtTime(this.enabled ? 1 : 0, this.ctx!.currentTime, 0.25)
    }, 450)
  }

  /**
   * The opening's sound design, synthesised here (no samples): a sub-bass
   * impact for each word that lands, a short tick for each cut, a riser into
   * the snap. Routed through the bus, so the works answer it too.
   */
  impact(strength = 1) {
    const ctx = this.ctx
    if (!ctx || !this.bus || !this.enabled) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(130, t)
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.55)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.9 * strength, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1)
    osc.connect(g).connect(this.bus)
    osc.start(t)
    osc.stop(t + 1.2)
    // The transient: a burst of noise, low-passed.
    const n = Math.floor(ctx.sampleRate * 0.12)
    const buf = ctx.createBuffer(1, n, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3)
    const src = ctx.createBufferSource()
    src.buffer = buf
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 1800
    const ng = ctx.createGain()
    ng.gain.value = 0.35 * strength
    src.connect(lp).connect(ng).connect(this.bus)
    src.start(t)
  }
  tick(strength = 0.5) {
    const ctx = this.ctx
    if (!ctx || !this.bus || !this.enabled) return
    const t = ctx.currentTime
    const n = Math.floor(ctx.sampleRate * 0.04)
    const buf = ctx.createBuffer(1, n, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4)
    const src = ctx.createBufferSource()
    src.buffer = buf
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 3200
    const g = ctx.createGain()
    g.gain.value = 0.22 * strength
    src.connect(hp).connect(g).connect(this.bus)
    src.start(t)
  }
  riser(seconds = 2) {
    const ctx = this.ctx
    if (!ctx || !this.bus || !this.enabled) return
    const t = ctx.currentTime
    const n = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(1, n, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    src.buffer = buf
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 6
    bp.frequency.setValueAtTime(300, t)
    bp.frequency.exponentialRampToValueAtTime(6000, t + seconds)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.28, t + seconds * 0.95)
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
    src.connect(bp).connect(g).connect(this.bus)
    src.start(t)
  }

  /**
   * A plucked string (Karplus–Strong). `position` 0..1 along the string shapes
   * the tone (near the bridge is brighter), `velocity` 0..1 the strength.
   */
  /**
   * The music under the strings: the playing song's key and beat grid, from
   * the offline analysis (docs/qa/music-map.py, content/music-map.json).
   */
  private songNow(): { root: number; mode: string; bpm: number; offset: number; beatStrength: number; t: number } | null {
    if (!this.enabled || this.djOn) return null
    const s = this.sceneSrc ? this.scenes.get(this.sceneSrc) : null
    if (!s || s.el.paused) return null
    const file = s.music.src?.split('/').pop() ?? ''
    const m = (MUSIC_MAP as Record<string, { root: number; mode: string; bpm: number; offset: number; beatStrength: number }>)[file]
    return m ? { ...m, t: s.el.currentTime } : null
  }

  /**
   * String i (0 = lowest) of the visitor's six, tuned to the playing song: an
   * open chord in its key (root, fifth, octave, third, fifth, octave), so
   * whatever is played belongs to the music. With no song, standard tuning.
   */
  stringNote(i: number): number {
    const song = this.songNow()
    if (!song) return STANDARD[i] ?? STANDARD[0]
    // The root low on the guitar: between D2 (73.4 Hz) and C#3.
    const root = 73.42 * Math.pow(2, ((song.root - 2 + 12) % 12) / 12)
    const steps = song.mode === 'minor' ? [0, 7, 12, 15, 19, 24] : [0, 7, 12, 16, 19, 24]
    return root * Math.pow(2, steps[i] / 12)
  }

  /**
   * The visitor plays string i: tuned to the song, and, where the song's
   * pulse is clear and the next sixteenth is a breath away, placed on it.
   * Never delayed by more than 70 ms, so the hand always feels answered.
   */
  playString(i: number, velocity = 0.7, position = 0.5, pan = 0) {
    const song = this.songNow()
    let wait = 0
    if (song && song.beatStrength >= 0.3 && this.ctx) {
      const grid = 60 / song.bpm / 4
      const into = (song.t - song.offset) / grid
      const next = (Math.ceil(into) - into) * grid
      if (next < 0.07) wait = next
    }
    const f = this.stringNote(i)
    this.pluck(f, velocity, position, wait, pan)
    if (this.enabled) phrase.record(i, f, this.source)
    // When the visitor lets the phrase rest, the artist's guitar may answer.
    window.clearTimeout(this.answerTimer)
    if (this.enabled && DUET.length) this.answerTimer = window.setTimeout(() => void this.answer(), 1400)
  }

  /** Decode one of the artist's recordings (cached). */
  private buffer(src: string): Promise<AudioBuffer | null> {
    let b = this.buffers.get(src)
    if (!b) {
      const ctx = this.ctx!
      b = fetch(BASE + src)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((a) => ctx.decodeAudioData(a))
        .catch(() => {
          // not kept: a line that failed once (a tunnel, a slow moment) is asked for afresh the next time
          this.buffers.delete(src)
          return null
        })
      this.buffers.set(src, b)
    }
    return b
  }

  /**
   * The duet (content/recordings.ts DUET): after a phrase of three notes or
   * more, one of the artist's recorded replies in the song's key, chosen by
   * how the visitor played (quick: bright; slow: calm; every fourth answer
   * comes home), never the same twice running, started on the song's beat.
   */
  private async answer() {
    const ctx = this.ctx
    const song = this.songNow()
    const notes = phrase.notes
    if (!ctx || !song || !this.enabled || notes.length < 3 || CHAPTERS[director.to]?.id !== 'beginning') return
    const pool = DUET.filter((d) => d.key === keyName(song.root, song.mode))
    if (!pool.length) return
    const span = Math.max(0.5, notes[notes.length - 1].t - notes[0].t)
    this.answers++
    const kind: DuetKind = this.answers % 4 === 0 ? 'resolve' : notes.length / span > 3 ? 'bright' : 'calm'
    const choice = pool.filter((d) => d.kind === kind && d.src !== this.lastAnswer)
    const from = choice.length ? choice : pool.filter((d) => d.src !== this.lastAnswer)
    const pick = (from.length ? from : pool)[Math.floor(Math.random() * (from.length || pool.length))]
    this.lastAnswer = pick.src
    const buf = await this.buffer(pick.src)
    const now = this.songNow()
    if (!buf || !now || !this.enabled) return
    const beat = 60 / now.bpm
    const into = (now.t - now.offset) / beat
    const wait = now.beatStrength >= 0.3 ? (Math.ceil(into) - into) * beat : 0.05
    const src = ctx.createBufferSource()
    src.buffer = buf
    const g = ctx.createGain()
    g.gain.value = 0.9
    // He answers from just right of centre, a little above the strings.
    src.connect(g).connect(this.place(0.35, 0.25))
    src.start(ctx.currentTime + Math.max(0.02, wait))
  }

  /** The artist saying a Menu name (NAV_VOICE), on hover or focus. */
  private navTimer = 0
  private navSrc: AudioBufferSourceNode | null = null
  /** Decode the Menu's names ahead, when the Menu opens. */
  warmNames() {
    if (!this.ctx || !this.enabled || !this.voiceOn) return
    Object.values(NAV_VOICE).forEach((v) => void this.buffer(v.src))
  }
  /** Say the name after a short hover (a sweep across the list stays quiet); `null` cancels. */
  sayName(key: string | null) {
    window.clearTimeout(this.navTimer)
    if (!key) return
    const line = NAV_VOICE[key]
    if (!line || !this.ctx || !this.bus || !this.enabled || !this.voiceOn) return
    this.navTimer = window.setTimeout(async () => {
      const buf = await this.buffer(line.src)
      const ctx = this.ctx
      if (!buf || !ctx || !this.bus || !this.enabled) return
      try {
        this.navSrc?.stop()
      } catch {
        /* already ended */
      }
      const src = ctx.createBufferSource()
      src.buffer = buf
      const g = ctx.createGain()
      g.gain.value = 1
      src.connect(g).connect(this.bus)
      src.start()
      this.navSrc = src
      this.setDip(0.6)
      src.onended = () => this.navSrc === src && !this.voiceEl && this.setDip(1)
    }, 140)
  }

  setVoice(on: boolean) {
    this.voiceOn = on
    try {
      localStorage.setItem('becoming.voice', on ? '1' : '0')
    } catch {
      /* private mode */
    }
    if (!on) this.hush()
    this.notify()
  }

  /** The music's level under the artist's voice (or back up when he stops). */
  private setDip(d: number) {
    // a story read aloud (ed/read.ts): between its lines the music comes up a little, not all the way, so it breathes
    if (d === 1 && this.aloud) d = 0.62
    this.dip = d
    if (this.ctx && this.music) this.music.gain.setTargetAtTime(this.musicLevel(), this.ctx.currentTime, d < 1 ? 0.25 : 0.8)
  }

  private hush() {
    if (this.voiceEl) {
      this.voiceEl.pause()
      this.voiceEl = null
    }
    this.setDip(1)
  }

  /**
   * The artist's voice (content/recordings.ts VOICE): as a passage of
   * Chapter II appears, its first recorded line is heard, once, over the
   * music, which steps back under it.
   */
  private followVoice() {
    const key = `${director.to}:${director.beat}`
    if (key === this.voiceBeat) return
    this.voiceBeat = key
    this.hush()
    if (!this.ctx || !this.bus || !this.enabled || !this.voiceOn || this.djOn) return
    if (CHAPTERS[director.to]?.id !== 'beginning') return
    const line = CHAPTER_II_STEPS[director.beat]?.paragraphs.map((p) => VOICE[p]).find(Boolean)
    if (!line) return
    const el = new Audio(BASE + line.src)
    el.preload = 'auto'
    const g = this.ctx.createGain()
    g.gain.value = 1
    this.ctx.createMediaElementSource(el).connect(g).connect(this.bus)
    el.addEventListener('ended', () => this.voiceEl === el && this.hush())
    this.voiceEl = el
    // A breath after the words arrive.
    window.setTimeout(() => {
      if (this.voiceEl !== el) return
      this.setDip(0.45)
      void el.play().catch(() => this.hush())
    }, 900)
  }

  setNarrator(on: boolean) {
    this.narratorOn = on
    try {
      localStorage.setItem('becoming.narrator', on ? '1' : '0')
    } catch {
      /* private mode */
    }
    if (on) this.tellOn()
    else {
      this.silence()
      this.unsay()
    }
    this.notify()
  }

  /** Set the narrator's volume (0..1): the visitor's slider. */
  setNarratorVolume(v: number) {
    this.narratorVolume = Math.max(0, Math.min(1, v))
    try {
      localStorage.setItem('becoming.narratorVolume', String(this.narratorVolume))
    } catch {
      /* private mode */
    }
    if (this.ctx && this.narrOut) this.narrOut.gain.setTargetAtTime(this.narratorVolume, this.ctx.currentTime, 0.05)
    this.notify()
  }

  /** True while a page is being read aloud, or its next line is on its way (never for longer than it can take: a line
   * that does not come, or a call or a lock screen that stops the sound's clock, leaves the page to be read). */
  get telling() {
    return performance.now() < this.narrUntil
  }
  /** The page that has been read aloud to its last word, and when (performance.now()). */
  told = { key: '', at: 0 }

  /**
   * Read a page aloud (the exhibition's, content/spoken.ts): its lines one after another, the first `first` seconds
   * from now and the second `second` at the earliest (a chapter's name is said as its card lands, the rest once the card
   * has cleared), the music stepping back under the voice. Played from decoded buffers through the bus, so phones need
   * no tap for each. The same page again goes on from the line it had stopped at. null stops.
   */
  tell(key: string | null, lines: readonly Telling[] = [], first = 0.8, second = 0, mark?: (m: object) => void) {
    if (key === null) return this.silence()
    if (this.page?.key === key) return this.tellOn()
    this.silence()
    const now = performance.now()
    this.page = { key, lines, first: now + first * 1000, second: now + second * 1000, mark }
    this.pageAt = 0
    this.told = { key: '', at: 0 }
    this.tellOn()
  }
  /** In the reduced editorial edition: the passage in view. */
  narrate(text: string | null) {
    const l = narrationOf(text)
    this.tell(l ? l.src : null, l ? [l] : [], 0.9)
  }
  /** The page's reading goes on (the sound, the narrator or the story on again), from the line it had stopped at. */
  tellOn() {
    const p = this.page
    if (!p || !p.lines[this.pageAt] || this.telling || this.told.key === p.key || !this.canTell) return
    this.tellLine(p, ++this.narrRun, performance.now() > p.first ? 0.3 : 0)
  }
  private get canTell() {
    return this.enabled && !this.blocked && this.narratorOn && !this.djOn && !this.held && !!this.ctx && !!this.bus
  }
  /** The first line of the page after this one, asked for now, so it begins on time. */
  tellNext(src: string) {
    if (!this.canTell || src === this.narrAhead) return
    if (this.narrAhead) this.buffers.delete(this.narrAhead)
    this.narrAhead = src
    void this.buffer(src)
  }

  /** Line `pageAt`, `gap` seconds after `from`: counted from the last word itself, so a slow phone adds nothing. */
  private tellLine(p: Page, run: number, gap = 0, from = performance.now()) {
    const ctx = this.ctx!
    const bus = this.bus!
    const i = this.pageAt
    const line = p.lines[i]
    const at = Math.max(from + gap * 1000, i === 0 ? p.first : i === 1 ? p.second : 0)
    this.narrUntil = Math.max(at, performance.now()) + 4000
    void this.buffer(line.src).then((b) => {
      this.buffers.delete(line.src)
      if (this.narrRun !== run) return
      // it never came: the page is read in its own time
      if (!b) return this.silence()
      // the next line, one ahead (phones hold little)
      const n = p.lines[i + 1]
      if (n) void this.buffer(n.src)
      this.narrTimer = window.setTimeout(
        () => {
          const src = ctx.createBufferSource()
          src.buffer = b
          src.connect(this.voiceOut(ctx, bus))
          src.onended = () => {
            if (this.narrSrc !== src) return
            this.narrSrc = null
            this.pageAt = i + 1
            const end = Math.min(performance.now(), began + b.duration * 1000)
            if (n) return this.tellLine(p, run, LINE_GAP, end)
            this.told = { key: p.key, at: end }
            this.silence()
          }
          this.narrSrc = src
          const began = performance.now()
          this.narrUntil = began + b.duration * 1000 + 2500
          this.setDip(0.45)
          src.start()
          for (const [t, m] of line.marks ?? []) this.narrMarks.push(window.setTimeout(() => p.mark?.(m), t * 1000))
        },
        Math.max(0, at - performance.now()),
      )
    })
  }

  private silence() {
    this.narrRun++
    window.clearTimeout(this.narrTimer)
    this.narrMarks.forEach((t) => window.clearTimeout(t))
    this.narrMarks = []
    this.narrTimer = 0
    this.narrUntil = 0
    const src = this.narrSrc
    this.narrSrc = null
    if (src) {
      src.onended = null
      try {
        src.stop()
      } catch {
        /* not started */
      }
    }
    if (!this.voiceEl && !this.saySrc) this.setDip(1)
  }

  /** The voices' fader (the narrator's and the guide's): the visitor's Voice slider, and a touch of the site's room. */
  private voiceOut(ctx: AudioContext, bus: AudioNode) {
    if (!this.narrOut) {
      this.narrOut = new GainNode(ctx, { gain: this.narratorVolume })
      this.narrOut.connect(bus)
      // The site's own room (the artist: "a mild mild reverb … so it matches the environment"; then "it sounds dry").
      if (this.room) this.narrOut.connect(new GainNode(ctx, { gain: NARR_ROOM })).connect(this.room)
    }
    return this.narrOut
  }

  /** Whether the guide can speak now: sound on, the voices on (the one Narrator switch), the DJ not playing. */
  get canSay() {
    // (WebKit: 'interrupted' by a call or the lock screen; its clock stands still)
    return this.enabled && !this.blocked && this.narratorOn && !this.djOn && !!this.ctx && !!this.bus && (this.ctx.state as string) !== 'interrupted'
  }

  /** Whether a line's file has come (it may be asked for already): for one that was too late to begin with its words. */
  async has(src: string): Promise<boolean> {
    return !!this.ctx && !!(await this.buffer(src))
  }

  /** True from the moment she is asked to say a line (it may still be on its way) until it ends or is stopped. */
  get saying() {
    return this.sayKey !== ''
  }

  private aloud = false
  /** A story is being read aloud from its first line to its last (ed/read.ts), or has stopped. */
  readAloud(on: boolean) {
    if (this.aloud === on) return
    this.aloud = on
    if (!this.voiceEl && !this.narrSrc && !this.saySrc) this.setDip(1)
  }

  /** Fetch and decode her lines ahead, so they start on time (the welcome as the ring opens, a story on a hover). */
  prepare(srcs: readonly string[]) {
    if (!this.ctx || !this.enabled) return
    srcs.forEach((s) => {
      void this.buffer(s)
      this.keepSaid(s)
    })
  }

  /**
   * The guide says one of her lines (its src under public/): through the voices' fader and the room, the music
   * stepping back under her as under the narrator; a line she was saying stops. `done(true)` once it has been said,
   * `done(false)` if it is stopped first (another line, VOICE OFF, sound off, the DJ). False if she cannot speak now.
   * The narrator's lines of a story that reads itself come this way too (ed/read.ts), from `from` seconds in.
   */
  say(src: string, done?: (said: boolean) => void, from = 0): boolean {
    this.unsay()
    if (!this.canSay) return false
    const ctx = this.ctx!
    const bus = this.bus!
    const key = `${src}#${++this.sayN}`
    this.sayKey = key
    this.sayDone = done ?? null
    this.keepSaid(src)
    void this.buffer(src).then((b) => {
      if (this.sayKey !== key) return
      if (!b || !this.canSay) return this.endSay(false)
      if (!this.sayMeter) {
        this.sayMeter = new AnalyserNode(ctx, { fftSize: 256, smoothingTimeConstant: 0.55 })
        this.sayBins = new Uint8Array(this.sayMeter.frequencyBinCount)
      }
      const s = ctx.createBufferSource()
      s.buffer = b
      const g = new GainNode(ctx, { gain: 1 })
      s.connect(g)
      g.connect(this.voiceOut(ctx, bus))
      g.connect(this.sayMeter)
      s.onended = () => this.saySrc === s && this.endSay(true)
      this.saySrc = s
      this.sayGain = g
      this.setDip(0.45)
      // A moment ahead, so the clock her words follow is exact.
      this.sayAt = ctx.currentTime + 0.03
      s.start(this.sayAt, from)
      this.sayFrom = from
      this.notify()
    })
    this.notify()
    return true
  }

  /** Stop the line she is saying (a short fade): what waits for it hears false. */
  unsay() {
    if (this.sayKey) this.endSay(false)
  }

  private endSay(said: boolean) {
    const s = this.saySrc
    const g = this.sayGain
    this.sayKey = ''
    this.saySrc = null
    this.sayGain = null
    this.sayAt = -1
    if (s && g && this.ctx) {
      s.onended = null
      if (!said) {
        const now = this.ctx.currentTime
        g.gain.setTargetAtTime(0, now, 0.04)
        try {
          s.stop(now + 0.25)
        } catch {
          /* already ended */
        }
      }
      window.setTimeout(() => g.disconnect(), 400)
    }
    if (!this.voiceEl && !this.narrSrc) this.setDip(1)
    const done = this.sayDone
    this.sayDone = null
    done?.(said)
    this.notify()
  }

  /** Seconds into the line she is saying, as it is heard (the output's latency allowed for); -1 when she is silent. */
  sayTime() {
    const ctx = this.ctx
    if (!ctx || this.sayAt < 0) return -1
    const lag = (ctx.baseLatency || 0) + ((ctx as AudioContext & { outputLatency?: number }).outputLatency || 0)
    return Math.max(0, ctx.currentTime - lag - this.sayAt) + this.sayFrom
  }

  /** Her voice now in `out.length` bands from 150 Hz to 7 kHz (0..1), for the waveform beside GUIDE; 0 when silent. */
  sayBands(out: Float32Array) {
    const m = this.sayMeter
    if (!m || !this.saySrc || !this.ctx) return out.fill(0)
    m.getByteFrequencyData(this.sayBins)
    const hz = this.ctx.sampleRate / m.fftSize
    for (let i = 0; i < out.length; i++) {
      const a = Math.floor((150 * Math.pow(7000 / 150, i / out.length)) / hz)
      const b = Math.max(a + 1, Math.floor((150 * Math.pow(7000 / 150, (i + 1) / out.length)) / hz))
      let v = 0
      for (let k = a; k < b; k++) v += this.sayBins[k]
      out[i] = v / (b - a) / 255
    }
    return out
  }

  /** Keep her few latest lines decoded; let the rest go. */
  private keepSaid(src: string) {
    this.sayKept = [src, ...this.sayKept.filter((s) => s !== src)]
    for (const old of this.sayKept.splice(5)) this.buffers.delete(old)
  }

  /** Play a phrase back: its own notes, at their own pitches and times. */
  replay(notes: readonly { i: number; t: number; f: number }[]) {
    notes.forEach((n) => window.setTimeout(() => this.pluck(n.f, 0.6, 0.3), n.t * 1000))
  }

  setHeadphones(on: boolean) {
    this.headphones = on
    try {
      localStorage.setItem('becoming.headphones', on ? '1' : '0')
    } catch {
      /* private mode */
    }
    this.notify()
  }

  /**
   * Where a voice sounds: `pan` -1 (left) .. 1 (right) across the screen,
   * `height` -1 .. 1. Returns the node to play into. With headphones, an
   * HRTF panner in front of the listener and a deeper send to the room;
   * without, a gentle stereo pan and a touch of room.
   */
  private place(pan: number, height = 0): AudioNode {
    const ctx = this.ctx!
    const input = ctx.createGain()
    const send = ctx.createGain()
    const p = Math.max(-1, Math.min(1, pan || 0))
    if (this.headphones) {
      const panner = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 1, positionX: p * 1.6, positionY: height * 0.8, positionZ: -1.1 })
      input.connect(panner).connect(this.bus!)
      send.gain.value = 0.32
    } else {
      input.connect(new StereoPannerNode(ctx, { pan: p * 0.55 })).connect(this.bus!)
      send.gain.value = 0.1
    }
    if (this.room) input.connect(send).connect(this.room)
    return input
  }

  /**
   * A soft struck chime (a sine with a quiet bell partial and a brief bright
   * attack): the voice of the works' melodies, under the song.
   */
  chime(frequency: number, velocity = 0.6, when = 0, out?: AudioNode) {
    const ctx = this.ctx
    if (!ctx || !this.bus || !this.enabled) return
    const t = Math.max(ctx.currentTime, when || ctx.currentTime)
    const dest = out ?? this.place(0)
    const level = 0.05 + 0.13 * velocity
    for (const [ratio, amp, decay] of [[1, 1, 1.8], [2.756, 0.12, 0.5], [5.4, 0.05, 0.12]] as const) {
      const osc = ctx.createOscillator()
      osc.frequency.value = frequency * ratio
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(level * amp, t + 0.006)
      g.gain.setTargetAtTime(0, t + 0.006, decay / 4)
      osc.connect(g).connect(dest)
      osc.start(t)
      osc.stop(t + decay * 1.6)
    }
  }

  /**
   * A work sings (docs/qa/melodies.py): its notes are scale degrees read from
   * where the light sits in it, left to right, played as eighth notes in the
   * playing song's key and on its beat. With no song, in C major at 92 BPM.
   * A new melody fades the one before.
   */
  sing(notes: readonly ([number, number] | null)[], pan = 0) {
    const ctx = this.ctx
    if (!ctx || !this.bus || !this.enabled || !notes.length) return 0
    const now = ctx.currentTime
    if (this.line) {
      this.line.gain.setTargetAtTime(0, now, 0.12)
      const old = this.line
      window.setTimeout(() => old.disconnect(), 1200)
    }
    const song = this.songNow()
    const bpm = song?.bpm ?? 92
    const step = 60 / (bpm > 110 ? bpm : bpm * 2) // an eighth (a quarter in a fast song)
    let start = now + 0.08
    if (song && song.beatStrength >= 0.3) {
      const beat = 60 / song.bpm
      const into = (song.t - song.offset) / beat
      start = now + Math.max(0.05, (Math.ceil(into) - into) * beat)
    }
    const minor = song?.mode === 'minor'
    const scale = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]
    // The tonic between A3 and G#4: clear above the song's bass, below its top.
    const tonic = 220 * Math.pow(2, (((song?.root ?? 0) - 9 + 12) % 12) / 12)
    const line = ctx.createGain()
    line.connect(this.place(pan, 0.3))
    this.line = line
    notes.forEach((n, k) => {
      if (!n) return
      const [d, v] = n
      const semis = scale[d % 7] + 12 * Math.floor(d / 7)
      this.chime(tonic * Math.pow(2, semis / 12), v, start + k * step, line)
    })
    return start - now + notes.length * step
  }

  pluck(frequency: number, velocity = 0.7, position = 0.5, wait = 0, pan = 0) {
    const ctx = this.ctx
    if (!ctx || !this.bus || !this.enabled) return
    const sr = ctx.sampleRate
    const seconds = 3.2
    const n = Math.floor(sr * seconds)
    const buffer = ctx.createBuffer(1, n, sr)
    const out = buffer.getChannelData(0)
    const period = Math.max(2, Math.round(sr / frequency))
    const ring = new Float32Array(period)
    // Excitation: a noise burst comb-filtered by the pluck position.
    const comb = Math.max(1, Math.round(period * Math.min(0.5, Math.max(0.06, position))))
    for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1
    for (let i = period - 1; i >= comb; i--) ring[i] -= ring[i - comb]
    const damping = 0.4965 + 0.0025 * (1 - position)
    let idx = 0
    for (let i = 0; i < n; i++) {
      const a = ring[idx]
      const b = ring[(idx + 1) % period]
      const v = (a + b) * damping
      ring[idx] = v
      out[i] = a
      idx = (idx + 1) % period
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const gain = ctx.createGain()
    gain.gain.value = 0.18 + 0.32 * velocity
    src.connect(gain).connect(this.place(pan))
    src.start(ctx.currentTime + wait)
  }

  /** The air of the world on screen. */
  ambienceKind(): AmbienceKind {
    const id = CHAPTERS[director.to]?.id
    // The opening has no bed of air: its desert wind went with the Sedona
    // photographs (the artist, 2026-12-12: "Remove all Sedona images").
    // Only the ocean world (real beach footage) keeps a bed: its surf. The
    // other worlds' air read as desert wind over the songs (the artist,
    // 2026-12-10: "the sound of the desert is still playing over the songs
    // where the guitars are").
    if (id === 'beginning' && ENVIRONMENTS[CHAPTER_II_STEPS[director.beat]?.env ?? 0]?.id === 'by-the-ocean') return 'shore'
    // Everywhere else, the opening included, no bed of air: a steady noise
    // read as the sea from the shore (the artist, 2026-12-10: "the ocean
    // sounds are bleeding into the other stories"; then, of the opening,
    // "the first track is playing but also the ocean sounds and birds").
    // The opening is his track alone.
    return 'none'
  }
  followAmbience() {
    if (!this.amb || !this.enabled) return
    this.amb.set(this.ambienceKind())
  }
  /** What is sounding now (DEV, QA). */
  get ambience() {
    return this.amb?.kind ?? 'none'
  }

  /** Called once per rendered frame by the stage. */
  update(dt: number) {
    this.followAmbience()
    if (Object.keys(VOICE).length) this.followVoice()
    const L = this.levels
    const a = this.analyser
    if (!a || !this.enabled) {
      const k = Math.exp(-dt * 6)
      L.rms *= k
      L.low *= k
      L.mid *= k
      L.high *= k
      L.onset *= k
      return
    }
    a.getFloatTimeDomainData(this.wave)
    let sum = 0
    for (let i = 0; i < this.wave.length; i++) sum += this.wave[i] * this.wave[i]
    const rms = Math.min(1, Math.sqrt(sum / this.wave.length) * 3)

    a.getByteFrequencyData(this.freq)
    const binHz = (this.ctx!.sampleRate / 2) / this.freq.length
    const band = (lo: number, hi: number) => {
      const i0 = Math.floor(lo / binHz)
      const i1 = Math.max(i0 + 1, Math.floor(hi / binHz))
      let s = 0
      for (let i = i0; i < i1; i++) s += this.freq[i]
      return s / ((i1 - i0) * 255)
    }
    let flux = 0
    for (let i = 0; i < this.freq.length; i++) {
      const v = this.freq[i] / 255
      flux += Math.max(0, v - this.prevSpectrum[i])
      this.prevSpectrum[i] = v
    }
    flux /= this.freq.length

    const follow = (cur: number, target: number, up: number, down: number) =>
      cur + (target - cur) * (1 - Math.exp(-dt * (target > cur ? up : down)))
    L.rms = follow(L.rms, rms, 30, 6)
    L.low = follow(L.low, band(30, 180), 25, 5)
    L.mid = follow(L.mid, band(180, 2000), 25, 5)
    L.high = follow(L.high, band(2000, 9000), 25, 5)
    L.onset = Math.max(L.onset * Math.exp(-dt * 9), Math.min(1, flux * 14))
  }
}

/**
 * The meter taps the music after its volume and adds back what the volume
 * took away, so the analyser hears it at full level: v + v·(1/v − 1) = 1.
 * Below 5% the visuals are let go quiet with it.
 */
function meterGain(v: number) {
  return v >= 0.05 ? 1 / v - 1 : 0
}

/** A small warm room: 2.2 s of decaying stereo noise, darker as it fades. */
function roomImpulse(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate
  const n = Math.floor(sr * 2.2)
  const buf = ctx.createBuffer(2, n, sr)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    let lp = 0
    for (let i = 0; i < n; i++) {
      const t = i / sr
      const k = 0.15 + 0.8 * Math.exp(-t * 2.5) // the tail loses its highs
      lp += k * (Math.random() * 2 - 1 - lp)
      d[i] = lp * Math.exp(-t * 3.1) * (i < sr * 0.012 ? i / (sr * 0.012) : 1)
    }
  }
  return buf
}

const EMPTY = new Uint8Array(1024)

let quiet = ''
/** A tenth of a second of silence as a WAV, made here: what a tap starts every song's element on (unlock). */
function silence() {
  if (quiet) return quiet
  const n = 800
  const b = new DataView(new ArrayBuffer(44 + n))
  const word = (at: number, w: string) => [...w].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)))
  word(0, 'RIFF')
  b.setUint32(4, 36 + n, true)
  word(8, 'WAVEfmt ')
  b.setUint32(16, 16, true)
  b.setUint16(20, 1, true) // PCM, one channel, 8000 samples a second, 8 bits
  b.setUint16(22, 1, true)
  b.setUint32(24, 8000, true)
  b.setUint32(28, 8000, true)
  b.setUint16(32, 1, true)
  b.setUint16(34, 8, true)
  word(36, 'data')
  b.setUint32(40, n, true)
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128)
  quiet = `data:audio/wav;base64,${btoa(String.fromCharCode(...new Uint8Array(b.buffer)))}`
  return quiet
}
export const audio = new AudioEngine()

if (import.meta.env.DEV) {
  ;(window as unknown as { __audio: unknown }).__audio = audio
}
