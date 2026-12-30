/**
 * Beyond the Interface's world in the exhibition (his words, 2026-12-24: "even more intense visuals and intense UXUI
 * elements and experience"; the moving mockup approved the same day). One page of code, thousands of characters, is in
 * turn six strings, his screens, his works, his emblem and the brands' names; between them a circuit to drive, his
 * Pirates of the Caribbean site standing in depth, and a tunnel of his Mazda kiosk's rings. What it shows at each beat
 * is `view` in content/design.ts; what the visitor's hand does comes through design/hand.ts.
 */
import { gsap } from 'gsap'
import * as T from 'three'
import { CHAPTER_III, type Pic } from '../../content/design'
import { SNIP, WALL } from '../../content/craft'
import { hand, onAct, show as tell } from '../../design/hand'
import { giveInTurn } from '../picture'
import { stage } from '../store'
import { GATES, PICTURES, PIRATES, type PictureName } from './pictures'
import { circuit, D, emblem, emblemPicture, gates, pirates, type Layer } from './things'
import { atlas, tiles } from './tiles'

/** Where the words stand: beside the world, at its foot, or all over it (computers; on phones always at the foot). */
export type Lay = 'side' | 'foot' | 'full'
export interface World {
  group: T.Group
  /** Show a view. */
  go: (view: string, lay: Lay) => void
  /** Hold these views' pictures, and let go of the others'. */
  keep: (views: string[]) => void
  size: (w: number, h: number) => void
  frame: (dt: number, camera: T.PerspectiveCamera, held: boolean) => void
  /** The chapter is left: nothing plays, no picture is held. */
  rest: () => void
}

const BRANDS: Pic[] = ['lexus', 'mazda', 'harley']
const LANGS: Pic[] = ['mark', 'colour', 'lexus']
const ROOMS = [['parks', 'bgParks'], ['acts', 'bgActs'], ['games', 'bgGames']] as const
/** The brands whose screens are his own to show, in the list of names. */
const SCREENS: Record<string, Pic> = { Lexus: 'lexus', Mazda: 'mazda', 'Harley-Davidson': 'harley' }
/** The tools that take their turn by themselves, until the visitor chooses. */
const TOOLS = ['React.js', 'GSAP', 'WordPress', 'After Effects', 'Cinema 4D']

const split = (view: string) => {
  const i = view.indexOf(':')
  return i < 0 ? ([view, ''] as const) : ([view.slice(0, i), view.slice(i + 1)] as const)
}
const namesOf = (group: string) => CHAPTER_III.brandMoments[group] ?? []
/** The pictures a view needs. */
function needs(view: string): PictureName[] {
  const [kind, of] = split(view)
  const list: Record<string, string[]> = {
    langs: LANGS, drive: ['road'], brands: BRANDS, world: PIRATES, rooms: PIRATES, human: ['aps', 'ink'], one: ['harley', 'kiosk', 'aps', 'mazda', 'lexus', 'nirvana'], beyond: GATES, flight: GATES,
    pic: [of], flow: of.split(','), names: namesOf(of).map((n) => SCREENS[n] ?? 'mark'),
  }
  return (list[kind] ?? []).filter((n) => n !== 'mark') as PictureName[]
}

