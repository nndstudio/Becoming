/**
 * The approved boards' frames, fitted to the screen (2026-12-19): the desktop board is 1440 × 900, the phone board
 * 390 × 844. Everything is placed in board pixels and scaled by u, the board pixel in CSS pixels; what the screen has
 * over the board's shape (ox, oy) goes to the left, the middle or the right of each part, as the part is anchored.
 */
export interface Frame {
  phone: boolean
  /** CSS pixels per board pixel. */
  u: number
  W: number
  H: number
  /** The screen's width and height beyond the board's, in CSS pixels (negative where the screen is shorter). */
  ox: number
  oy: number
  /** The board's own size. */
  bw: number
  bh: number
}

/**
 * The frame for the screen now. A phone's story is scaled by its width (it scrolls); the phone's home, which must hold
 * on one screen, also by its height, against a board of 780 rather than 844 (Safari's bars leave 664 to 750 px of an
 * iPhone's height): what remains is made up by the parts' anchors and the wheel making room (Edition.tsx).
 */
export function measure(kind: 'home' | 'story' = 'story'): Frame {
  const W = document.documentElement.clientWidth || innerWidth
  const H = innerHeight
  const phone = W < 700 || W / H < 0.8
  if (phone) {
    const u = kind === 'home' ? Math.min(W / 390, H / 780) : W < 600 ? W / 390 : Math.min(W / 390, H / 844)
    return { phone, u, W, H, ox: W - 390 * u, oy: H - 844 * u, bw: 390, bh: 844 }
  }
  const u = Math.min(W / 1440, H / 900)
  return { phone, u, W, H, ox: W - 1440 * u, oy: H - 900 * u, bw: 1440, bh: 900 }
}

export type AX = 'l' | 'c' | 'r'
export type AY = 't' | 'm' | 'b'

/** A board x in CSS pixels, anchored to the left, the centre or the right (phones are always centred). */
export const X = (F: Frame, x: number, a: AX = 'l') => x * F.u + (F.phone || a === 'c' ? F.ox / 2 : a === 'r' ? F.ox : 0)
/** A board y in CSS pixels, anchored to the top, the middle or the foot. */
export const Y = (F: Frame, y: number, a: AY = 't') => y * F.u + (a === 'm' ? F.oy / 2 : a === 'b' ? F.oy : 0)

/**
 * Where a picture of iw × ih lies in a box of w × h as `img` draws it (its object-fit, cover or fill, and its
 * object-position), in CSS pixels from the box's top left.
 */
export function drawn(img: HTMLImageElement, iw: number, ih: number, w: number, h: number) {
  const cs = getComputedStyle(img)
  if (cs.objectFit !== 'cover' || !iw || !ih) return { x: 0, y: 0, w, h }
  const k = Math.max(w / iw, h / ih)
  const dw = iw * k
  const dh = ih * k
  const off = (v: string, room: number) => (v.endsWith('%') ? (parseFloat(v) / 100) * room : parseFloat(v) || 0)
  const [px = '50%', py = '50%'] = cs.objectPosition.split(' ')
  return { x: off(px, w - dw), y: off(py, h - dh), w: dw, h: dh }
}
