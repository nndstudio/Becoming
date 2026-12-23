/**
 * Beyond the Interface, to use (the artist, 2026-12-23: "the UI design piece should be truly interactive and true real UI
 * designs showing. The logo should have a nice 3d motion to it so it ad's to the story"; the mockup: "this is what this
 * story should look like and portray"): one scene of his own designs for each of the story's seven, beside his words on
 * computers and above them on phones, with his NN Design emblem moving through all of them in three dimensions
 * (emblem.ts).
 *   1 his screens circle the emblem (spun by hand)       2 the emblem drives his Monterey circuit
 *   3 two of his pages, one turned over into the other   4 his energy estimator, working
 *   5 a page of his lifted into its layers               6 everything gathers into the emblem, as the section is said
 *   7 the kiosk opens, and the emblem goes through
 * Every screen is his, from his portfolio (pictures.ts); the estimator is his design built again so it works, with sample
 * figures, and says so. A finger across a design is the design's, one up or down the page's (`touch-action: pan-y`).
 * Each layer in depth carries its own whole transform: Safari flattens `preserve-3d` under what the page does to it.
 * It draws only while a scene is on the screen. Without motion each scene stands still, and answers the hand.
 */
import { estimator } from './estimator'
import { logo, type View } from './emblem'
import { cl, el, mix, sm, type Pt2 } from './math'
import { CARDS, PIC } from './pictures'
import ROAD from './track.json'

export interface Stage {
  /** The scene beside passage p (-1: none). */
  show: (scene: number, p: number) => void
  /** How much of passage p of n has been said. */
  said: (p: number, k: number, n: number) => void
  /** The page's scale has changed. `u`: CSS pixels a board pixel; `fit`: the phone's scene against its full size. */
  size: (u: number, fit: number) => void
  end: () => void
}

/** The scenes' own units: a computer's board (they stand at its right), a phone's 440 across. */
const FIELD = { wide: { W: 1440, H: 900, ox: 1440, oy: 450 }, tall: { W: 440, H: 830, ox: 220, oy: 448 } }
/** Each scene's size about that point, and on phones how far up it goes, over his words (the approved boards). */
const SIZE = { wide: [0.87, 0.82, 0.78, 0.87, 0.87, 0.87, 0.8], tall: [0.8, 0.76, 0.74, 0.75, 0.6, 0.76, 0.62] }
/** Phones: the bar's foot, from which a scene shrinks on a short screen. */
const TOP = 58
const UP = [-184, -208, -212, -168, -188, -200, -212]

interface Scene {
  root: HTMLElement
  /** The emblem: its centre and its height. */
  pose: [number, number, number]
  step: (dt: number) => void
  said?: (p: number, k: number, n: number) => void
  /** How the emblem leans, comes nearer and swings there. */
  lean?: () => { rx?: number; rz?: number; ry?: number; z?: number; k?: number }
  /** What the words under it do, for the keys and a tap. */
  act?: () => void
  on?: () => void
}

type Hand = { down?: () => void; drag?: (dx: number, x: number, y: number) => void; up?: () => void; tap?: () => void }

