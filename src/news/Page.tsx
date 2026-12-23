/**
 * The newsletter's own page (the approved boards, 2026-12-23), from either Menu and from the end of the exhibition on a
 * phone: a modal dialog over whatever was open, on black in the exhibition and on his antique paper in the edition. Close
 * and Escape leave it, and the focus goes back to where it was. Never opened by the site itself: it is not a pop-up.
 */
import { useLayoutEffect, useRef } from 'react'
import { NEWS } from '../content/newsletter'
import { inputHold } from '../director/input'
import { Mark } from '../mark/Mark'
import { SignUp } from './SignUp'

export function NewsletterPage({ edition, motion, onClose }: { edition: boolean; motion: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    const back = document.activeElement as HTMLElement | null
    const held = inputHold.on
    inputHold.on = true // the film behind takes no swipe and no key
    el.showModal()
    // with a mouse the line is ready to write on; on a phone the keyboard waits to be asked for
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) el.querySelector<HTMLInputElement>('.nl-field input')?.focus()
    return () => {
      inputHold.on = held
      el.close()
      back?.focus?.({ preventScroll: true })
    }
  }, [])
  // the keyboard of a phone may still push the page up: it is laid by what is seen
  useLayoutEffect(() => {
    const v = window.visualViewport
    const el = ref.current
    if (!v || !el) return
    const on = () => el.style.setProperty('--seen-top', v.scale > 1.01 ? '0px' : `${Math.round(v.offsetTop)}px`)
    on()
    v.addEventListener('scroll', on)
    v.addEventListener('resize', on)
    return () => {
      v.removeEventListener('scroll', on)
      v.removeEventListener('resize', on)
    }
  }, [])
  return (
    <dialog ref={ref} className={`nlp ${edition ? 'edm is-paper' : 'is-dark'}`} aria-label={NEWS.name} data-own-keys="" data-own-scroll="" onCancel={(e) => (e.preventDefault(), onClose())}>
      <div className="nlp-in">
        <span className="nlp-mark" aria-hidden="true">
          <Mark detail="Mobile" white={!edition} glow={edition} />
        </span>
        <SignUp place="page" paper={edition} edition={edition} motion={motion} />
        <button className="nlp-close" onClick={onClose}>
          {NEWS.close}
        </button>
      </div>
    </dialog>
  )
}
