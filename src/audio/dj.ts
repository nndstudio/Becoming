/**
 * The NN DJ player, all music created by Niels Nielsen (the artist's request, 2026-12-10: "a dj player for all of
 * my music"). Two decks on the exhibition's own audio bus, so the living
 * works, the strings and the shaft still answer the music:
 *
 *   deck A ─┐ equal-power crossfader ─▶ bus ─▶ analyser ─▶ out
 *   deck B ─┘
 *
 * Every track is one of the artist's own (content/manifest.ts TRACKS), at its
 * measured loudness (each slot's `gain`). While the DJ plays, the scene music
 * steps aside; when it stops, the scene's track comes back.
 *
 * Auto-mix crossfades into the next track `mix` seconds before the end;
 * picking a track mixes into it from wherever the set is. Shuffle draws the
 * next track at random, never the one playing.
 */
import { TRACKS, type MusicSlot } from '../content/manifest'
import { audio } from './engine'

const BASE = import.meta.env.BASE_URL

interface Deck {
  el: HTMLAudioElement
  gain: GainNode
  index: number
}
type Listener = () => void

class DJ {
  private decks: Deck[] = []
  private listeners = new Set<Listener>()
  private timer = 0
  /** The deck that is (or is becoming) the main one. */
  live = 0
  /** The crossfader: 0 = deck A, 1 = deck B. */
  fader = 0
  /** A crossfade in progress: from, to, start, seconds. */
  private fade: { from: number; to: number; at: number; s: number } | null = null
  on = false
  playing = false
  auto = true
  shuffle = false
  /** Seconds of each crossfade. */
  mix = 8

  readonly tracks: readonly MusicSlot[] = TRACKS

  subscribe = (fn: Listener) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  private notify() {
    this.listeners.forEach((fn) => fn())
  }

  /** Everything after enable(), synchronously inside the visitor's tap. */
  private ensure(): boolean {
    if (!audio.enabled) void audio.enable()
    const m = audio.mixer()
    if (!m) return false
    if (this.decks.length === 0) {
      for (let i = 0; i < 2; i++) {
        const el = new Audio()
        el.preload = 'auto'
        el.crossOrigin = 'anonymous'
        const gain = m.ctx.createGain()
        gain.gain.value = 0
        m.ctx.createMediaElementSource(el).connect(gain)
        gain.connect(m.bus)
        el.addEventListener('ended', () => this.ended(i))
        el.addEventListener('timeupdate', () => this.notify())
        this.decks.push({ el, gain, index: -1 })
      }
      audio.subscribe(() => {
        // Sound turned off in the masthead: the set stops with it.
        if (!audio.enabled && this.on) this.stop(true)
      })
    }
    return true
  }

  private load(d: number, index: number) {
    const deck = this.decks[d]
    if (deck.index !== index) {
      deck.el.src = BASE + this.tracks[index].src
      deck.index = index
    }
    deck.el.currentTime = 0
  }

  private apply() {
    const m = audio.mixer()
    if (!m) return
    const now = m.ctx.currentTime
    const x = this.fader
    this.decks.forEach((d, i) => {
      const side = i === 0 ? Math.cos((x * Math.PI) / 2) : Math.sin((x * Math.PI) / 2)
      const g = d.index >= 0 ? this.tracks[d.index].gain * side : 0
      d.gain.gain.setTargetAtTime(this.playing ? g : 0, now, 0.03)
    })
  }

  private tick = () => {
    if (this.fade) {
      const k = Math.min(1, (performance.now() - this.fade.at) / (this.fade.s * 1000))
      this.fader = this.fade.from + (this.fade.to - this.fade.from) * (0.5 - 0.5 * Math.cos(Math.PI * k))
      if (k >= 1) {
        const other = this.decks[1 - this.live]
        other.el.pause()
        this.fade = null
      }
      this.apply()
      this.notify()
    }
    // Auto-mix: into the next track before this one ends.
    const d = this.decks[this.live]
    if (this.auto && this.playing && !this.fade && d && isFinite(d.el.duration) && d.el.duration - d.el.currentTime < this.mix) this.next()
  }

  private ended(i: number) {
    if (i !== this.live || this.fade) return
    if (this.auto) this.next(1.5)
    else {
      this.playing = false
      this.apply()
      this.notify()
    }
  }

