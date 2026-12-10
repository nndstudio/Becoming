/**
 * Chapter V's sound (the artist, 2026-12-10: "use kazukii mellow tracks but
 * also add a sound effect that will make it more emotional … this needs to
 * hit real real hard"). Synthesised here, no samples, under his mellow songs:
 *
 *   a heartbeat, slow and low, that the drawings' red hearts beat with;
 *   a drone under the treatment and the body, darker as the chapter falls;
 *   a swell that lands as a deep hit and a held chord under every scene's
 *   words, minor in the dark, major when the light comes;
 *   a faint ringing in the body that no longer feels like his own;
 *   near-silence before the quiet presence ("Hold the silence"), then the
 *   music returns slowly under a warm chord;
 *   at the end, one note for each of "I am still here / creating /
 *   becoming", rising, the last a full chord.
 *
 * The music is shaded with it (engine.setShade) and kept to the mellow songs
 * (engine.keepTo). Nothing plays unless the visitor has turned sound on.
 */
import { audio } from './engine'
import { heart } from './heart'
import type { BreakingStep } from '../content/breaking'
import { BREAKING_MUSIC as MELLOW } from '../content/manifest'

/** Per scene: how loud the music stays, the drone, the heartbeat (level, beats a minute). */
const SCENE = [
  { shade: 0.85, drone: 0, cut: 400, heart: 0, bpm: 48 }, // the life before
  { shade: 0.5, drone: 0.1, cut: 320, heart: 0.32, bpm: 46 }, // the treatment
  { shade: 0.55, drone: 0.13, cut: 260, heart: 0.5, bpm: 44 }, // a body unfamiliar
  { shade: 0.55, drone: 0.11, cut: 300, heart: 0.42, bpm: 46 }, // the invisible battle
  { shade: 0.45, drone: 0.15, cut: 210, heart: 0.6, bpm: 40 }, // the weight of being strong
  { shade: 0.72, drone: 0.05, cut: 700, heart: 0.24, bpm: 42 }, // the quiet presence
  { shade: 0.85, drone: 0.035, cut: 800, heart: 0.18, bpm: 50 }, // learning to stand
  { shade: 0.95, drone: 0.03, cut: 900, heart: 0.2, bpm: 54 }, // what remains
]
/** The hush before the light: the last passages of the weight of being strong. */
const HUSH = { shade: 0.07, drone: 0.05, heart: 0.22, bpm: 34 }

class BreakingSound {
  private on = false
  private nodes: { drone: GainNode; filter: BiquadFilterNode; ring: GainNode; out: GainNode; oscs: OscillatorNode[] } | null = null
  private heart = { level: 0, bpm: 48, timer: 0 }
  private last = -1

  /** Called on every director change and beat while the chapter is in view (or left, with null). */
  follow(step: BreakingStep | null, index: number) {
    if (!step) return this.leave()
    if (!this.on) this.enter()
    if (index === this.last) return
    const fresh = this.last < 0
    this.last = index
    this.shape(step)
    if (step.kind === 'card' && !fresh) this.card(step.scene)
    else if (step.kind === 'card' && fresh) window.setTimeout(() => this.card(step.scene), 900)
    // The closing statements: one note each, rising; the last a chord.
    if (step.scene === 7 && step.kind === 'passage' && step.passage >= 7) this.statement(step.passage - 7)
  }

  private enter() {
    this.on = true
    audio.keepTo(MELLOW)
    this.beat()
  }

  private leave() {
    if (!this.on) return
    this.on = false
    this.last = -1
    audio.setShade(1, 4)
    audio.keepTo(null)
    window.clearTimeout(this.heart.timer)
    this.heart.level = 0
    const n = this.nodes
    const fx = audio.fx()
    if (n && fx) {
      const t = fx.ctx.currentTime
      n.drone.gain.setTargetAtTime(0, t, 0.8)
      n.ring.gain.setTargetAtTime(0, t, 0.5)
    }
  }

  /** The long sounds of the chapter, made once. */
  private build() {
    const fx = audio.fx()
    if (!fx) return null
    if (this.nodes) return this.nodes
    const { ctx } = fx
    const out = ctx.createGain()
    out.gain.value = 1
    out.connect(fx.out)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 300
    filter.Q.value = 0.7
    const drone = ctx.createGain()
    drone.gain.value = 0
    filter.connect(drone).connect(out)
    const root = audio.stringNote(0) / 2
    // Two voices a fifth apart, slightly detuned, slowly beating against each other.
    const oscs = [root, root * 1.003, root * 1.5, root * 2.01].map((f, k) => {
      const o = ctx.createOscillator()
      o.type = k % 2 ? 'triangle' : 'sine'
      o.frequency.value = f
      const g = ctx.createGain()
      g.gain.value = k < 2 ? 0.5 : 0.22
      o.connect(g).connect(filter)
      o.start()
      return o
    })
    // A faint ringing (the body that no longer feels like his own), wavering.
    const ring = ctx.createGain()
    ring.gain.value = 0
    const ro = ctx.createOscillator()
    ro.frequency.value = 5200
    const trem = ctx.createOscillator()
    trem.frequency.value = 0.23
    const tg = ctx.createGain()
    tg.gain.value = 18
    trem.connect(tg).connect(ro.frequency)
    ro.connect(ring).connect(out)
    ro.start()
    trem.start()
    this.nodes = { drone, filter, ring, out, oscs: [...oscs, ro, trem] }
    return this.nodes
  }

