/**
 * I believe's seals (the artist, 2026-12-12, "Solomonic Sacred Symbolism": "circular engraved seals …
 * emerge behind monumental typography … sit beneath scripture passages … reverent, restrained"; "Cards
 * and scripture"; "Original language"). An engraved seal in gold hairlines: rings and a dial of ticks, a
 * band engraved with the verse in the tongue it was first written in (content/originals.ts), a quiet
 * compass of lines within. Behind each section card's number it opens as ink spreading from the centre;
 * beneath the scripture it returns, larger and fainter. It turns slowly and a light travels round the
 * engraving. Decorative (aria-hidden): the verse is read in English in the passage. Reduced motion and
 * the editorial edition: drawn whole, still.
 */
import { useId } from 'react'
import { ORIGINALS } from './content/originals'

const C = 2 * Math.PI
const R_TEXT = 83

const TICKS = (() => {
  const out: string[] = []
  for (let d = 0; d < 360; d += 3) {
    const a = (d * Math.PI) / 180
    const r2 = d % 30 === 0 ? 89 : 92
    out.push(`M${(Math.sin(a) * 95).toFixed(2)} ${(-Math.cos(a) * 95).toFixed(2)}L${(Math.sin(a) * r2).toFixed(2)} ${(-Math.cos(a) * r2).toFixed(2)}`)
  }
  return out.join('')
})()
const COMPASS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * 30 * Math.PI) / 180
  return `M${(Math.sin(a) * 22).toFixed(2)} ${(-Math.cos(a) * 22).toFixed(2)}L${(Math.sin(a) * 72).toFixed(2)} ${(-Math.cos(a) * 72).toFixed(2)}`
}).join('')

/** The verse set to fill the band once (or repeated, round, when it is short), at a size that fits. */
export function band(text: string, lang: 'he' | 'grc', R = R_TEXT) {
  const em = lang === 'he' ? 0.56 : 0.7
  const circ = C * (R - 2.6)
  let fs = 8.2
  const cap = circ / (fs * em)
  const unit = `${text} · `
  const times = unit.length < cap * 0.55 ? Math.floor(cap / unit.length) : 1
  const set = unit.repeat(times)
  if (set.length > cap) fs = circ / (set.length * em)
  return { set, fs, circ }
}

export type Verse = { text: string; lang: 'he' | 'grc' }
export const originalOf = (cite: string): Verse | undefined => ORIGINALS[cite.replace(/^—\s*/, '')]

const ringAt = (r: number) => `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}`

/** The defs a seal's engraving needs, once per seal: each verse's band path and the light's wedge. */
export function SealDefs({ id, verses }: { id: string; verses: Verse[] }) {
  return (
    <>
      {verses.map((o, k) => (
        <path key={k} id={`${id}-r${k}`} d={ringAt(R_TEXT - band(o.text, o.lang).fs * 0.32)} />
      ))}
      <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x="-120" y="-120" width="240" height="240">
        <path className="fs-wedge" d="M0 0L-36 -118L36 -118Z" fill="#fff" />
      </mask>
    </>
  )
}

/** The engraving: rings, a dial of ticks, the band (one verse, or several in turn), a compass within. */
export function Engraving({ id, verses, lit = true }: { id: string; verses: Verse[]; lit?: boolean }) {
  return (
    <>
      <circle className="fs-line is-hair" r="98.5" />
      <path className="fs-line is-tick" d={TICKS} />
      <circle className="fs-line" r="95.5" />
      <circle className="fs-line" r="89" />
      <circle className="fs-line" r="76.5" />
      <circle className="fs-line is-faint" r="73.5" />
      {verses.map((o, k) => {
        const { set, fs, circ } = band(o.text, o.lang)
        const t = (lit: boolean) => (
          <text className={`fs-text${lit ? ' is-lit' : ''} is-${o.lang}`} style={{ fontSize: `${fs.toFixed(2)}px` }}>
            <textPath href={`#${id}-r${k}`} textLength={(circ * 0.99).toFixed(1)} lengthAdjust="spacing">
              {set}
            </textPath>
          </text>
        )
        return (
          <g key={k} className={verses.length > 1 ? `fs-band bs-v bs-v${k}` : 'fs-band'} lang={o.lang === 'he' ? 'he' : 'grc'}>
            {t(false)}
            {lit && <g mask={`url(#${id}-m)`}>{t(true)}</g>}
          </g>
        )
      })}
      <path className="fs-line is-faint" d={COMPASS} />
      <circle className="fs-line is-faint" r="47" />
      <circle className="fs-line is-faint" r="22" />
    </>
  )
}

export function FaithSeal({ cite, kind }: { cite: string; kind: 'card' | 'scripture' | 'gallery' }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const o = originalOf(cite)
  if (!o) return null
  const { set, fs, circ } = band(o.text, o.lang)
  const r = R_TEXT - fs * 0.32
  const ring = `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}`
  return (
    <svg className={`fth-seal is-${kind}`} viewBox="-100 -100 200 200" aria-hidden="true" lang={o.lang === 'he' ? 'he' : 'grc'}>
      <defs>
        <path id={`${id}-r`} d={ring} />
        <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x="-120" y="-120" width="240" height="240">
          <path className="fs-wedge" d="M0 0L-36 -118L36 -118Z" fill="#fff" />
        </mask>
      </defs>
      <g className="fs-turn">
        <circle className="fs-line is-hair" r="98.5" />
        <path className="fs-line is-tick" d={TICKS} />
        <circle className="fs-line" r="95.5" />
        <circle className="fs-line" r="89" />
        <circle className="fs-line" r="76.5" />
        <circle className="fs-line is-faint" r="73.5" />
        <text className={`fs-text is-${o.lang}`} style={{ fontSize: `${fs.toFixed(2)}px` }}>
          <textPath href={`#${id}-r`} textLength={(circ * 0.99).toFixed(1)} lengthAdjust="spacing">
            {set}
          </textPath>
        </text>
        <g mask={`url(#${id}-m)`}>
          <text className={`fs-text is-lit is-${o.lang}`} style={{ fontSize: `${fs.toFixed(2)}px` }}>
            <textPath href={`#${id}-r`} textLength={(circ * 0.99).toFixed(1)} lengthAdjust="spacing">
              {set}
            </textPath>
          </text>
        </g>
      </g>
      <g className="fs-still">
        <path className="fs-line is-faint" d={COMPASS} />
        <circle className="fs-line is-faint" r="47" />
        <circle className="fs-line is-faint" r="22" />
      </g>
    </svg>
  )
}
