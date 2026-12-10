/**
 * The opening film's player, shared by the WebGL scene (video texture) and
 * the DOM (title sequence timing, skip, editorial edition).
 *
 * Footage comes only from FILM.sources (the artist's own Arizona clips). In
 * development, `?film=<url>` loads a test clip so the pipeline can be checked
 * before footage exists; it is not available in production builds.
 */
import { FILM } from '../content/story'

let video: HTMLVideoElement | null = null
let checked = false
// The opening's clock (seconds), pausable. The footage, when there is any,
// plays inside it (the landscape movement); the sequence is always this long.
let sequenceStart = 0
let sequenceLength = FILM.titleSequence
let heldAt = 0 // performance.now() when paused, else 0

function devSource() {
  if (!import.meta.env.DEV) return null
  return new URLSearchParams(location.search).get('film')
}

function pickSource() {
  const dev = devSource()
  if (dev) return { src: dev, label: 'Test clip (development only)' }
  const match = FILM.sources.find((s) => !s.media || matchMedia(s.media).matches)
  return match ? { src: match.src, label: FILM.credit } : null
}

export const film = {
  /** True when real footage (or a dev test clip) is configured. */
  hasFootage() {
    return !!pickSource()
  },
  label() {
    return pickSource()?.label ?? ''
  },
  /** The shared <video>, created on first use; null without footage. */
  element(): HTMLVideoElement | null {
    if (video || checked) return video
    checked = true
    const source = pickSource()
    if (!source) return null
    const el = document.createElement('video')
    el.src = source.src
    el.muted = true
    el.playsInline = true
    el.preload = 'auto'
    el.crossOrigin = 'anonymous'
    if (FILM.poster) el.poster = FILM.poster
    video = el
    return el
  },
  play() {
    const el = film.element()
    if (!el) return
    el.currentTime = 0
    void el.play().catch(() => {})
  },
  pause() {
    video?.pause()
  },
  /** The opening starts now and lasts `seconds`. */
  startSequence(seconds: number) {
    sequenceStart = performance.now()
    sequenceLength = seconds
    heldAt = 0
  },
  /** Hold or resume the opening (the playback control). */
  hold(paused: boolean) {
    if (paused && !heldAt) {
      heldAt = performance.now()
      video?.pause()
    } else if (!paused && heldAt) {
      sequenceStart += performance.now() - heldAt
      heldAt = 0
      if (video && video.currentTime < video.duration) void video.play().catch(() => {})
    }
  },
  /** Jump to `s` seconds into the opening (QA and the skip control). */
  seek(s: number) {
    const now = heldAt || performance.now()
    sequenceStart = now - Math.max(0, Math.min(sequenceLength, s)) * 1000
  },
  /** Seconds into the opening. */
  seconds() {
    if (!sequenceStart) return 0
    return Math.min(sequenceLength, ((heldAt || performance.now()) - sequenceStart) / 1000)
  },
  /** Playback position 0..1. */
  progress() {
    return film.seconds() / sequenceLength
  },
  /** The opening's length in seconds (the footage plays inside it). */
  duration(): Promise<number> {
    return Promise.resolve(FILM.titleSequence)
  },
}

if (import.meta.env.DEV) {
  ;(window as unknown as { __film: unknown }).__film = film
}
