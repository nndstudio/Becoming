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
// Clock of the title sequence when there is no footage.
let sequenceStart = 0
let sequenceLength = FILM.titleSequence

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
  /** The title sequence (no footage) starts now and lasts `seconds`. */
  startSequence(seconds: number) {
    sequenceStart = performance.now()
    sequenceLength = seconds
  },
  /** Playback position 0..1: the footage, or the title sequence without it. */
  progress() {
    if (video && video.duration) return Math.min(1, video.currentTime / video.duration)
    if (!sequenceStart) return 0
    return Math.min(1, (performance.now() - sequenceStart) / 1000 / sequenceLength)
  },
  /** Resolves with the footage length in seconds (or the title sequence length). */
  duration(): Promise<number> {
    const el = film.element()
    if (!el) return Promise.resolve(FILM.titleSequence)
    if (el.duration) return Promise.resolve(el.duration)
    return new Promise((resolve) => {
      el.addEventListener('loadedmetadata', () => resolve(el.duration || FILM.titleSequence), { once: true })
      el.addEventListener('error', () => resolve(FILM.titleSequence), { once: true })
    })
  },
}
