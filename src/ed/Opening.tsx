/**
 * The edition's opening (the artist's choice, 2026-12-21: "1 · On black, gold", from the opening mockup, after "logo
 * animation isn't working still and if it is, it's to fast to notice it"): the exhibition's own curtain over the
 * edition. On black, his logo of the day drawn large in his gold (mark/Reveal.tsx, the hero's cut: 4 s, his Desktop
 * level), his name beneath, a moment's glow; then the curtain rolls up from the foot onto the paper, the home page
 * arrives under it, and the top bar's logo is drawn as the curtain's last edge leaves the bar (Edition's barDelay).
 * A tap, a click or a key goes on at once. With less motion the logo stands still a moment, then the curtain goes.
 * Played once, when the site opens on the edition; never when the visitor switches to it from the exhibition.
 */
import { useEffect, useRef, useState } from 'react'
import { CUTS, Reveal } from '../mark/Reveal'

const T = CUTS.hero.T
/** As the exhibition's curtain (App.tsx CURTAIN_HOLD): the drawing, then a breath for its light to bloom (ms). */
export const OPENING_HOLD = (T + 0.6) * 1000
/** When the drawing has ended (ms from the edition's mount): heavier work may start from here (Edition's bloomAt). */
export const OPENING_DRAWN = T * 1000 + 150

export function Opening({ motion, onArrive, onDone }: { motion: boolean; onArrive: () => void; onDone: () => void }) {
  const [play, setPlay] = useState(0)
  const [lifted, setLifted] = useState(false)
  const cb = useRef({ onArrive, onDone })
  cb.current = { onArrive, onDone }

  // drawn from the frame after the first, so the page shows at once
  useEffect(() => {
    if (!motion) return
    const id = requestAnimationFrame(() => setPlay(1))
    return () => cancelAnimationFrame(id)
  }, [motion])

  // the hold, or a tap, a click, a key
  useEffect(() => {
    if (lifted) return
    const go = () => setLifted(true)
    const id = window.setTimeout(go, motion ? OPENING_HOLD : 1200)
    addEventListener('pointerdown', go, { capture: true })
    addEventListener('keydown', go, { capture: true })
    return () => {
      window.clearTimeout(id)
      removeEventListener('pointerdown', go, { capture: true })
      removeEventListener('keydown', go, { capture: true })
    }
  }, [lifted, motion])

  // on its way: the curtain lifts (App.css .curtain: 0.15 s, then 1.2 s), the home page arriving under it
  useEffect(() => {
    if (!lifted) return
    const a = window.setTimeout(() => cb.current.onArrive(), motion ? 450 : 0)
    const b = window.setTimeout(() => cb.current.onDone(), 1600)
    return () => {
      window.clearTimeout(a)
      window.clearTimeout(b)
    }
  }, [lifted, motion])

  return (
    <div className={lifted ? 'curtain is-lifted' : 'curtain'} aria-hidden="true" style={{ ['--T' as string]: T }}>
      <Reveal className="curtain-mark" detail="Desktop" cut="hero" theme="ex" settle light={false} play={play} motion={motion} />
      <span>Niels Nielsen / BECOMING</span>
      <i className="curtain-line" />
    </div>
  )
}
