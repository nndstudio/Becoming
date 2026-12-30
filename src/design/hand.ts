/**
 * The visitor's hand on Beyond the Interface, shared by its words (DesignChapter.tsx) and its world (gl/code/world.ts):
 * the words' side tells what is touched and where the words begin; the world tells what it is showing. No three.js here.
 */
import { useSyncExternalStore } from 'react'

export interface Hand {
  /** The line of "Music taught me to listen…" being shown (0 to 2). */
  lang: number
  /** The design on screen (Lexus, Mazda, Harley-Davidson). */
  brand: number
  /** The Pirates site's room (Parks, Activities, Games). */
  room: number
  /** The brand lit in a list of names. */
  name: number
  /** The tool chosen. */
  skill: string
  /** The corner being driven through. */
  turn: string
}
const state: Hand = { lang: 0, brand: 0, room: 0, name: 0, skill: '', turn: '' }
const subs = new Set<() => void>()

export const hand = {
  state,
  /** Phones: where the words of this beat begin (share of the screen's height); the pictures end there. */
  top: 0.56,
  /** performance.now() of the last touch in this beat, 0 if none. */
  touched: 0,
  down: false,
  /** Where the circuit's miles are written, each frame. */
  miles: null as HTMLElement | null,
}
export function show(patch: Partial<Hand>) {
  let changed = false
  for (const k of Object.keys(patch) as (keyof Hand)[]) if (state[k] !== patch[k]) changed = Object.assign(state, { [k]: patch[k] }) && true
  if (changed) subs.forEach((f) => f())
}
export function useHand<K extends keyof Hand>(k: K): Hand[K] {
  return useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state[k])
}

/** What the hand does, told to the world: a tap, a press (on, then off), a drag sideways (px), or a thing chosen by name;
 * `said`: what the voice is saying (content/spoken.ts), which lights as it is said. */
export type Act = { tap: true } | { press: boolean } | { drag: number } | { room: number } | { name: number } | { skill: string } | { words: true } | { said: Partial<Hand> }
const acts = new Set<(a: Act) => void>()
export const onAct = (f: (a: Act) => void) => (acts.add(f), () => void acts.delete(f))
export function act(a: Act) {
  if (!('words' in a || 'said' in a)) hand.touched = performance.now()
  acts.forEach((f) => f(a))
}
