/**
 * The keepsake (the treatment, docs/research/reports/): the phrase a visitor
 * plays on the strings, theirs to keep. Once they have played four notes in
 * Chapter II, two quiet controls appear: play it back, and keep it, which
 * makes a 4:5 image: the colour portrait shown whole and untouched (never
 * enlarged past its own pixels), the phrase drawn as six strings with its
 * notes, the song it was played over, the credit and the link. Shared with
 * the system share sheet where there is one, saved as a file elsewhere.
 * Nothing leaves the browser unless the visitor shares it.
 */
import { useState, useSyncExternalStore } from 'react'
import { audio } from './audio/engine'
import { phrase } from './audio/phrase'
import { ART_BASE, ARTWORKS, SHARE_URL } from './content/story'

const W = 1080
const H = 1350

async function render(): Promise<Blob | null> {
  const notes = phrase.notes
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
  const side = Math.min(art.width, 900)
  const ax = (W - side) / 2
  const ay = 70
  g.drawImage(img, ax, ay, side, side)

  // The phrase: six strings, a mark where each note was played.
  const top = ay + side + 70
  const left = ax
  const span = side
  const gap = 14
  const end = Math.max(1, notes[notes.length - 1]?.t ?? 1)
  g.strokeStyle = 'rgba(243, 234, 216, 0.35)'
  g.lineWidth = 1
  for (let s = 0; s < 6; s++) {
    const y = top + (5 - s) * gap
    g.beginPath()
    g.moveTo(left, y)
    g.lineTo(left + span, y)
    g.stroke()
  }
  g.fillStyle = '#e7137d'
  for (const n of notes) {
    const x = left + 10 + (span - 20) * (n.t / end)
    const y = top + (5 - n.i) * gap
    g.beginPath()
    g.arc(x, y, 4.5, 0, Math.PI * 2)
    g.fill()
  }

  // The words.
  const ty = top + 5 * gap + 64
  g.fillStyle = '#f3ead8'
  g.font = "italic 700 44px 'Bodoni Moda', Georgia, serif"
  g.fillText('A phrase I played in BECOMING', left, ty)
  g.font = "500 22px 'Space Grotesk', Arial, sans-serif"
  g.globalAlpha = 0.8
  const song = phrase.song
  const [by, title] = song ? song.split(' — ') : []
  g.fillText(`${notes.length} notes${title ? `, over “${title}” by ${by}` : ''}`, left, ty + 40)
  g.globalAlpha = 0.6
  g.font = "600 16px 'Space Grotesk', Arial, sans-serif"
  g.fillText('Artwork by Niels Nielsen, shown unaltered. Music credited to its artists.', left, ty + 82)
  g.fillText(SHARE_URL.replace(/^https?:\/\//, ''), left, ty + 108)
  g.globalAlpha = 1
  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}

export function Keepsake({ visible }: { visible: boolean }) {
  const count = useSyncExternalStore(phrase.subscribe, () => phrase.notes.length)
  const [busy, setBusy] = useState(false)
  if (!visible || count < 4) return null

  const keep = async () => {
    setBusy(true)
    try {
      const blob = await render()
      if (!blob) return
      const file = new File([blob], 'becoming-my-phrase.png', { type: 'image/png' })
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
      if (nav.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'BECOMING', text: 'A phrase I played in BECOMING, by Niels Nielsen', url: SHARE_URL }).catch(() => {})
      } else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = file.name
        a.click()
        window.setTimeout(() => URL.revokeObjectURL(a.href), 4000)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="keepsake" role="group" aria-label="Your phrase">
      <span className="keepsake-count">
        Your phrase · {count} {count === 1 ? 'note' : 'notes'}
      </span>
      <button onClick={() => audio.replay(phrase.notes)}>Play it back</button>
      <button onClick={keep} disabled={busy}>
        {busy ? 'Making it…' : 'Keep it ↓'}
      </button>
    </div>
  )
}