  private shape(step: BreakingStep) {
    const s = SCENE[step.scene]
    const hush = step.scene === 4 && step.kind === 'passage' && step.passage >= 5
    audio.setShade(hush ? HUSH.shade : s.shade, hush ? 5 : step.scene === 5 ? 9 : 3)
    this.heart.level = hush ? HUSH.heart : s.heart
    this.heart.bpm = hush ? HUSH.bpm : s.bpm
    const n = this.build()
    const fx = audio.fx()
    if (!n || !fx) return
    const t = fx.ctx.currentTime
    n.drone.gain.setTargetAtTime(hush ? HUSH.drone : s.drone, t, 2)
    n.filter.frequency.setTargetAtTime(s.cut, t, 2)
    n.ring.gain.setTargetAtTime(step.scene === 2 ? 0.0045 : 0, t, 3)
  }

  /** The heartbeat: lub-dub, low, at the scene's pace. */
  private beat() {
    if (!this.on) return
    const fx = audio.fx()
    if (fx && this.heart.level > 0.01) {
      // The hearts in his drawings beat with it (audio/heart.ts).
      heart.bpm = this.heart.bpm
      heart.mark()
      this.thump(fx, 0, this.heart.level)
      this.thump(fx, 0.27, this.heart.level * 0.62)
    }
    this.heart.timer = window.setTimeout(() => this.beat(), 60000 / Math.max(20, this.heart.bpm))
  }

  private thump(fx: NonNullable<ReturnType<typeof audio.fx>>, at: number, level: number) {
    const { ctx } = fx
    const t = ctx.currentTime + at
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(62, t)
    o.frequency.exponentialRampToValueAtTime(36, t + 0.16)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(level, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42)
    o.connect(g).connect(fx.out)
    o.start(t)
    o.stop(t + 0.5)
  }

  /** A swell that lands as a deep hit and a held chord, under a scene's signature words. */
  private card(scene: number) {
    const fx = audio.fx()
    if (!fx || !this.on) return
    const { ctx } = fx
    const t = ctx.currentTime
    const rise = 1.3
    // The swell: noise opening upward, and a low tone gliding up into the hit.
    const n = Math.floor(ctx.sampleRate * rise)
    const buf = ctx.createBuffer(1, n, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(i / n, 2)
    const src = ctx.createBufferSource()
    src.buffer = buf
    const bp = ctx.createBiquadFilter()
    bp.type = 'lowpass'
    bp.frequency.setValueAtTime(200, t)
    bp.frequency.exponentialRampToValueAtTime(2400, t + rise)
    const sg = ctx.createGain()
    sg.gain.value = 0.16
    src.connect(bp).connect(sg).connect(fx.out)
    if (fx.room) sg.connect(fx.room)
    src.start(t)
    window.setTimeout(() => {
      if (!this.on) return
      audio.impact(scene === 5 ? 0.45 : 0.8)
      this.chord(scene === 5 || scene >= 6 ? 'light' : 'dark', scene === 5 ? 11 : 7)
    }, rise * 1000)
  }

  /** A held chord, felt more than heard: minor in the dark, major and open in the light. */
  private chord(kind: 'dark' | 'light', seconds: number, level = 1) {
    const fx = audio.fx()
    if (!fx) return
    const { ctx } = fx
    const t = ctx.currentTime
    const r = audio.stringNote(0)
    const steps = kind === 'dark' ? [-12, 0, 3, 7] : [-12, 0, 4, 7, 14]
    const out = ctx.createGain()
    out.gain.setValueAtTime(0.0001, t)
    out.gain.exponentialRampToValueAtTime(0.09 * level, t + (kind === 'light' ? 2.2 : 0.4))
    out.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = kind === 'light' ? 2600 : 900
    out.connect(lp).connect(fx.out)
    if (fx.room) lp.connect(fx.room)
    steps.forEach((st, k) => {
      const o = ctx.createOscillator()
      o.type = k === 0 ? 'sine' : 'triangle'
      o.frequency.value = r * Math.pow(2, st / 12) * (1 + (k - 2) * 0.0015)
      const g = ctx.createGain()
      g.gain.value = k === 0 ? 0.9 : 0.45
      o.connect(g).connect(out)
      o.start(t)
      o.stop(t + seconds + 0.1)
    })
  }

  /** One of the last three statements: a single note each, rising; "becoming" a full chord. */
  private statement(k: number) {
    const fx = audio.fx()
    if (!fx) return
    if (k >= 2) return this.chord('light', 12, 1.2)
    const { ctx } = fx
    const t = ctx.currentTime
    const f = audio.stringNote(0) * 4 * Math.pow(2, [0, 4][k] / 12)
    // A struck note: a sine with a soft overtone, decaying like a felt piano.
    ;[1, 2.005].forEach((m, j) => {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = f * m
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(j ? 0.025 : 0.08, t + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 5)
      o.connect(g).connect(fx.out)
      if (fx.room) g.connect(fx.room)
      o.start(t)
      o.stop(t + 5.1)
    })
  }
}

export const breakingSound = new BreakingSound()