export function stage(host: HTMLElement, phone: boolean, motion: boolean): Stage {
  const F = phone ? FIELD.tall : FIELD.wide
  const K = phone ? SIZE.tall : SIZE.wide
  const wide = !phone
  const field = document.createElement('div')
  field.className = 'ed-ui-field'
  Object.assign(field.style, { width: `${F.W}px`, height: `${F.H}px` })
  host.append(field)
  const mark = logo()

  const cx = wide ? 1090 : 220
  const mid = wide ? F.H / 2 : 448
  const bot = wide ? 860 : 690
  let t = 0
  let spin = 0
  let kick = 0
  let busy = 0
  let cur = -1
  let since = 0
  let U = 1
  let fit = 1

  // ---- what every scene has

  const make = (i: number, label: string) => {
    const root = el(`<section class="ed-ui-scene" aria-label="${label}" inert></section>`, field)
    Object.assign(root.style, { transformOrigin: `${F.ox}px ${F.oy}px`, transform: `translateY(${phone ? UP[i] : 0}px) scale(${K[i]})` })
    return root
  }
  /** A place on the screen (the phone's, over his words), in scene i's own units. */
  const inScene = (i: number, y: number) => (phone ? (y - UP[i] - F.oy) / K[i] + F.oy : y)
  /** What the hand does there, and whose design it is. */
  const foot = (i: number, root: HTMLElement, hint: string, credit: string, act?: () => void) => {
    const box = el(`<div class="ed-ui-foot"></div>`, root)
    const at = phone ? inScene(i, act ? 374 : 404) : i === 1 ? 846 : bot - 24
    // the same size in every scene, whatever the scene's
    Object.assign(box.style, { left: `${phone ? 220 : cx}px`, top: `${at}px`, transform: `translateX(-50%) scale(calc(1 / ${K[i]} / var(--fit, 1)))` })
    if (act) {
      const b = el<HTMLButtonElement>(`<button type="button" class="ed-ui-hint">${hint}</button>`, box)
      b.onclick = () => {
        busy = 1.6
        act()
        go()
      }
    } else if (wide) el(`<span class="ed-ui-hint">${hint}</span>`, box)
    el(`<p class="ed-ui-credit">${credit}</p>`, box)
  }
  /** Where the hand takes hold: across it is the design's, up and down the page's. */
  const hold = (root: HTMLElement, [x, y, w, h]: number[], hand: Hand) => {
    const b = el('<div class="ed-ui-hold"></div>', root)
    Object.assign(b.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` })
    let d: { x: number; y: number; m: number } | null = null
    const at = (e: PointerEvent): Pt2 => {
      const r = root.getBoundingClientRect()
      return [((e.clientX - r.left) * F.W) / r.width, ((e.clientY - r.top) * F.H) / r.height]
    }
    b.addEventListener('pointerdown', (e) => {
      if (e.button || d) return
      const p = at(e)
      d = { x: p[0], y: p[1], m: 0 }
      b.setPointerCapture(e.pointerId)
      hand.down?.()
      busy = 9
      go()
    })
    b.addEventListener('pointermove', (e) => {
      if (!d) return
      const p = at(e)
      const dx = p[0] - d.x
      d.m += Math.abs(dx) + Math.abs(p[1] - d.y)
      d.x = p[0]
      d.y = p[1]
      hand.drag?.(dx, p[0], p[1])
    })
    const up = (e: PointerEvent) => {
      if (!d) return
      if (d.m < 8 && e.type === 'pointerup') hand.tap?.()
      d = null
      hand.up?.()
      busy = 1.6
    }
    b.addEventListener('pointerup', up)
    b.addEventListener('pointercancel', up)
    // a finger across a design is not one on the page: the story reads on (read.ts gives way to the page's scroll)
    b.addEventListener('touchmove', (e) => d && d.m > 6 && e.stopPropagation(), { passive: true })
    return b
  }
  const all = (i: number): number[] => {
    if (wide) return [790, 90, 640, 740]
    const a = inScene(i, 64)
    return [-60, a, 560, inScene(i, 398) - a]
  }
  /** A thing's place, by left and top: WebKit paints a move before `perspective()` with its vanishing point astray. */
  const put = (e: HTMLElement, x: number, y: number) => {
    e.style.left = `${x}px`
    e.style.top = `${y}px`
  }
  /** A screen on the ring at angle a. */
  const orbit = (e: HTMLElement, a: number, R: number, w: number, y0: number, tilt: number, k: number, vis: number) => {
    const x = Math.sin(a) * R
    const z = Math.cos(a) * R
    const f = (z / R + 1) / 2
    e.style.width = `${w}px`
    e.style.zIndex = z > 0 ? '90' : '10'
    e.style.opacity = String(vis * mix(0.28, 1, f * f))
    put(e, cx - w / 2, y0 - w * 0.31)
    e.style.transform = `perspective(1100px) translate3d(${x * k}px,${z * tilt * k}px,${(z - R) * k}px) rotateY(${Math.sin(a) * 42}deg)`
  }
  const screens = (root: HTMLElement, named: boolean) => CARDS.map(([src, alt]) => el(`<div class="ed-ui-card"><img src="${src}" alt="${named ? alt : ''}" draggable="false" decoding="async"></div>`, root))

  // ---- 1: his screens circle his logo

  const languages = (): Scene => {
    const root = make(0, 'His interface designs, circling his NN Design emblem')
    const cards = screens(root, true)
    let a = 0.3
    let v = 0
    const rest = motion ? 0.22 : 0
    const y = wide ? 396 : 311
    hold(root, all(0), {
      drag: (dx) => {
        v = dx * (wide ? 0.32 : 0.5)
        kick = dx * 0.05
      },
    })
    const act = () => {
      v = 3.4
      kick = 6
    }
    foot(0, root, 'Spin the screens', 'His designs, from his portfolio at NNdesign.co.', act)
    return {
      root,
      pose: [cx, y, wide ? 250 : 150],
      step: (dt) => {
        v += (rest - v) * Math.min(1, dt * 1.6)
        a += v * dt
        cards.forEach((e, i) => orbit(e, a + (i * Math.PI * 2) / cards.length, wide ? 300 : 206, wide ? 330 : 205, y + (wide ? 20 : 10), wide ? 0.36 : 0.62, 1, 1))
      },
    }
  }

  // ---- 2: the emblem drives the circuit

  const circuit = (): Scene => {
    const root = make(1, 'The Monterey Peninsula circuit, from his Lexus Performance Racing design: the emblem drives it')
    const w = wide ? 600 : 408
    const h = (w * 830) / 940
    const top = wide ? F.H / 2 - h * 0.52 : 226
    const R = ROAD as Pt2[]
    const TURNS = (
      [['Turn 1', 418, 765], ['Turn 2', 630, 705], ['Turn 3', 395, 685], ['Turn 4', 460, 470], ['Turn 5', 887, 430], ['Turn 6', 830, 120], ['Rahal Straight', 690, 92], ['Turn 7', 480, 88], ['Turn 8', 420, 78], ['Turn 8A', 365, 128], ['Rainey Curve', 180, 150], ['Turn 9', 195, 260], ['Turn 10', 225, 365], ['Turn 11', 38, 495]] as [string, number, number][]
    ).map(([n, x, y]) => {
      const far = (p: Pt2) => Math.hypot(p[0] * 940 - x, p[1] * 830 - y)
      return { n, i: R.reduce((b, p, i) => (far(p) < far(R[b]) ? i : b), 0) }
    })
    const p = el(
      `<div class="ed-ui-3d" style="width:${w}px;height:${h}px;left:${cx - w / 2}px;top:${top}px"><img class="ed-ui-track" src="${PIC.track}" alt="" draggable="false"><svg viewBox="0 0 940 830" aria-hidden="true"><path stroke="#e2001a" stroke-width="15"/><path stroke="#fff" stroke-width="3"/></svg></div>`,
      root,
    )
    const [ground, road] = [...p.children] as HTMLElement[]
    const paths = road.querySelectorAll('path')
    const places = wide ? [[800, 770], [990, 770], [1210, 770]] : [[27, 598], [158, 598], [316, 598]]
    const stats = ['Miles', 'On the circuit', 'Turns'].map((l, i) => {
      const e = el(`<p class="ed-ui-stat${i === 1 ? ' is-name' : ''}"><b></b><small>${l}</small></p>`, root)
      Object.assign(e.style, { left: `${places[i][0]}px`, top: `${places[i][1]}px` })
      return e.firstChild as HTMLElement
    })
    // the circuit lies in its own plane; a point of the road, as the page shows it
    const deg = Math.PI / 180
    const rx = (wide ? 34 : 30) * deg
    const rz = -5 * deg
    const at = (q: Pt2, z = 16): Pt2 => {
      const a = (q[0] - 0.5) * w
      const b = (q[1] - 0.5) * h
      const x = a * Math.cos(rz) - b * Math.sin(rz)
      const y = a * Math.sin(rz) + b * Math.cos(rz)
      const f = 1200 / (1200 - (y * Math.sin(rx) + z * Math.cos(rx)))
      return [cx + x * f, top + h / 2 + (y * Math.cos(rx) - z * Math.sin(rx)) * f]
    }
    ;[ground, road].forEach((e, j) => (e.style.transform = `perspective(1200px) rotateX(${rx / deg}deg) rotateZ(${rz / deg}deg) translateZ(${j * 9}px)`))
    let k = motion ? 0 : 0.36
    let to: number | null = null
    let held = false
    let way = 0
    const near = (x: number, y: number) => {
      let best = 0
      let d = 1e9
      R.forEach((q, i) => {
        const [a, b] = at(q)
        const off = Math.abs(i / R.length - k)
        const g = Math.hypot(a - x, b - y) + Math.min(off, 1 - off) * 60
        if (g < d) {
          d = g
          best = i
        }
      })
      return best / R.length
    }
    hold(root, wide ? all(1) : [-40, inScene(1, 64), 520, 390], {
      down: () => (held = true),
      drag: (dx, x, y) => {
        let d = near(x, y) - k
        if (d > 0.5) d -= 1
        if (d < -0.5) d += 1
        to = k + cl(d, -0.09, 0.09)
        kick += dx * 0.01
      },
      up: () => {
        held = false
        to = null
      },
    })
    let dash = 0
    foot(1, root, 'Drive the circuit', 'Lexus Performance Racing. His design, from his portfolio.', () => (dash = 0.12))
    const S: Scene = {
      root,
      pose: [cx, mid, wide ? 96 : 62],
      step: (dt) => {
        if (to !== null) k += (to - k) * Math.min(1, dt * 9)
        else if (!held) {
          const d = Math.min(dash, dt * 0.1)
          dash -= d
          k += (motion ? 0.055 : 0) * dt + d
        }
        k = (k + 1) % 1
        const n = k * R.length
        const i = Math.floor(n) % R.length
        const d = `M${R.slice(0, i + 1).map((q) => `${q[0] * 940} ${q[1] * 830}`).join('L')}`
        paths.forEach((x) => x.setAttribute('d', d))
        const a = R[i]
        const b = R[(i + 1) % R.length]
        const q = at([mix(a[0], b[0], n % 1), mix(a[1], b[1], n % 1)], 30)
        way = R[(i + 5) % R.length][0] - a[0]
        S.pose[0] = q[0]
        S.pose[1] = q[1] - (wide ? 26 : 17)
        const past = TURNS.filter((o) => o.i <= i)
        const told = [(k * 2.238).toFixed(3), (past[past.length - 1] ?? TURNS[0]).n, `${new Set(past.filter((o) => o.n.startsWith('Turn')).map((o) => o.n.replace('A', ''))).size} / 11`]
        told.forEach((x, j) => stats[j].textContent !== x && (stats[j].textContent = x))
      },
      lean: () => ({ rx: -0.35, rz: -cl(way * 14, -0.6, 0.6), ry: Math.sin(t * 1.1) * 0.7 }),
    }
    return S
  }

  // ---- 3: two personalities, one turned over into the other

  const brands = (): Scene => {
    const root = make(2, 'Two of his Harley-Davidson pages: Here’s to the future, and A fistful of defiance')
    const w = wide ? 640 : 440
    const h = wide ? 410 : 300
    const top = mid - h / 2 - (wide ? 0 : 22)
    const p = el(`<div class="ed-ui-3d" style="width:${w}px;height:${h}px;left:${cx - w / 2}px;top:${top}px"></div>`, root)
    const sides = ([[PIC.h1, PIC.h1t, 62], [PIC.h2, PIC.h2t, 56]] as [string, string, number][]).map(([src, words, x]) => {
      const e = el(`<div class="ed-ui-3d"><div class="ed-ui-side" style="background:url(${src}) ${x}% 0/auto 100%"></div><div><img src="${words}" alt="" draggable="false" style="inset:auto;height:auto;width:${wide ? 230 : 158}px;left:${wide ? 34 : 62}px;top:${wide ? 34 : 20}px"></div></div>`, p)
      return { e, ground: e.children[0] as HTMLElement, words: e.children[1] as HTMLElement }
    })
    let a = 0
    let to = 0
    let held = false
    const turn = () => {
      to -= 90
      kick = 5
    }
    hold(root, wide ? [780, top - 40, 640, h + 100] : [-60, inScene(2, 64), 560, h + 50], {
      drag: (dx) => {
        to += dx * 0.42
        held = true
        kick = dx * 0.06
      },
      up: () => {
        held = false
        to = Math.round(to / 90) * 90
      },
      tap: turn,
    })
    foot(2, root, 'Turn it over', 'Harley-Davidson, from his portfolio.', turn)
    return {
      root,
      pose: [cx, mid + h / 2 + (wide ? 58 : 14), wide ? 92 : 74],
      step: (dt) => {
        a += (to - a) * Math.min(1, dt * 7)
        const sway = held || Math.abs(to - a) > 2 || !motion ? 0 : Math.sin(t * 0.8) * 5
        const q = Math.round(a / 90)
        sides.forEach((s, j) => {
          const mine = j === ((q % 2) + 2) % 2 ? q : a > q * 90 ? q + 1 : q - 1
          const g = a + sway - mine * 90
          const face = (z: number) => `perspective(1300px) translateZ(${-w / 2}px) rotateX(3deg) rotateY(${g}deg) translateZ(${w / 2 + z}px)`
          s.e.style.zIndex = Math.abs(g) < 45 ? '2' : '1'
          s.e.style.opacity = String(cl(1.25 - Math.abs(g) / 62))
          s.ground.style.transform = face(0)
          s.words.style.transform = face(wide ? 70 : 46)
        })
      },
    }
  }

  // ---- 4: his energy estimator, working

  const humanity = (): Scene => {
    const root = make(3, 'The APS Energy Estimator, his design, to use')
    const w = wide ? 430 : 392
    const x = wide ? cx : 196
    const top = wide ? 235 : 210
    const m = estimator(phone ? 4 : 5, () => {
      kick += 5
      busy = 1.6
      go()
    })
    Object.assign(m.el.style, { width: `${w}px`, left: `${x - w / 2}px`, top: `${top}px` })
    root.append(m.el)
    // it lies still under the hand
    let hands = 0
    let sway = 1
    m.el.addEventListener('pointermove', () => (hands = 2.5))
    m.el.addEventListener('pointerdown', () => (hands = 4))
    foot(3, root, 'Use it', 'APS Energy Estimator. His design, rebuilt to work. Sample figures.')
    return {
      root,
      pose: wide ? [cx + w / 2 + 62, 300, 112] : [432, top + 50, 76],
      step: (dt) => {
        m.step(dt)
        hands -= dt
        sway += ((hands > 0 || !motion ? 0 : 1) - sway) * Math.min(1, dt * 5)
        m.el.style.transform = `perspective(1400px) rotateY(${(Math.sin(t * 0.5) * 4 - (wide ? 6 : 0)) * sway}deg) rotateX(${(2 + Math.cos(t * 0.4) * 1.5) * sway}deg)`
      },
    }
  }

  // ---- 5: one of his pages, lifted into its layers

  const architecture = (): Scene => {
    const root = make(4, 'His Energy Estimator page, lifted into its layers: design systems, typography, patterns, components, interactions')
    const w = wide ? 330 : 206
    const h = (w * 1392) / 1000
    const top = mid - h / 2 + (wide ? 10 : 4)
    const p = el(`<div class="ed-ui-3d" style="width:${w}px;height:${h}px;left:${(wide ? 1165 : 306) - w / 2}px;top:${top}px"><img src="${PIC.aps}" alt="" draggable="false"></div>`, root)
    const page = p.firstChild as HTMLElement
    // his five words, and how high each stands
    const NAMES = ['Design systems.', 'Typography.', 'Patterns.', 'Components.', 'Interactions.']
    const HIGH = [0, 2, 1, 3, 4]
    const layers = [null, PIC.type, PIC.pat, PIC.comp, PIC.int].map((src) => el(src ? `<img src="${src}" alt="" draggable="false">` : `<div class="ed-ui-grid" style="--c:${w / 12}px"></div>`, p))
    let e = motion ? 0 : 1
    let to = 1
    let pick = -1
    let yaw = 0
    const names = phone
      ? NAMES.map((n, i) => {
          const b = el<HTMLButtonElement>(`<button type="button" class="ed-ui-layer" aria-pressed="false">${n}</button>`, root)
          Object.assign(b.style, { left: '-83px', top: `${580 - HIGH[i] * 66}px` })
          b.onclick = () => {
            pick = pick === i ? -1 : i
            to = 1
            kick += 6
            busy = 1.6
            go()
          }
          return b
        })
      : []
    const act = () => {
      to = to ? 0 : 1
      pick = -1
      kick += 6
    }
    hold(root, wide ? [920, 90, 500, 740] : [96, inScene(4, 64), 420, 500], { drag: (dx) => (yaw = cl(yaw + dx * 0.25, -40, 40)), tap: act })
    foot(4, root, 'Tap to open and close', 'His design, from his portfolio.', act)
    return {
      root,
      pose: wide ? [1150, 780, 84] : [334, 176, 66],
      on: () => (to = 1),
      // each layer as its word is said
      said: (q, k) => {
        const own = q === 1
        root.classList.toggle('is-said', own)
        if (own) pick = k > 0.01 && k < 0.97 ? Math.min(4, Math.floor(k * 5.2)) : -1
        else if (k < 0.05) pick = -1
      },
      step: (dt) => {
        e += ((since > 0.6 ? to : 0) - e) * Math.min(1, dt * 2.6)
        const base = `perspective(1500px) rotateX(${mix(6, 57, e)}deg) rotateZ(${mix(0, -36, e) + yaw * e + Math.sin(t * 0.4) * 3 * e}deg)`
        page.style.transform = base
        page.style.opacity = String(cl(1 - e * 2.2))
        layers.forEach((l, i) => {
          const lit = pick < 0 || pick === i
          l.style.zIndex = String(HIGH[i] + 1)
          l.style.transform = `${base} translateZ(${(HIGH[i] - 1.9) * (wide ? 118 : 88) * e + (pick === i ? 26 : 0)}px)`
          l.style.opacity = String(cl(e * 2.2 - 0.2) * (lit ? 1 : 0.22))
        })
        names.forEach((b, i) => {
          b.classList.toggle('is-on', pick === i)
          b.setAttribute('aria-pressed', String(pick === i))
          b.style.opacity = String(cl(e * 2 - 0.6))
        })
      },
    }
  }

  // ---- 6: everything gathers into one

  const convergence = (): Scene => {
    const root = make(5, 'All his screens gathering into his emblem')
    const cards = screens(root, false)
    const y = wide ? mid : mid + 6
    let c = 0
    let to = 0
    hold(root, all(5), {
      drag: (dx) => {
        kick = dx * 0.09
        c = Math.max(0, c - Math.abs(dx) * 0.004)
      },
    })
    const act = () => {
      kick = 9
      c = Math.max(0, c - 0.5)
    }
    foot(5, root, 'Turn the logo', 'His designs, from his portfolio at NNdesign.co.', act)
    return {
      root,
      pose: [cx, y, wide ? 430 : 262],
      said: (q, k, n) => (to = cl(((q + k) / n) * 1.15)),
      step: (dt) => {
        c += cl(to - c, -1, 1) * Math.min(1, dt * 0.7)
        const all = sm(c)
        cards.forEach((e, i) => {
          const k = sm(cl(all * 1.5 - i * 0.07))
          orbit(e, -t * 0.35 - k * 5 + (i * Math.PI * 2) / cards.length, mix(wide ? 330 : 250, 10, k), mix(wide ? 230 : 150, 14, k), y, wide ? 0.5 : 0.56, 1, 1 - sm(k * 1.25 - 0.25))
        })
      },
    }
  }

  // ---- 7: the kiosk opens

  const beyond = (): Scene => {
    const root = make(6, 'The Mazda kiosk interface from his portfolio: it opens, and his emblem goes through')
    const w = wide ? 330 : 236
    const h = (w * 885) / 735
    const y = wide ? mid : mid
    const panes = [PIC.k1, PIC.k1, PIC.k0, PIC.k1, PIC.k2].map((src, i) => {
      const e = el(`<div class="ed-ui-card is-pane"><img src="${src}" alt="" draggable="false" decoding="async"></div>`, root)
      const pw = i === 2 ? w : i === 4 ? w * 0.62 : w * 0.76
      e.style.width = `${pw}px`
      return { e, w: pw, h: pw * (i === 2 ? 885 / 735 : i === 4 ? 560 / 420 : 672 / 500) }
    })
    const rw = (w * 560) / 735
    const ring = el(`<img class="ed-ui-card" src="${PIC.k0r}" alt="" draggable="false" style="width:${rw}px;z-index:40">`, root)
    let x = 0
    let to = 0
    let open = 0
    let o = 0
    let r = 0
    let went = false
    const act = () => {
      open = open > 0.5 ? 0 : 1
      kick += 16
    }
    hold(root, all(6), {
      drag: (dx) => {
        to = cl(to - dx / (wide ? 210 : 150), -2, 2)
        kick = dx * 0.05
      },
      up: () => (to = 0),
      tap: act,
    })
    foot(6, root, 'Tap to go through', 'A Mazda kiosk interface, from his portfolio.', act)
    return {
      root,
      pose: [cx, y, wide ? 150 : 92],
      // his last lines ("Still questioning. … Still becoming.") go through it
      said: (q, k, n) => {
        if (q === n - 1 && k > 0.4 && !went) {
          went = true
          open = 1
          kick += 10
        } else if (q < n - 1 && went) {
          went = false
          open = 0
        }
      },
      step: (dt) => {
        o += (open - o) * Math.min(1, dt * 1.7)
        x += (to - x) * Math.min(1, dt * 6)
        r += dt * ((motion ? 9 : 0) + Math.abs(kick) * 5)
        panes.forEach((p, i) => {
          const d = i - 2 - x * 0.55
          p.e.style.zIndex = String(30 - Math.abs(i - 2))
          p.e.style.opacity = String((1 - Math.abs(d) * 0.16) * (wide ? sm((d + 1.75) * 3) : 1) * (1 - sm(o * (i === 2 ? 1.3 : 2) - (i === 2 ? 0.3 : 0))))
          put(p.e, cx - p.w / 2 + d * (wide ? 200 : 128), y - p.h / 2 - (i === 2 ? 0 : 4))
          p.e.style.transform = `scale(${1 / (1 - o * 0.7)}) perspective(900px) translateZ(${-Math.abs(d) * 90}px) rotateY(${-d * 26}deg)`
        })
        ring.style.opacity = String(1 - sm(o * 1.2 - 0.2))
        ring.style.transform = `translate(${cx - rw / 2 - x * 70}px,${y - rw / 2 - h * 0.012}px) scale(${1 / (1 - o * 0.72)}) rotate(${Math.sin(r * 0.03) * 46}deg)`
      },
      lean: () => ({ k: 1 + o * (wide ? 2.1 : 2.3), z: o * 80 }),
    }
  }

  // ---- the stage

  const MAKE = [languages, circuit, brands, humanity, architecture, convergence, beyond]
  const made: (Scene | undefined)[] = []
  const get = (i: number) => (made[i] ??= MAKE[i]())

  /** Where his logo is drawn in scene i: the scene's own place, over the page behind it. */
  const look = (i: number) => {
    const s = get(i)
    const v = wide ? { x: 760, y: 30, w: 680, h: 850 } : { x: 220 - 220 / K[i], y: inScene(i, 52), w: 440 / K[i], h: 392 / K[i] }
    const view: View = { ...v, W: F.W, H: F.H, px: Math.min(2, devicePixelRatio) * U * K[i] * fit }
    s.root.append(mark.canvas)
    mark.view(view)
  }

  let raf = 0
  let last = 0
  let gone = 0
  const step = (dt: number) => {
    const s = cur >= 0 ? get(cur) : null
    if (motion) t += dt
    since += dt
    busy -= dt
    kick = cl(kick, -16, 22) * Math.exp(-dt * 1.9)
    spin += (kick + (motion ? 0.55 : 0)) * dt
    if (!s) return
    s.step(dt)
    const [x, y, h] = s.pose
    const l = s.lean?.() ?? {}
    // it dwells on its face; it comes in turning
    const come = motion ? sm(since / 1.1) : 1
    const face = spin - 0.4 * Math.sin(2 * spin) - (1 - come) * 2.4
    mark.draw(
      {
        x,
        y: y - Math.sin(t * 0.9) * 3,
        z: l.z ?? 0,
        size: Math.max(0.001, h * (l.k ?? 1) * (1 + Math.sin(t * 1.4) * 0.012) * mix(0.55, 1, come)),
        rx: Math.sin(t * 0.47) * 0.16 + (l.rx ?? 0),
        ry: l.ry ?? face,
        rz: Math.sin(t * 0.33) * 0.05 + (l.rz ?? 0),
      },
      t,
    )
  }
  const tick = (now: number) => {
    raf = 0
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (cur < 0 && (gone -= dt) <= 0) return
    step(dt)
    if (motion || busy > 0) raf = requestAnimationFrame(tick)
  }
  function go() {
    if (raf || held) return
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }
  let held = false
  let leaving = 0

  return {
    show: (i, p) => {
      if (i === cur) return void (i >= 0 && get(i).said?.(p, 0, MANY[i]))
      const was = cur >= 0 ? get(cur) : null
      was?.root.classList.remove('is-on')
      was?.root.setAttribute('inert', '')
      window.clearTimeout(leaving)
      cur = i
      host.classList.toggle('is-on', i >= 0)
      if (i < 0) {
        gone = 0.9
        // the last scene stands until it has faded
        const s = was
        if (s) {
          s.root.classList.add('is-going')
          leaving = window.setTimeout(() => s.root.classList.remove('is-going'), 900)
        }
        return
      }
      const s = get(i)
      made.forEach((x) => x?.root.classList.remove('is-going'))
      s.root.classList.add('is-on')
      s.root.removeAttribute('inert')
      since = 0
      busy = 3
      s.on?.()
      s.said?.(p, 0, MANY[i])
      look(i)
      // the next scene's pictures, ahead of it
      window.setTimeout(() => !held && i + 1 < MAKE.length && get(i + 1), 2500)
      if (!motion) for (let k = 0; k < 40; k++) step(0.05)
      else step(0.001)
      go()
    },
    said: (p, k, n) => {
      if (cur < 0) return
      get(cur).said?.(p, k, n)
      busy = Math.max(busy, 1.2)
      if (!motion) go()
    },
    size: (u, f) => {
      U = wide ? u : (u * 390) / 440
      fit = f
      field.style.setProperty('--fit', String(f))
      // a phone's scene keeps its top and its middle as it gives way
      field.style.transform = wide ? `scale(${u})` : `translate(${((1 - f) * F.W * U) / 2}px, ${(1 - f) * TOP * U}px) scale(${U * f})`
      if (cur >= 0) {
        look(cur)
        step(0)
      }
    },
    end: () => {
      held = true
      cancelAnimationFrame(raf)
      window.clearTimeout(leaving)
      mark.end()
      field.remove()
    },
  }
}

/** The passages of each scene (chapter-03.json). */
const MANY = [6, 3, 1, 4, 8, 8, 12]
