export const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const sm = (x: number) => {
  const v = cl(x)
  return v * v * (3 - 2 * v)
}
export type Pt2 = [number, number]
/** His NN Design emblem as drawn: its outlines (holes marked), w × h. */
export interface Emblem {
  w: number
  h: number
  c: { p: Pt2[]; hole: boolean }[]
}
/** An element from its HTML, put in `host`. */
export function el<T extends HTMLElement = HTMLElement>(html: string, host?: HTMLElement): T {
  const t = document.createElement('template')
  t.innerHTML = html.trim()
  const e = t.content.firstElementChild as T
  host?.append(e)
  return e
}