export async function createWorld(R: T.WebGLRenderer, calm: boolean): Promise<World> {
  await Promise.all([document.fonts.load('40px Anton'), document.fonts.ready]).catch(() => {})
  const wake = () => {
    stage.awakeUntil = Math.max(stage.awakeUntil, performance.now() + 1500)
    stage.invalidate()
  }

  // ---- pictures: only those of the beats at hand are on the graphics chip
  const clear = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)
  clear.needsUpdate = true
  const held = new Map<PictureName, T.Texture | null>()
  let wanted = new Set<PictureName>()
  let pending: { n: PictureName; f: () => void } | null = null
  const pic = (n: PictureName) => held.get(n) ?? clear
  const load = (n: PictureName, tries = 0) => {
    held.set(n, null)
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (!held.has(n) || held.get(n)) return // let go of while it came
      const most = innerWidth < innerHeight ? 1500 : 1920
      const k = Math.min(1, most / Math.max(img.naturalWidth, img.naturalHeight))
      let t: T.Texture
      if (k < 1) {
        const c = document.createElement('canvas')
        c.width = Math.round(img.naturalWidth * k)
        c.height = Math.round(img.naturalHeight * k)
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
        t = new T.CanvasTexture(c)
      } else t = new T.Texture(img)
      t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy())
      t.needsUpdate = true
      held.set(n, t)
      giveInTurn(R, t)
      dress()
      if (pending?.n === n) {
        const { f } = pending
        pending = null
        f()
      }
      wake()
    }
    img.onerror = () => {
      if (held.has(n) && !held.get(n)) window.setTimeout(() => held.has(n) && !held.get(n) && load(n, tries + 1), [500, 1500, 4000][tries] ?? 15000)
    }
    img.src = PICTURES[n]
  }
  const trim = () => {
    held.forEach((t, n) => {
      if (wanted.has(n) || (t && (U.uA.value === t || U.uB.value === t))) return
      held.delete(n)
      t?.dispose()
    })
    dress()
  }
  const has = (l: readonly PictureName[]) => l.every((n) => held.get(n))

  // ---- everything in the world
  const AT = atlas()
  const Q = tiles(AT)
  const U = Q.U
  const EM = emblem(R)
  const CI = circuit(AT, innerWidth < innerHeight)
  const PI = pirates(pic)
  const GA = gates(pic)
  const markPic = emblemPicture()
  const eye = new T.Group()
  eye.add(CI.sky)
  const group = new T.Group()
  group.add(Q.mesh, EM.g, EM.key, EM.rim, EM.floor, ...EM.ghosts, CI.g, eye, PI.g, GA.g)
  U.uA.value = U.uB.value = markPic
  function dress() {
    PI.dress()
    GA.dress()
    CI.S.m.value = pic('road')
    if (pir.from === pir.room) PI.U.a.value = PI.U.b.value = pic(ROOMS[pir.room][1])
  }

  // ---- the names, set in Anton and drawn by the code
  const typed = new Map<string, T.CanvasTexture>()
  const typeOf = (name: string) => {
    const old = typed.get(name)
    if (old) return old
    const lines = name === 'BECOMING' ? [name] : name.toUpperCase().replace('-', '- ').split(' ')
    const c = document.createElement('canvas')
    const g = c.getContext('2d')!
    const font = (px: number) => (g.font = `${px}px Anton, Impact, sans-serif`)
    font(200)
    const wide = Math.max(...lines.map((l) => g.measureText(l).width))
    const px = Math.min(420, (200 * 960) / wide)
    c.width = Math.ceil((wide * px) / 200) + 24
    c.height = Math.ceil(lines.length * px * 1.08 + 24)
    font(px)
    g.fillStyle = '#000'
    g.fillRect(0, 0, c.width, c.height)
    const gold = g.createLinearGradient(0, 0, 0, c.height)
    gold.addColorStop(0, '#ffeeb8')
    gold.addColorStop(1, '#dcb35c')
    g.fillStyle = gold
    g.textBaseline = 'middle'
    lines.forEach((l, i) => g.fillText(l, 12, 12 + px * 1.08 * (i + 0.52)))
    g.globalCompositeOperation = 'multiply'
    g.fillStyle = '#8a6a30'
    g.font = '700 17px ui-monospace, Menlo, Consolas, monospace'
    const code = WALL.split('\n')
    for (let y = 0; y * 20 < c.height; y++) g.fillText((code[y % code.length].trim() + '  ').repeat(8), 0, y * 20 + 10)
    const t = new T.CanvasTexture(c)
    typed.set(name, t)
    if (typed.size > 9)
      for (const [k, v] of typed)
        if (v !== U.uA.value && v !== U.uB.value && v !== t) {
          typed.delete(k)
          v.dispose()
          break
        }
    return t
  }

  // ---- what moves
  let W = 1
  const H = 10
  let tall = false
  let view = ''
  let lay: Lay = 'side'
  let T0 = 0
  const cam = { z: 0, roll: 0 }
  const mark = { o: 0, s: 5, x: 0, y: 0, z: 0, ry: 0, wire: 0, spin: 0.35, ax: 0, gh: 0, v: 0 }
  const pir = { o: 0, panel: 0, turn: 1, room: 0, from: 0, em: 0, totem: 1, ready: 0, light: 1 }
  const drive = { o: 0, t: CI.marks[0].at - 0.015, v: 1, hold: 0 }
  const gate = { o: 0, z: 0, d: 0, ready: 0, fly: 0 }
  let tl = gsap.timeline()
  const to = (o: object, v: gsap.TweenVars) => gsap.to(o, calm ? { ...v, duration: 0, delay: 0 } : v)

  // Things that take their turn by themselves: they wait while the visitor holds the story.
  let queue: { in: number; f: () => void }[] = []
  const later = (s: number, f: () => void) => void (calm || queue.push({ in: s, f }))

  // ---- where a picture stands, and what of it is seen
  interface Place { w: number; h: number; x?: number; y?: number; fx?: number; fy?: number; fade?: [number, number]; foot?: [number, number]; as?: number }
  /** Phones: the middle and the height of the room above the words, in the world's measure. */
  const above = () => ({ y: (0.5 - (0.085 + hand.top) / 2) * H, h: (hand.top - 0.1) * H })
  /** Computers, beside the words: which side of his picture shows. */
  const SIDE: Record<string, Place> = {
    lexus: { w: 0.8, h: 1, x: 0.14, fx: 0.62, fy: 0.5 }, mazda: { w: 0.8, h: 1, x: 0.14, fx: 0.62 }, harley: { w: 0.8, h: 1, x: 0.14, fx: 0.8 }, kiosk: { w: 0.8, h: 1, x: 0.16, fx: 0.5 },
    aps: { w: 0.54, h: 1, x: 0.24, fy: 0.32, fade: [0.035, 0.06] }, colour: { w: 0.74, h: 1, x: 0.16, fy: 0.42 }, ink: { w: 0.8, h: 1, x: 0.14, fx: 0.08, fade: [-0.01, 0.16] }, nirvana: { w: 0.8, h: 1, x: 0.13, fy: 0.2 },
  }
  /** Computers, over the words at the foot. */
  const FOOT: Record<string, Partial<Place>> = { lexus: { fx: 0.06 }, mazda: { fy: 0.3 }, harley: { fy: 0.06 } }
  /** Phones: the middle of each. */
  const TALL: Record<string, [number, number]> = { lexus: [0.58, 1], mazda: [0.6, 0], harley: [0.84, 0], kiosk: [0.5, 0.5], aps: [0.5, 0.3], colour: [0.6, 0.45], ink: [0.1, 0.5], nirvana: [0.5, 0.12] }

  const aspectOf = (t: T.Texture) => {
    const i = t.image as { width: number; height: number }
    return i.width / i.height
  }
  /** What the page of code is drawing: a picture, the emblem, a name, or nothing (code alone). */
  type Shown = { pic: Pic } | { name: string } | null
  let now: Shown = { pic: 'mark' }
  function layout(s: Shown): [T.Texture, Place] {
    if (!s) return [clear, { w: 0, h: 0 }]
    const big = (t: T.Texture, most: number, as = 1): [T.Texture, Place] => {
      const ratio = aspectOf(t)
      const box = tall ? { x: 0, w: 0.93 * W, ...above() } : { x: 0.235 * W, y: view === 'craft' ? 0.1 * H : 0, w: 0.47 * W, h: most * H }
      const w = Math.min(box.w, box.h * ratio)
      return [t, { w: w / W, h: w / ratio / H, x: box.x / W, y: box.y / H, as }]
    }
    if ('name' in s) return big(typeOf(s.name), 0.62, 0)
    if (s.pic === 'mark') return big(markPic, view === 'craft' ? 0.68 : 0.86)
    const t = pic(s.pic as PictureName)
    if (tall) {
      const low = 0.5 - hand.top - 0.06
      const [fx, fy] = TALL[s.pic]
      return [t, { w: 1, h: 0.53 - low, y: (0.53 + low) / 2, fx, fy, foot: [0.5 - hand.top + 0.05, 0.09] }]
    }
    if (lay === 'foot' && FOOT[s.pic]) return [t, { w: 1, h: 0.72, y: 0.16, foot: view === 'langs' ? [-0.05, 0.09] : [-0.1, 0.1], ...FOOT[s.pic] }]
    const o = SIDE[s.pic]
    return [t, { fade: lay === 'foot' ? [-0.09, 0.2] : [0.015, 0.13], ...o, ...(lay === 'foot' && s.pic === 'aps' ? { w: 0.48, x: 0.27, fade: [0.085, 0.05] } : {}) }]
  }
  function place(which: 'A' | 'B', s: Shown) {
    const [t, o] = layout(s)
    const w = o.w * W * 1.0001
    const h = o.h * H
    const a = w / Math.max(h, 1e-4)
    const ia = o.as || !s || 'name' in s ? a : aspectOf(t)
    const ww = ia > a ? a / ia : 1
    const wh = ia > a ? 1 : ia / Math.max(a, 1e-4)
    U[`u${which}`].value = t
    U[`uR${which}`].value.set((o.x ?? 0) * W, (o.y ?? 0) * H, w, h)
    U[`uW${which}`].value.set((1 - ww) * (o.fx ?? 0.5), (1 - wh) * (o.fy ?? 0.5), ww, wh)
    U[`uD${which}`].value.set(o.fade ? o.fade[0] * W : -9, o.fade ? o.fade[1] * W : 0, o.foot ? o.foot[0] * H : -9, o.foot ? o.foot[1] * H : 0)
    U[`uAs${which}`].value = o.as ?? 0
  }
  let morph: gsap.core.Tween | null = null
  /** Turn the page into this, character by character. */
  function put(s: Shown, time = 1.7, boom = 0.9) {
    if (s && 'pic' in s && s.pic !== 'mark' && !held.get(s.pic as PictureName)) {
      pending = { n: s.pic as PictureName, f: () => put(s, time, boom) }
      return
    }
    pending = null
    const was = now
    if (morph && U.uM.value > 0.5) place('A', was)
    morph?.kill()
    U.uM.value = 0
    now = s
    if (calm || U.uP.value < 0.08) {
      place('A', s)
      place('B', s)
      wake()
      return
    }
    place('B', s)
    U.uBoom.value = boom
    morph = gsap.to(U.uM, { value: 1, duration: time, ease: 'power1.inOut', onComplete: () => {
      morph = null
      place('A', now)
      U.uM.value = 0
      trim()
    } })
  }
  const form = (v: number, d: number, ease = 'power2.out') => to(U.uP, { value: v, duration: d, ease })
  const amb = (v: number, d = 1) => to(U.uAmb, { value: v, duration: d })
  const strings = (v: number, d = 1.6) => to(U.uStr, { value: v, duration: d, ease: 'power2.inOut' })

  const home = () => {
    if (tall) {
      const a = above()
      // a short phone has no room above his title: the emblem stands beside it
      if (view === 'title' && hand.top < 0.27) return { x: 0.3 * W, y: 0.24 * H, s: Math.min(W * 0.36, H * 0.24) }
      const s = view === 'craft' ? Math.min(W * 0.7, a.h * 0.86) : Math.min(W * 0.82, a.h * 0.9)
      return { x: 0, y: a.y, s }
    }
    return view === 'craft' ? { x: 0.25 * W, y: 0.1 * H, s: Math.min(5.7, W * 0.34) } : { x: 0.24 * W, y: 0, s: Math.min(8.2, W * 0.44) }
  }

  // ---- the scenes that take their turn
  function lang(k: number, said = false) {
    tell({ lang: k })
    if (k === 0) strings(1, 1.8)
    else {
      put({ pic: LANGS[k] }, 1.7, 0.8)
      strings(0, 1.5)
    }
    queue = []
    if (!said) later(k ? 4.4 : 3.6, () => lang((k + 1) % 3))
  }
  function brand(k: number) {
    tell({ brand: k })
    put({ pic: BRANDS[k] }, 1.5, 1.1)
    queue = []
    later(4.1, () => brand((k + 1) % 3))
  }
  /** `said`: as the voice says it. Names go by faster than a picture can settle: the picture stands until it has. */
  let shown = 0
  function name(group: string, k: number, own = false, said = false) {
    const l = namesOf(group)
    tell({ name: k })
    if (said) {
      queue = []
      if (performance.now() - shown < 1500) return
    }
    shown = performance.now()
    const n = l[k]
    put(SCREENS[n] ? { pic: SCREENS[n] } : { name: n }, 1.05, 0.55)
    queue = []
    if (!own && !said) later(1.7, () => name(group, (k + 1) % l.length))
  }
  function room(k: number) {
    k = (k + 3) % 3
    if (k === pir.room) return
    gsap.killTweensOf([pir, PI.U.x], 'turn,value')
    pir.from = pir.room
    pir.room = k
    tell({ room: k })
    PI.U.a.value = pic(ROOMS[pir.from][1])
    PI.U.b.value = pic(ROOMS[k][1])
    PI.U.x.value = 0
    pir.turn = 0
    to(PI.U.sea, { value: k ? 0 : 1, duration: 1 })
    to(pir, { turn: 1, duration: 1.3, ease: 'power3.inOut' })
    to(PI.U.x, { value: 1, duration: 1.3, ease: 'power1.inOut', onComplete: () => {
      PI.U.a.value = pic(ROOMS[pir.room][1])
      PI.U.x.value = 0
      pir.from = pir.room
    } })
    wake()
  }
  let face = false
  function behind(on: boolean) {
    if (on === face) return
    face = on
    put({ pic: on ? 'ink' : 'aps' }, 1.25, 0.75)
  }
  let written = WALL
  const write = (t: string) => {
    if (t !== written) Q.write((written = t))
  }
  function craft(n: string) {
    tell({ skill: n })
    const three = n === 'Cinema 4D'
    const ae = n === 'After Effects'
    if (!three && !ae) write((SNIP[n] + '\n').repeat(3))
    put({ pic: 'mark' }, 0.9, n === 'GSAP' ? 1.5 : 0.5)
    to(U.uFade, { value: three || ae ? 0.1 : 1, duration: 0.8 })
    to(mark, { ...home(), z: 0, wire: three ? 1 : 0, ax: three ? 1 : 0, gh: ae ? 1 : 0, o: ae ? 1 : three ? 0.16 : 0, spin: three ? 0.5 : ae ? 0 : 0.35, duration: 0.9, ease: 'power2.out' })
    to(EM.floorMat, { opacity: three ? 0.5 : 0, duration: 0.8 })
  }

  /** What a view leaves of the one before it. */
  function clearFor(kind: string) {
    tl.kill()
    queue = []
    pending = null
    gsap.killTweensOf([mark, pir, drive, gate, cam, U.uP, U.uAmb, U.uStr, U.uFade, U.uRel, EM.floorMat])
    to(mark, { o: 0, wire: 0, ax: 0, gh: 0, duration: 0.5 })
    to(EM.floorMat, { opacity: 0, duration: 0.4 })
    if (kind !== 'world' && kind !== 'rooms') to(pir, { o: 0, em: 0, duration: 0.6 })
    if (kind !== 'drive') to(drive, { o: 0, hold: 0, duration: 0.6 })
    if (kind !== 'beyond' && kind !== 'flight') to(gate, { o: 0, d: 0, duration: 0.5 })
    gate.fly = 0
    to(cam, { z: 0, roll: 0, duration: 0.8 })
    if (kind !== 'langs' && kind !== 'strings') strings(0, 0.9)
    to(U.uRel, { value: 0, duration: 0.5 })
    to(U.uFade, { value: 1, duration: 0.5 })
    if (kind !== 'craft') write(WALL)
    tell({ turn: '' })
    face = false
    tl = gsap.timeline()
  }
  const finish = () => {
    if (!calm) return
    tl.progress(1)
    wake()
  }
  const flow = (l: Shown[], every: number, first = 0) => {
    if (calm) return put(l[l.length - 1])
    l.forEach((s, i) => (i || first ? later(first + every * i, () => put(s, 1.5, 0.8)) : put(s, 1.5, 0.8)))
  }

  const GO: Record<string, (of: string) => void> = {
    title() {
      amb(0.3)
      put({ pic: 'mark' }, 1.6, 1.3)
      form(1, 3.1, 'power2.inOut')
      Object.assign(mark, home(), { ry: -2.2, z: -4 })
      tl.to(mark, { o: 1, z: 0, duration: 1.6, ease: 'power2.out' }, 2.1).to(mark, { ry: 0, duration: 2.4, ease: 'power3.out' }, 2.1).to(U.uFade, { value: 0.5, duration: 1.4 }, 2.5)
    },
    mark() {
      amb(0.12)
      put({ pic: 'mark' }, 1.4)
      form(1, 1.6)
      Object.assign(mark, home(), { ry: -1.6, z: -3 })
      tl.to(mark, { o: 1, z: 0, duration: 1.4, ease: 'power2.out' }, 0.7).to(mark, { ry: 0, duration: 2, ease: 'power3.out' }, 0.7).to(U.uFade, { value: 0.45, duration: 1.2 }, 1)
    },
    langs() {
      amb(0.12)
      form(1, 1.4)
      lang(0)
    },
    strings() {
      amb(0.12)
      form(1, 1.4)
      strings(1, 1.8)
    },
    loose() {
      amb(0.6)
      form(0.5, 2.6, 'power2.inOut')
    },
    wall() {
      amb(0.5)
      put(null, 1.6, 0.7)
      form(1, 2)
    },
    drive() {
      amb(0, 0.8)
      form(0, 1.5, 'power2.in')
      if (drive.o < 0.02) drive.t = CI.marks[0].at - 0.015
      tl.to(drive, { o: 1, duration: 1.2 }, 0.5).fromTo(drive, { v: 2.4 }, { v: 1, duration: 3, ease: 'power2.out' }, 0.5)
    },
    brands() {
      amb(0.16)
      form(1, 2.2)
      brand(0)
    },
    world() {
      amb(0.1)
      const here = pir.o > 0.5
      if (!here) {
        pir.room = pir.from = 0
        pir.turn = 1
        PI.U.sea.value = 1
        PI.U.x.value = 0
        dress()
      }
      form(0, 1.7, 'power2.in')
      tl.to(pir, { o: 1, em: 1, duration: 1.1 }, 0.4).to(pir, { panel: 0, totem: 1, duration: 1, ease: 'power2.inOut' }, 0.2)
      if (!here && !calm) tl.fromTo(cam, { z: 7, roll: 0.06 }, { z: 0, roll: 0, duration: 3.6, ease: 'power3.out' }, 0.4)
    },
    rooms() {
      amb(0.1)
      form(0, 1)
      tell({ room: pir.room })
      pir.from = pir.room
      dress()
      tl.to(pir, { o: 1, em: 1, duration: 0.8 }, 0).fromTo(pir, { turn: 0 }, { turn: 1, duration: 1.5, ease: 'power3.out' }, 0.1).to(pir, { panel: 1, totem: tall ? 0 : 1, duration: 1.1, ease: 'power3.out' }, 0.1)
      const next = () => {
        if (hand.touched) return
        room(pir.room + 1)
        later(3.6, next)
      }
      later(3.9, next)
    },
    human() {
      amb(0.13)
      put({ pic: 'aps' }, 1.6)
      form(1, 2)
      later(4.2, () => hand.touched || behind(true))
    },
    craft() {
      amb(0.17)
      form(1, 1.4)
      let i = 0
      const next = () => {
        if (hand.touched) return
        craft(TOOLS[i++ % TOOLS.length])
        later(2.9, next)
      }
      craft(TOOLS[i++])
      later(2.9, next)
    },
    one() {
      amb(0.12)
      form(1, 0.9)
      const last = () => {
        put({ pic: 'nirvana' }, 2.4, 1.6)
        to(U.uRel, { value: 0.5, duration: 2, delay: 1.6 })
      }
      if (calm) return last()
      const l: Pic[] = ['harley', 'kiosk', 'aps', 'mazda', 'lexus']
      l.forEach((p, i) => tl.add(() => put({ pic: p }, 0.74, 0.9), i * 0.8))
      tl.add(last, l.length * 0.8)
    },
    beyond() {
      amb(0.1)
      form(0, 1.2, 'power2.in')
      Object.assign(mark, home(), { z: -46, ry: -3.1 })
      tl.to(gate, { o: 1, d: 1, duration: 0.9 }, 0.4).fromTo(gate, { z: 0 }, { z: 78, duration: 4.4, ease: 'power2.in' }, 1.1).to(mark, { o: 1, duration: 1 }, 3.6).to(mark, { z: 0, ry: 0, duration: 2.4, ease: 'power3.out' }, 3.8)
        .to(gate, { o: 0, d: 0, duration: 0.7 }, 5).add(() => put({ pic: 'mark' }), 1.7).to(U.uP, { value: 1, duration: 2.6, ease: 'power2.out' }, 4.7).to(U.uFade, { value: 0.4, duration: 1 }, 5.2)
    },
    flight() {
      amb(0.16)
      form(0, 1.3, 'power2.in')
      gate.z = 0
      gate.fly = calm ? 0 : 1
      tl.to(gate, { o: 1, duration: 1.4 }, 0.3)
    },
    pic(of) {
      amb(0.13)
      put({ pic: of as Pic }, 1.6)
      form(1, 1.8)
    },
    flow(of) {
      amb(0.13)
      form(1, 1.8)
      const l = of.split(',')
      flow(l.map((p) => ({ pic: p as Pic })), 3.4)
    },
    names(of) {
      amb(0.1)
      form(1, 1.4)
      name(of, 0)
    },
    name(of) {
      amb(0.12)
      put({ name: of }, 1.6)
      form(1, 1.6)
    },
  }

  function go(next: string, l: Lay) {
    const same = next === view
    lay = l
    if (same) return words()
    view = next
    const [kind, of] = split(next)
    clearFor(kind)
    GO[kind]?.(of)
    words()
    finish()
  }
  /** The words have moved (another beat, another screen): the world keeps clear of them. */
  function words() {
    // over the Pirates site his paragraph is read by night
    to(pir, { light: view === 'world' ? (lay === 'side' ? 0.3 : 0.86) : 1, duration: 1.2, overwrite: false })
    const q = U.uQuiet.value
    const soft = ['title', 'beyond', 'langs', 'brands', 'human', 'one', 'mark'].includes(view) ? 0.45 : 0.78
    if (lay === 'full') q.set(0, 9, 0.1, 0.8)
    else if (tall) q.set(1, 1 - hand.top * 2 + 0.07, 0.15, view === 'langs' ? 0.55 : 0.82)
    else if (lay === 'foot') q.set(1, -0.25, 0.3, soft)
    else q.set(0, 0.02, 0.2, 0.8)
    if (!morph) place('A', now)
    place('B', now)
    if (mark.o > 0.05 || view === 'title' || view === 'beyond' || view === 'mark') to(mark, { ...home(), duration: 0.7, overwrite: false })
    wake()
  }

  onAct((a) => {
    if (!view) return
    const [kind, of] = split(view)
    if ('words' in a) words()
    // the voice says it: it lights (never the visitor's own doing, so nothing is held for it)
    else if ('said' in a) {
      const s = a.said
      if (s.lang !== undefined && kind === 'langs') lang(s.lang, true)
      if (s.name !== undefined && kind === 'names' && !hand.touched) name(of, s.name, false, true)
      if (s.skill !== undefined && kind === 'craft' && !hand.touched) {
        queue = []
        craft(s.skill)
      }
    }
    else if ('drag' in a) {
      if (kind === 'rooms') {
        turned += a.drag
        if (Math.abs(turned) > 80) {
          room(pir.room - Math.sign(turned))
          turned = 0
        }
      } else {
        mark.ry += a.drag * 0.009
        mark.v = a.drag * 0.009
      }
    } else if ('press' in a) {
      if (kind === 'drive') drive.hold = a.press ? 1 : 0
      if (kind === 'human' && a.press) {
        queue = []
        behind(!face)
      }
    } else if ('room' in a || 'name' in a || 'skill' in a) {
      // the words change a frame before the world does: a choice made on what has just left is not for this view
      if ('room' in a && kind === 'rooms') room(a.room)
      if ('name' in a && kind === 'names') name(of, a.name, true)
      if ('skill' in a && kind === 'craft') craft(a.skill)
    }
    else if (kind === 'langs') lang((hand.state.lang + 1) % 3)
    else if (kind === 'brands') brand((hand.state.brand + 1) % 3)
    else if (kind === 'rooms') room(pir.room + 1)
    else if (kind === 'human') {
      queue = []
      behind(!face)
    }
    wake()
  })
  let turned = 0

  function size(w: number, h: number) {
    tall = w < h * 0.85
    W = (H * w) / h
    const p = H / h
    // no more characters than a phone or a wide screen can carry
    const k = Math.max(1, Math.sqrt((w * h) / 94 / 19000))
    Q.grid(W, H, (tall ? 6.4 : 7.6) * p * k, (tall ? 10.4 : 12.4) * p * k)
    Q.write(written)
    place('A', now)
    place('B', now)
    const zz = 120
    CI.sky.position.set(0, zz * 0.31, -zz)
    CI.sky.scale.set(zz * 2.1 * Math.max(1, w / h), zz * 0.74, 1)
    CI.S.a.value = Math.min(1.4, (w / h) * 0.9)
    const s = (D + 7) / D
    if (tall) {
      PI.U.w.value.set(0.815, 0.1, 0.18, 0.9)
      PI.bg.scale.set(W * 1.25 * s, H * 1.12 * s, 1)
      PI.bg.position.set(0, 0.3, -7)
    } else {
      const q = Math.max(1.06, (W * 1.1) / (1466 * PI.k))
      PI.U.w.value.set(0, 0, 1, 1)
      PI.bg.scale.set(1466 * PI.k * s * q, 680 * PI.k * s * q * 1.03, 1)
      PI.bg.position.set(0, 6 * PI.k * s, -7)
    }
    if (view) words()
  }

  const fine = matchMedia('(hover: hover)').matches
  const V = new T.Vector3()
  const L = new T.Vector3()
  const sm = { x: 0, y: 0 }
  let lean = 0
  let fov = 40

  function frame(dt: number, C: T.PerspectiveCamera, still: boolean) {
    if (!still) {
      const due: (() => void)[] = []
      queue = queue.filter((q) => (q.in -= dt) > 0 || (due.push(q.f), false))
      due.forEach((f) => f())
    }
    if (!calm) T0 += dt
    const ease = (r: number) => 1 - Math.pow(1 - r, dt * 60)
    const kind = split(view)[0]
    const on = !calm && (fine ? stage.pointer.active : hand.down)
    U.uT.value = T0
    sm.x += ((calm ? 0 : on ? stage.pointer.x : Math.sin(T0 * 0.34) * 0.5) - sm.x) * ease(0.05)
    sm.y += ((calm ? 0 : on ? -stage.pointer.y : Math.cos(T0 * 0.27) * 0.35) - sm.y) * ease(0.05)
    const feels = on && ['langs', 'strings', 'brands', 'one', 'human', 'pic', 'flow', 'wall'].includes(kind)
    U.uPt.value.set((stage.pointer.x * W) / 2, (stage.pointer.y * H) / 2, U.uPt.value.z + ((feels ? 1 : 0) - U.uPt.value.z) * ease(0.08))

    fov += (40 + drive.o * (18 + drive.v * 7) - fov) * (calm ? 1 : ease(0.12))
    C.fov = fov
    C.near = 0.05
    C.far = 400
    CI.set(drive.o * (held.get('road') ? 1 : 0.999))
    if (drive.o > 0.01) {
      drive.v += ((drive.hold ? 2.5 : 1) - drive.v) * ease(0.03)
      if (!calm) drive.t = (drive.t + dt * 0.0125 * drive.v + 1) % 1
      CI.U.uT.value = T0
      const ahead = (drive.t + 0.012) % 1
      CI.curve.getPointAt(drive.t, V)
      CI.curve.getPointAt(ahead, L)
      const a = CI.curve.getTangentAt(drive.t)
      const b = CI.curve.getTangentAt(ahead)
      lean += (T.MathUtils.clamp((a.x * b.z - a.z * b.x) * 0.9, -0.24, 0.24) - lean) * ease(0.06)
      C.position.set(V.x, V.y + 0.95, V.z)
      C.up.set(0, 1, 0)
      C.lookAt(L.x, L.y + 0.72, L.z)
      C.rotateZ(-lean)
      if (tall) C.rotateX(-0.13)
      CI.S.s.value = Math.atan2(a.x, a.z) * 0.32
      if (hand.miles) hand.miles.textContent = (((drive.t - CI.marks[0].at + 1) % 1) * 2.238).toFixed(3)
      let at = CI.marks[0]
      for (const m of CI.marks) if (ahead >= m.at) at = m
      if (kind === 'drive') tell({ turn: at.name })
    } else {
      C.position.set(sm.x * 0.55, -sm.y * 0.34, D + cam.z)
      C.up.set(0, 1, 0)
      C.lookAt(sm.x * 0.12, -sm.y * 0.08, 0)
      C.rotateZ(cam.roll)
    }
    C.updateProjectionMatrix()
    C.updateMatrixWorld()
    eye.position.copy(C.position)
    eye.quaternion.copy(C.quaternion)
    Q.mesh.visible = drive.o < 0.98 && (U.uAmb.value > 0.01 || U.uP.value > 0.02)

    // his emblem
    if (!hand.down) {
      mark.ry += mark.v
      mark.v *= Math.pow(0.94, dt * 60)
      if (tl.progress() > 0.9 || kind === 'craft') {
        const rest = mark.wire > 0.5 ? Math.sin(T0 * 0.5) * 0.95 : Math.sin(T0 * mark.spin * 1.3) * 0.55
        mark.ry += (Math.round(mark.ry / 6.283) * 6.283 + rest - mark.ry) * (calm ? 0 : ease(0.03))
      }
    }
    const ae = mark.gh
    const way = (q: number): [number, number] => [mark.x + ae * q * (tall ? 1.25 : 2.3), mark.y + ae * (q * q * -1.1 + 0.6)]
    EM.g.visible = mark.o > 0.004 || mark.wire > 0.004
    const arc = Math.sin(T0 * 1.05)
    const [mx, my] = way(arc)
    EM.g.position.set(mx, my, mark.z)
    EM.g.scale.setScalar(mark.s * (1 - 0.38 * Math.min(1, ae)))
    EM.g.rotation.set((calm ? 0 : Math.sin(T0 * 0.6) * 0.09) + mark.wire * 0.28, mark.ry + ae * arc * 0.8, 0)
    EM.face.opacity = EM.side.opacity = mark.o
    EM.wire.opacity = EM.dots.opacity = mark.wire
    EM.axis.forEach((m) => (m.opacity = mark.ax))
    EM.ghosts.forEach((o, i) => {
      o.visible = ae > 0.01
      if (!o.visible) return
      const q = Math.sin(T0 * 1.05 - (i + 1) * 0.3)
      const [x, y] = way(q)
      o.position.set(x, y, mark.z - 0.1 * i)
      o.scale.setScalar(mark.s * 0.62)
      o.rotation.set(0, mark.ry + q * 0.8, 0)
      o.material.opacity = ae * (0.5 - i * 0.075)
    })
    EM.rim.position.set(mark.x - Math.cos(T0 * 0.7) * 6, mark.y - 4, mark.z + 4 + Math.sin(T0 * 0.7) * 4)
    EM.floor.position.set(mark.x, mark.y - mark.s * 0.72, 0)
    EM.floor.visible = EM.floorMat.opacity > 0.004

    // Pirates of the Caribbean
    pir.ready += ((has(PIRATES) ? 1 : 0) - pir.ready) * (calm ? 1 : ease(0.08))
    const po = pir.o * pir.ready
    PI.g.visible = po > 0.004
    if (PI.g.visible) sail(po, dt)

    // the kiosk's rings
    gate.ready += ((has(GATES) ? 1 : 0) - gate.ready) * (calm ? 1 : ease(0.08))
    const go1 = gate.o * gate.ready
    GA.g.visible = go1 > 0.004
    if (GA.g.visible) {
      if (gate.fly) gate.z = (gate.z + dt * 4.2 * gate.fly) % 7
      const toMark = kind === 'beyond' ? Math.min(1, gate.z / 60) : 0
      GA.g.position.set(tall ? 0 : gate.fly || calm ? 0.12 * W : mark.x * toMark, tall ? above().y * (gate.fly || calm ? 0.7 : toMark) : 0, gate.z)
      GA.items.forEach(({ o, m, i }) => {
        const z = o.position.z + gate.z
        m.opacity = go1 * T.MathUtils.clamp((D - z - 0.3) / 9, 0, 1) ** 1.5 * T.MathUtils.clamp((z + 74) / 50, 0, 1)
        if (!o.rotation.y) o.rotation.z = gate.fly ? 0 : Math.sin(T0 * 0.3 + i) * 0.03
        const far = Math.max(0, -z / 7)
        m.color.setRGB(1 + far * 0.16, 1 - far * 0.02, 1 - far * 0.06)
      })
      GA.dial.rotation.z = T0 * 0.4
      GA.dm.opacity = gate.d * gate.ready * T.MathUtils.clamp(1 - gate.z / 5, 0, 1)
    }
  }

  function sail(o: number, dt: number) {
    PI.U.t.value = T0
    PI.U.o.value = o
    PI.U.k.value = pir.light
    const set = (l: Layer, x: number, y: number, s: number, op: number, ry = 0, z = l.home.z) => {
      l.o.position.set(x, y, z)
      l.o.scale.setScalar(s)
      l.o.rotation.y = ry
      l.m.opacity = op * o
      l.m.color.setScalar(pir.light)
      l.o.visible = op * o > 0.004
    }
    const { home: t } = PI.totem
    const { home: d } = PI.deck
    const { home: c } = PI.dial
    const bob = Math.sin(T0 * 0.8)
    if (tall) {
      set(PI.totem, (1 - pir.totem) * -7, 2.35 + bob * 0.04, 0.62, pir.totem, sm.x * 0.16)
      set(PI.deck, d.x, d.y - 0.35, 0.92, 1)
      set(PI.dial, (c.x - d.x) * 0.92 + d.x, (c.y - d.y) * 0.92 + d.y - 0.35, 0.92, 1)
    } else {
      set(PI.totem, t.x, t.y + bob * 0.03, 1, 1, sm.x * 0.1)
      // on a very wide screen the ship's rail grows until it reaches both sides
      const q = Math.max(1, (W * 1.03) / (1466 * PI.k))
      set(PI.deck, d.x, d.y, q, 1)
      set(PI.dial, (c.x - d.x) * q + d.x, (c.y - d.y) * q + d.y, q, 1)
    }
    PI.dial.o.rotation.z = -(pir.from + (((pir.room - pir.from + 4) % 3) - 1) * pir.turn) * 2.094 + Math.sin(T0 * 1.7) * 0.05
    const s = tall ? (W * 0.97) / (760 * PI.k) : 1
    const e = pir.panel
    const q = pir.turn
    PI.rooms.forEach((l, i) => {
      const y = tall ? 1.35 : l.home.y
      const x = tall ? 0 : l.home.x
      if (i === pir.room) set(l, x + (1 - q) * 4.5, y, s * (0.86 + 0.14 * q), e * Math.min(1, q * 1.6), (1 - q) * 1.35 + sm.x * 0.07, (1 - q) * 3)
      else if (i === pir.from) set(l, x - q * 4.5, y, s, e * Math.max(0, 1 - q * 1.7), -q * 1.35, -q * 3)
      else l.o.visible = false
    })
    PI.glow.opacity = pir.em * o * 0.9
    if (calm) return
    const p = PI.embers.geometry.getAttribute('position') as T.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const r = PI.seed[i]
      const y = p.getY(i) + dt * (0.12 + r[0] * 0.5)
      p.setXY(i, p.getX(i) + Math.sin(T0 * (0.4 + r[1]) + r[2] * 9) * 0.004, y > 6 ? -6 : y)
    }
    p.needsUpdate = true
  }

  return {
    group,
    go,
    size,
    frame,
    keep(views) {
      wanted = new Set(views.flatMap(needs))
      wanted.forEach((n) => held.has(n) || load(n))
      trim()
    },
    rest() {
      if (!view) return
      clearFor('')
      view = ''
      morph?.kill()
      morph = null
      gsap.killTweensOf([mark, pir, drive, gate, cam, U.uP, U.uStr])
      now = { pic: 'mark' }
      U.uA.value = U.uB.value = markPic
      Object.assign(mark, { o: 0, wire: 0, ax: 0, gh: 0 })
      pir.o = drive.o = gate.o = gate.d = cam.z = cam.roll = U.uP.value = U.uM.value = U.uStr.value = 0
      place('A', now)
      place('B', now)
      wanted = new Set()
      trim()
      typed.forEach((t) => t.dispose())
      typed.clear()
    },
  }
}
