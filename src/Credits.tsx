/**
 * The closing credits (the treatment, docs/research/reports/): the film ends
 * by saying where every frame came from. The artist's own works and words;
 * the music, credited to Niels Nielsen with any co-artists (never Kazukii:
 * that line lives only in the DJ player), and guest artists' tracks to them; what is designed in code; the
 * stock photographs and footage with their licences; any motion generated
 * from the artist's own files, with the date it was made (no service is
 * named); the typefaces. Built
 * from the manifests, so it cannot drift from what the site actually shows.
 *
 * A modal dialog over the string: the roll moves slowly upward, holds while
 * hovered or focused, and is a plain scrolling list with reduced motion.
 */
import { NNDESIGN_URL } from './content/design'
import { StudioLogo } from './StudioLogo'
import { Arrow } from './Arrow'
import { useEffect, useRef } from 'react'
import { ARTWORKS, type ArtworkId } from './content/story'
import { COLLECTION } from './content/collection'
import { ENVIRONMENTS, SCENES, TRACKS } from './content/manifest'
import { LIFE_CREDIT_LINES } from './content/chapter-06'
import { MOTION } from './content/motion'
import { DUET, VOICE } from './content/recordings'

const generated = (Object.entries(MOTION) as [ArtworkId, { status: string; made?: string }][]).filter(([, m]) => m?.status === 'ready')
const footage = ENVIRONMENTS.filter((e) => e.video.status === 'ready' && e.video.credit)

export function Credits({ onClose, motion }: { onClose: () => void; motion: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    const back = document.activeElement as HTMLElement | null
    d.showModal()
    return () => back?.focus()
  }, [])

  return (
    <dialog ref={ref} className={`credits${motion ? ' is-rolling' : ''}`} aria-label="Credits" onClose={onClose} onCancel={onClose}>
      <button className="credits-close" onClick={onClose}>
        Close
      </button>
      <div className="credits-window">
        <div className="credits-roll">
          <p className="credits-title">BECOMING</p>
          <p className="credits-sub">An interactive autobiography by Niels Nielsen</p>

          <h3>Story and artwork</h3>
          <p>Niels Nielsen</p>
          <p className="credits-note">
            Every work shown is the artist’s own, from his files and nnart.co, except where noted. Each comes alive from its own pixels; the originals are never altered.
          </p>
          {Object.values(COLLECTION)
            .filter((w) => 'signed' in w && w.signed)
            .map((w) => (
              <p key={w.id} className="credits-note">
                {w.alt.split(',')[0]}: signed {'signed' in w ? w.signed : ''}, shown with permission.
              </p>
            ))}
          <StudioLogo className="is-credits" />

          <h3>Music</h3>
          {TRACKS.map((t) => (
            <p key={t.title}>
              <em>{t.title}</em> · {t.artist}
              {t.credit && <span className="credits-note"> · {t.credit}</span>}
            </p>
          ))}
          <p className="credits-note">One programme that never stops. The strings you play are tuned to the song playing.</p>
          {DUET.length > 0 && <p>His guitar’s answers · Niels Nielsen</p>}
          {Object.keys(VOICE).length > 0 && <p>The voice · Niels Nielsen</p>}

          {generated.length > 0 && (
            <>
              <h3>Generated motion, from the artist’s own files</h3>
              {generated.map(([id, m]) => (
                <p key={id}>
                  {ARTWORKS[id]?.alt ?? id}
                  {m.made ? <span className="credits-note"> · {m.made}</span> : null}
                </p>
              ))}
            </>
          )}

          <h3>Design</h3>
          <p>
            Niels Nielsen · his professional work:{' '}
            <a href={NNDESIGN_URL} target="_blank" rel="noopener noreferrer">
              NNdesign.co <Arrow />
            </a>
          </p>
          <p className="credits-note">Beyond the Interface names organizations from his career; their links lead to their current websites, which may have evolved since his involvement.</p>

          <h3>Designed in code</h3>
          <p>Chapter II’s world: six strings of light, the field of strings, the dust</p>
          <p>Beyond the Interface: its world of code, drawing his own designs and answering your hand, and an original design system made to show the craft (not a client’s)</p>
          <p>The opening, the House of Light: sacred geometry, water and light, with his works as its windows, drawn live in the browser</p>
          <p>Environmental sound and the strings’ voice, synthesised in the browser</p>
          <p>The works’ melodies, read from where the light sits in each work, played in the song’s key</p>
          <p>Chapter II’s light, which follows the hour where you are</p>
          <p>The watercolour studio, its paints read from the artist’s works</p>
          <p className="credits-note">Staged and designed; never footage of the artist’s life.</p>

          <h3>Footage</h3>
          {footage.map((e) => (
            <p key={e.id}>{e.video.credit}</p>
          ))}
          {SCENES.life.video.status === 'ready' && SCENES.life.video.credit ? <p>{SCENES.life.video.credit}</p> : null}
          <p className="credits-note">Atmospheric stock, chosen by the artist; never presented as his own footage.</p>

          <h3>Photographs</h3>
          <p>Sedona at golden hour; a studio at night, a white boxer and an open Bible, in The Life I Am Still Becoming</p>
          <p className="credits-note">{LIFE_CREDIT_LINES[1]}</p>

          <h3>Typefaces</h3>
          <p>Archivo Black · Anton · Bodoni Moda · Space Grotesk · Frank Ruhl Libre · EB Garamond</p>
          <p className="credits-note">SIL Open Font License 1.1</p>
          <p>Chipno by Attract Studio</p>
          <p className="credits-note">Licensed through Envato Elements</p>

          <p className="credits-end">Still becoming.</p>
        </div>
      </div>
    </dialog>
  )
}
