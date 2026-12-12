/**
 * "Your journey" (the artist, 2026-12-11: "do all 4"): a 4:5 poster made from
 * one visit, different for every visitor. The colour portrait, whole and
 * untouched at no more than its own size; the chapters as a ring of markers in
 * their own colours, those seen lit and joined in the order they were seen;
 * the notes played on the strings; the song playing; the credit and the link.
 * Made in the browser; nothing leaves it unless the visitor shares the image.
 */
import { audio } from './audio/engine'
import { phrase } from './audio/phrase'
import { ART_BASE, ARTWORKS, CHAPTERS, SHARE_URL } from './content/story'
import { SEEN_KEY } from './content/studio'

const W = 1080
const H = 1350

/** The chapters seen in this browser, in the order they were first seen. */
export function seenOrder(): number[] {
  try {
    const a = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')
    return Array.isArray(a) ? a.filter((i) => Number.isInteger(i) && i > 0 && i < CHAPTERS.length) : []
  } catch {
    return []
  }
}

const lighten = (hex: string, k = 0.45) => {
  const n = parseInt(hex.slice(1), 16)
  const mix = (v: number) => Math.round(v + (255 - v) * k)
  return `rgb(${mix(n >> 16)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`
}

async function render(): Promise<Blob | null> {
  const order = seenOrder()
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  if (!g) return null
  await document.fonts.ready
  g.fillStyle = '#0b0a09'
  g.fillRect(0, 0, W, H)

  // The work, whole and untouched, at no more than its own size.
  const art = ARTWORKS.color
  const img = new Image()
  img.src = ART_BASE + art.file
  await img.decode()
  const side = Math.min(art.width, 600)
  const ax = (W - side) / 2
  const ay = 64
  g.drawImage(img, ax, ay, side, side)

  // The chapters as a ring; the path through them, in the order seen.
  const cx = W / 2
  const cy = ay + side + 236
  const R = 150
  const all = CHAPTERS.map((_, i) => i).filter((i) => i > 0)
  const at = (i: number) => {
    const a = -Math.PI / 2 + ((all.indexOf(i) / all.length) * Math.PI * 2)
    return [cx + Math.cos(a) * R, cy + Math.sin(a) * R, a] as const
  }
  g.strokeStyle = 'rgba(242, 169, 59, 0.28)'
  g.lineWidth = 1
  for (const r of [R, R * 0.62, R + 26]) {
    g.beginPath()
    g.arc(cx, cy, r, 0, Math.PI * 2)
    g.stroke()
  }
  if (order.length > 1) {
    g.strokeStyle = 'rgba(242, 169, 59, 0.9)'
    g.lineWidth = 2
    g.beginPath()
    order.forEach((i, k) => {
      const [x, y] = at(i)
      if (k) g.lineTo(x, y)
      else g.moveTo(x, y)
    })
    g.stroke()
  }
  g.textBaseline = 'middle'
  for (const i of all) {
    const [x, y, a] = at(i)
    const lit = order.includes(i)
    const col = lighten(CHAPTERS[i].palette.accent)
    g.beginPath()
    g.arc(x, y, lit ? 9 : 6, 0, Math.PI * 2)
    if (lit) {
      g.fillStyle = col
      g.shadowColor = col
      g.shadowBlur = 18
      g.fill()
      g.shadowBlur = 0
    } else {
      g.strokeStyle = col
      g.lineWidth = 1.5
      g.stroke()
    }
    // The chapter's name outside the ring.
    const lx = cx + Math.cos(a) * (R + 44)
    const ly = cy + Math.sin(a) * (R + 44)
    g.font = "600 15px 'Space Grotesk', Arial, sans-serif"
    g.fillStyle = lit ? 'rgba(243, 234, 216, 0.92)' : 'rgba(243, 234, 216, 0.38)'
    g.textAlign = Math.abs(Math.cos(a)) < 0.2 ? 'center' : Math.cos(a) > 0 ? 'left' : 'right'
    g.fillText(CHAPTERS[i].nav.toUpperCase(), lx, ly)
  }
  g.textAlign = 'center'
  g.fillStyle = '#f2a93b'
  g.font = "400 54px 'Anton', Impact, sans-serif"
  g.fillText(`${order.length}/${all.length}`, cx, cy)

  // The words.
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  const left = 90
  const ty = cy + R + 108
  g.fillStyle = '#f3ead8'
  g.font = "italic 700 46px 'Bodoni Moda', Georgia, serif"
  g.fillText('My journey through BECOMING', left, ty)
  g.font = "500 22px 'Space Grotesk', Arial, sans-serif"
  g.globalAlpha = 0.82
  const notes = phrase.notes.length
  const minutes = Math.max(1, Math.round(performance.now() / 60000))
  const parts = [`${order.length} of ${all.length} chapters`, `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`]
  if (notes) parts.push(`${notes} ${notes === 1 ? 'note' : 'notes'} played on the strings`)
  g.fillText(parts.join(' · '), left, ty + 42)
  const src = audio.enabled ? audio.source : null
  const [by, title] = src && src.includes(' — ') ? src.split(' — ') : []
  if (title) g.fillText(`Listening to “${title}” by ${by}`, left, ty + 74)
  g.globalAlpha = 0.6
  g.font = "600 16px 'Space Grotesk', Arial, sans-serif"
  g.fillText('Artwork by Niels Nielsen, shown unaltered. Music credited to its artists.', left, ty + 116)
  g.fillText(SHARE_URL.replace(/^https?:\/\//, ''), left, ty + 142)
  g.globalAlpha = 1
  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}

/** Share with the system share sheet where there is one; otherwise save the file. */
export async function shareImage(blob: Blob, name: string, text: string) {
  const file = new File([blob], name, { type: 'image/png' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: 'BECOMING', text, url: SHARE_URL }).catch(() => {})
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file.name
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

export async function keepJourney() {
  const blob = await render()
  if (blob) await shareImage(blob, 'becoming-my-journey.png', 'My journey through BECOMING, by Niels Nielsen')
}
