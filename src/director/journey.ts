/**
 * The exhibition plays from its first page to its last by itself (the artist, 2026-12-30: "a fluid seemless journey …
 * stop any un necessary gaps in the playback of each story … every title, paragraph and section should play through
 * automatically and have perfect timing on each. No exceptions").
 *
 * Read aloud, the voice leads: a page's titles and its passage are said (content/spoken.ts, audio.tell), and the next page
 * comes a breath after its last word, or once what it shows has been seen. With no voice a page holds for its reading time.
 * A chapter's last page goes on into the next chapter, and the gallery glides on work by work, to rest at its end.
 *
 * It waits while something stands over the page (`held`), while the story is paused in the Menu, while the tab is hidden,
 * while a finger or the mouse is down, while something is being typed, and some seconds after a control was last used.
 */
import { useEffect, useRef } from 'react'
import { CHAPTER_INDEX, CHAPTERS } from '../content/story'
import { readTime, saidOn, seenTime } from '../content/spoken'
import { act, hand } from '../design/hand'
import { audio } from '../audio/engine'
import { beatsOf, director, next } from './director'
import { glide, onward } from './glide'

/** Seconds. From a page's last word to the page's leaving; its words come, and the voice with them, FIRST after. */
const BREATH = 0.35
const FIRST = 0.8
/** Before a new section's title, before scripture, and before the next chapter: a longer breath. */
const REST = 0.8
const CHAPTER_REST = 0.8
/** Into a chapter: its name is said as its card lands (ChapterCard.tsx), the rest once the card has cleared. */
const NAMED = 1.55
const CLEARED = 3.5
/** Each work of the gallery. */
const WORK = 5.5
/** After a control was last used. */
const TOUCHED = 10

let used = 0
/** When a finger or the mouse went down (0: up). One whose lift the page never heard of is let go after 12 seconds. */
let down = 0
const typing = () => {
  const a = document.activeElement
  return a instanceof HTMLTextAreaElement || (a instanceof HTMLInputElement && !/^(range|checkbox|radio|button)$/.test(a.type))
}

export function useJourney(o: { on: boolean; held: boolean; to: number; beat: number; busy: boolean; paused: boolean; cards: boolean }) {
  const { on, held, to, beat, busy, paused, cards } = o
  /** Seconds the page has been on the screen with nothing over it. */
  const seen = useRef(0)
  const came = useRef(-1)
  /** When the page left by itself should have left: the next one's first word is timed from there, not from when a busy
   * phone got round to it. 0 where the visitor turned the page. */
  const left = useRef(0)

  // the page's words, said
  useEffect(() => {
    if (!on || held || paused) return audio.tell(null)
    const id = CHAPTERS[to].id
    // (a move within a chapter is no arrival, and the first page of a visit has no card)
    const arriving = busy && director.from !== to && cards && to !== 0
    const late = left.current ? (performance.now() - left.current) / 1000 : 0
    left.current = 0
    audio.tell(`${id}:${beat}`, saidOn(id, beat), arriving ? (beat ? CLEARED : NAMED) : Math.max(0.4, FIRST - late), arriving ? CLEARED : 0, (m) => act({ said: m }))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- busy only as the page comes: its end is no new page
  }, [on, held, paused, to, beat, cards])
  useEffect(() => () => audio.tell(null), [])

  useEffect(() => {
    const press = (e: Event) => {
      down = performance.now()
      if (e.target instanceof Element && e.target.closest('button, a, input, label, [data-own-keys], [role="tab"]')) used = performance.now()
    }
    const lift = () => (down = 0)
    const key = (e: Event) => e.target instanceof Element && e.target.closest('[data-own-keys], input') && (used = performance.now())
    addEventListener('pointerdown', press, { passive: true })
    addEventListener('pointerup', lift, { passive: true })
    addEventListener('pointercancel', lift, { passive: true })
    addEventListener('blur', lift)
    addEventListener('keydown', key)
    return () => {
      removeEventListener('pointerdown', press)
      removeEventListener('pointerup', lift)
      removeEventListener('pointercancel', lift)
      removeEventListener('blur', lift)
      removeEventListener('keydown', key)
    }
  }, [])

  useEffect(() => {
    if (came.current !== to * 1000 + beat) {
      came.current = to * 1000 + beat
      seen.current = 0
      used = 0
    }
    if (!on || held || paused || busy || to === 0) return
    const id = CHAPTERS[to].id
    const last = beat >= beatsOf(to) - 1
    const gallery = to === CHAPTER_INDEX.becoming && beat === 1
    // the longer breath before what comes next
    const ahead = last ? [] : saidOn(id, beat + 1)
    const rest = last ? CHAPTER_REST : ahead.length > 1 || (ahead[0] && !ahead[0].src.startsWith('narration/')) || document.querySelector(`section.chapter[data-chapter="${id}"] [data-movement="${beat + 1}"].fth-scripture`) ? REST : BREATH
    if (ahead[0]) audio.tellNext(ahead[0].src)
    else if (last && to < CHAPTERS.length - 1) audio.tellNext(saidOn(CHAPTERS[to + 1].id, 0)[0]?.src ?? '')
    let was = performance.now()
    let work = glide.index
    let since = 0
    const tick = window.setInterval(() => {
      const now = performance.now()
      // (a phone that slept, a long frame: only what was seen counts)
      const dt = Math.min(1, (now - was) / 1000)
      was = now
      if (document.hidden) return
      seen.current += dt
      const touch = Math.max(used, id === 'design' ? hand.touched : 0)
      const busyHand = (down && now - down < 12000) || typing() || (touch && now - touch < TOUCHED * 1000)
      if (gallery) {
        if (glide.index !== work) {
          work = glide.index
          since = 0
        }
        since = glide.dragging ? 0 : since + dt
        if (since >= WORK && !busyHand && now - glide.lastInput > 4000 && onward()) since = 0
        return
      }
      if (busyHand || audio.telling) return
      const told = audio.told.key === `${id}:${beat}`
      if (told ? seen.current < seenTime(id, beat) || now - audio.told.at < rest * 1000 : seen.current < readTime(id, beat)) return
      window.clearInterval(tick)
      left.current = told ? Math.max(audio.told.at + rest * 1000, now - (seen.current - seenTime(id, beat)) * 1000) : 0
      next()
    }, 100)
    return () => window.clearInterval(tick)
  }, [on, held, paused, busy, to, beat])
}