  private nextIndex(dir = 1) {
    const cur = this.decks[this.live]?.index ?? -1
    const n = this.tracks.length
    if (this.shuffle && n > 1) {
      let k = cur
      while (k === cur) k = Math.floor(Math.random() * n)
      return k
    }
    return (((cur < 0 ? (dir > 0 ? -1 : 0) : cur) + dir) % n + n) % n
  }

  /** Play a track: start the set with it, or mix into it from what is playing. */
  play(index: number, seconds = this.mix) {
    if (!this.ensure()) return
    if (!this.on) {
      this.on = true
      audio.duck(true)
      this.timer = window.setInterval(this.tick, 100)
    }
    const wasPlaying = this.playing && this.decks[this.live].index >= 0
    this.playing = true
    if (!wasPlaying) {
      // Nothing sounding: start on the live deck at once.
      this.fade = null
      this.decks[1 - this.live].el.pause()
      this.load(this.live, index)
      this.fader = this.live
      void this.decks[this.live].el.play().catch(() => undefined)
    } else {
      // Cue the other deck and crossfade into it.
      const to = 1 - this.live
      this.load(to, index)
      void this.decks[to].el.play().catch(() => undefined)
      this.fade = { from: this.fader, to, at: performance.now(), s: Math.max(0.3, seconds) }
      this.live = to
    }
    this.apply()
    this.notify()
  }

  next(seconds = this.mix) {
    this.play(this.nextIndex(1), seconds)
  }
  prev() {
    this.play(this.nextIndex(-1), 1.5)
  }

  /** Play or hold the set. */
  toggle() {
    if (!this.on || this.decks[this.live]?.index < 0) return this.play(0)
    if (!this.ensure()) return
    this.playing = !this.playing
    this.decks.forEach((d, i) => {
      if (!this.playing) d.el.pause()
      else if (i === this.live || this.fade) void d.el.play().catch(() => undefined)
    })
    this.apply()
    this.notify()
  }

  /** Back from the meditation room (the page brought back from the browser's memory, which paused it): the set plays on. */
  resume() {
    if (!this.playing) return
    this.decks.forEach((d, i) => {
      if (d.index >= 0 && d.el.paused && (i === this.live || this.fade)) void d.el.play().catch(() => undefined)
    })
  }

  /** The crossfader by hand (stops an automatic fade). */
  setFader(x: number) {
    this.fade = null
    this.fader = Math.min(1, Math.max(0, x))
    const other = 1 - this.live
    if (this.decks[other]?.index >= 0 && this.playing) void this.decks[other].el.play().catch(() => undefined)
    if (Math.abs(this.fader - other) < 0.5) this.live = other
    this.apply()
    this.notify()
  }

  seek(seconds: number) {
    const d = this.decks[this.live]
    if (d && isFinite(d.el.duration)) d.el.currentTime = Math.min(d.el.duration - 0.5, Math.max(0, seconds))
    this.notify()
  }

  setAuto(v: boolean) {
    this.auto = v
    this.notify()
  }
  setShuffle(v: boolean) {
    this.shuffle = v
    this.notify()
  }
  setMix(s: number) {
    this.mix = s
    this.notify()
  }

  /** End the set: the decks fade and the scene's own music comes back. */
  stop(silent = false) {
    this.playing = false
    this.fade = null
    this.apply()
    window.setTimeout(() => !this.playing && this.decks.forEach((d) => d.el.pause()), 250)
    window.clearInterval(this.timer)
    this.on = false
    if (!silent) audio.duck(false)
    this.notify()
  }

  /** What each deck holds, for the UI. */
  deck(i: number) {
    const d = this.decks[i]
    const t = d && d.index >= 0 ? this.tracks[d.index] : null
    return {
      track: t,
      index: d?.index ?? -1,
      time: d?.el.currentTime ?? 0,
      duration: d && isFinite(d.el.duration) ? d.el.duration : 0,
      level: i === 0 ? Math.cos((this.fader * Math.PI) / 2) : Math.sin((this.fader * Math.PI) / 2),
    }
  }
  get current() {
    return this.deck(this.live)
  }
}

export const dj = new DJ()
// a page brought back from the browser's memory (as from the meditation room) was paused there: the set plays on
addEventListener('pageshow', (e) => e.persisted && dj.resume())

if (import.meta.env.DEV) {
  ;(window as unknown as { __dj: unknown }).__dj = dj
}
