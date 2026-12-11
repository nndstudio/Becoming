/**
 * Environmental sound, synthesised (no recordings, nothing licensed): the
 * air of each world under the music. Desert wind; the room tone of a church;
 * birds outside a child's window; waves on sand; a crowd before a show;
 * crickets at dusk; the quiet of the gallery. Each bed fades in and out as
 * the visitor moves (FADE). It is routed past the analyser, so the visuals
 * answer the music, not the wind.
 */
export type AmbienceKind = 'none' | 'gallery' | 'desert' | 'chapel' | 'bedroom' | 'shore' | 'stage' | 'dusk'

const FADE = 2.2
const FADE_OUT = 4

interface Bed {
  out: GainNode
  stop(): void
}

export class Ambience {
  private beds = new Map<AmbienceKind, Bed>()
  private current: AmbienceKind = 'none'
  private noise: AudioBuffer
  private ctx: AudioContext
  private master: AudioNode

  constructor(ctx: AudioContext, master: AudioNode) {
    this.ctx = ctx
    this.master = master
    // Two seconds of white noise, looped by every bed.
    const n = ctx.sampleRate * 2
    this.noise = ctx.createBuffer(1, n, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
  }

  get kind() {
    return this.current
  }

  set(kind: AmbienceKind) {
    if (kind === this.current) return
    const now = this.ctx.currentTime
    const old = this.beds.get(this.current)
    if (old) {
      old.out.gain.cancelScheduledValues(now)
      // Out slowly, so the air melts into the music (the artist, 2026-12-10:
      // "make sure it fades out to the music for each section").
      old.out.gain.setTargetAtTime(0, now, FADE_OUT / 3)
      const was = this.current
      window.setTimeout(() => {
        if (this.current !== was) {
          this.beds.get(was)?.stop()
          this.beds.delete(was)
        }
      }, FADE_OUT * 2500)
    }
    this.current = kind
    if (kind === 'none') return
    let bed = this.beds.get(kind)
    if (!bed) {
      bed = this.build(kind)
      this.beds.set(kind, bed)
    }
    bed.out.gain.cancelScheduledValues(now)
    bed.out.gain.setTargetAtTime(1, now, FADE / 3)
  }

  // ---------------------------------------------------------------------------

  private src() {
    const s = this.ctx.createBufferSource()
    s.buffer = this.noise
    s.loop = true
    s.loopStart = Math.random()
    s.start(0, Math.random() * 2)
    return s
  }
  private filter(type: BiquadFilterType, f: number, q = 0.7) {
    const b = this.ctx.createBiquadFilter()
    b.type = type
    b.frequency.value = f
    b.Q.value = q
    return b
  }
  private gain(v: number) {
    const g = this.ctx.createGain()
    g.gain.value = v
    return g
  }
  private lfo(rate: number, depth: number, param: AudioParam) {
    const o = this.ctx.createOscillator()
    o.frequency.value = rate
    const g = this.gain(depth)
    o.connect(g).connect(param)
    o.start()
    return o
  }
  /** A noise band into `dest`. */
  private band(type: BiquadFilterType, f: number, q: number, level: number, dest: AudioNode) {
    const s = this.src()
    const b = this.filter(type, f, q)
    const g = this.gain(level)
    s.connect(b).connect(g).connect(dest)
    return { s, b, g }
  }
  /** Repeat `fn` at random intervals while the bed lives. */
  private every(min: number, max: number, fn: (t: number) => void) {
    let alive = true
    const tick = () => {
      if (!alive) return
      fn(this.ctx.currentTime + 0.05)
      window.setTimeout(tick, (min + Math.random() * (max - min)) * 1000)
    }
    window.setTimeout(tick, Math.random() * min * 1000)
    return () => void (alive = false)
  }

  private build(kind: AmbienceKind): Bed {
    const ctx = this.ctx
    const out = this.gain(0)
    out.connect(this.master)
    const stops: (() => void)[] = []
    const nodes: AudioScheduledSourceNode[] = []
    const keep = (...n: AudioScheduledSourceNode[]) => nodes.push(...n)

    if (kind === 'gallery') {
      keep(this.band('lowpass', 260, 0.5, 0.05, out).s)
    }
    if (kind === 'desert') {
      // Wind: a band that rises and falls; a thin whistle over it.
      const w = this.band('bandpass', 520, 0.6, 0.16, out)
      keep(w.s, this.lfo(0.07, 260, w.b.frequency), this.lfo(0.11, 0.07, w.g.gain))
      const hi = this.band('bandpass', 1900, 7, 0.02, out)
      keep(hi.s, this.lfo(0.05, 400, hi.b.frequency))
      keep(this.band('lowpass', 140, 0.5, 0.08, out).s)
    }
    if (kind === 'chapel') {
      // A large quiet room: low air, a little high air, nothing else.
      keep(this.band('lowpass', 180, 0.5, 0.09, out).s)
      keep(this.band('highpass', 3500, 0.5, 0.004, out).s)
      const mid = this.band('bandpass', 420, 0.4, 0.015, out)
      keep(mid.s, this.lfo(0.03, 0.006, mid.g.gain))
    }
    if (kind === 'bedroom' || kind === 'dusk') {
      // Air through an open window.
      keep(this.band('bandpass', 800, 0.4, kind === 'dusk' ? 0.02 : 0.03, out).s)
      if (kind === 'bedroom') {
        // Birds: short rising chirps, in twos and threes.
        stops.push(
          this.every(1.8, 6, (t) => {
            const n = 2 + Math.floor(Math.random() * 3)
            const base = 2600 + Math.random() * 1600
            const pan = ctx.createStereoPanner()
            pan.pan.value = Math.random() * 1.6 - 0.8
            pan.connect(out)
            for (let i = 0; i < n; i++) {
              const o = ctx.createOscillator()
              const g = this.gain(0)
              const s = t + i * (0.11 + Math.random() * 0.05)
              o.frequency.setValueAtTime(base, s)
              o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.3), s + 0.07)
              g.gain.setValueAtTime(0, s)
              g.gain.linearRampToValueAtTime(0.018, s + 0.012)
              g.gain.exponentialRampToValueAtTime(0.0001, s + 0.09)
              o.connect(g).connect(pan)
              o.start(s)
              o.stop(s + 0.12)
            }
          }),
        )
      } else {
        // Crickets: a high tone pulsing, in bursts.
        const o = ctx.createOscillator()
        o.frequency.value = 4400
        const am = this.gain(0)
        const gate = this.gain(0)
        o.connect(am).connect(gate).connect(out)
        const fast = ctx.createOscillator()
        fast.type = 'square'
        fast.frequency.value = 28
        const fastG = this.gain(0.006)
        fast.connect(fastG).connect(am.gain)
        const slow = ctx.createOscillator()
        slow.type = 'square'
        slow.frequency.value = 0.9
        const slowG = this.gain(0.5)
        slow.connect(slowG).connect(gate.gain)
        gate.gain.value = 0.5
        o.start()
        fast.start()
        slow.start()
        keep(o, fast, slow)
      }
    }
    if (kind === 'shore') {
      // Surf: each wave a swell of filtered noise that breaks and draws back.
      keep(this.band('lowpass', 300, 0.5, 0.06, out).s)
      const wave = this.band('lowpass', 500, 0.6, 0, out)
      const hiss = this.band('highpass', 2500, 0.5, 0, out)
      keep(wave.s, hiss.s)
      stops.push(
        this.every(6.5, 10, (t) => {
          const g = wave.g.gain, f = wave.b.frequency, h = hiss.g.gain
          g.cancelScheduledValues(t)
          g.setTargetAtTime(0.22, t, 1.0)
          g.setTargetAtTime(0.02, t + 2.6, 1.6)
          f.cancelScheduledValues(t)
          f.setTargetAtTime(1400, t, 1.2)
          f.setTargetAtTime(400, t + 2.6, 1.8)
          h.cancelScheduledValues(t)
          h.setTargetAtTime(0.035, t + 2.2, 0.3)
          h.setTargetAtTime(0, t + 3.0, 1.2)
        }),
      )
    }
    if (kind === 'stage') {
      // A crowd before the show: a murmur that moves; now and then a swell.
      const m = this.band('bandpass', 650, 0.7, 0.07, out)
      keep(m.s, this.lfo(0.21, 0.02, m.g.gain), this.lfo(0.13, 120, m.b.frequency))
      const m2 = this.band('bandpass', 1300, 1.2, 0.02, out)
      keep(m2.s, this.lfo(0.37, 0.01, m2.g.gain))
      keep(this.band('lowpass', 120, 0.5, 0.08, out).s)
      const swell = this.band('bandpass', 1500, 0.6, 0, out)
      keep(swell.s)
      stops.push(
        this.every(12, 20, (t) => {
          swell.g.gain.cancelScheduledValues(t)
          swell.g.gain.setTargetAtTime(0.08, t, 0.5)
          swell.g.gain.setTargetAtTime(0, t + 1.6, 1.2)
        }),
      )
    }
    return {
      out,
      stop() {
        stops.forEach((s) => s())
        nodes.forEach((n) => {
          try {
            n.stop()
          } catch {
            /* already stopped */
          }
        })
        out.disconnect()
      },
    }
  }
}
