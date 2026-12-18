/**
 * His words in the room (approved mockup, 2026-12-18): one phrase on each out-breath, each letter gathering out of a
 * soft glow and going back into it. The glow is each letter's own text-shadow: no filters, since an animated filter
 * on every letter stalls phones. Calm motion: the letters only brighten and fade. The letters are hidden from screen
 * readers, which hear each phrase whole from a quiet live region instead.
 */
import { ROOM_LINES } from '../content/meditation'
import { RM, SAY, ease } from './session'

/** Seconds over which a phrase goes back into its glow. */
const OUT = 2.6

export class RoomWords {
  private shown = -1
  private spans: HTMLSpanElement[] = []

  /** el: where the letters are drawn; said: the phrase as plain text, for screen readers. */
  constructor(
    private el: HTMLElement,
    private said: HTMLElement,
  ) {}

  draw(t: number, entered: boolean) {
    let k = -1
    if (entered) {
      for (let i = SAY.length - 1; i >= 0; i--) {
        if (t >= SAY[i].at - 0.01 && t < SAY[i].at + SAY[i].hold + OUT) {
          k = i
          break
        }
      }
    }
    const s = k < 0 ? null : SAY[k]
    if (k !== this.shown) {
      this.shown = k
      this.spans = []
      const letters = document.createDocumentFragment()
      if (s) {
        for (const ch of ROOM_LINES[s.line]) {
          const e = document.createElement('span')
          e.textContent = ch
          letters.append(e)
          this.spans.push(e)
        }
      }
      this.el.replaceChildren(letters)
      this.said.textContent = s ? ROOM_LINES[s.line] : ''
    }
    if (!s) return
    const out = ease((t - (s.at + s.hold)) / OUT)
    this.spans.forEach((e, i) => {
      const inn = ease((t - s.at - i * 0.045) / 1.7)
      const a = inn * (1 - out) * s.level
      // calm motion: the letter only brightens; otherwise it gathers out of a wide glow and goes back into one
      const soft = RM ? 0 : Math.max(1 - inn, out)
      const glowA = Math.min(1, a * 0.22 + (RM ? 0 : soft * Math.min(1, inn * 1.6) * (1 - out * 0.4) * s.level * 0.75))
      e.style.color = `rgba(243,233,214,${(a * (1 - soft * 0.85)).toFixed(3)})`
      e.style.textShadow = `0 0 ${(6 + soft * 16).toFixed(1)}px rgba(255,226,178,${glowA.toFixed(3)})`
    })
  }
}
