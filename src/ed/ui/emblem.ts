/**
 * His NN Design emblem in three dimensions, white (the artist, 2026-12-23: "The logo should have a nice 3d motion to it so
 * it ad's to the story"; "using my logo for my nndesign.co website"): his own outlines given depth, lit as in a quiet
 * studio (no colour in the light). One canvas, moved from scene to scene (stage.ts), its camera placed so a unit of the
 * scene is a pixel of the page. Without WebGL his outlines are drawn flat, turning by their width.
 */
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  Shape,
  Vector2,
  WebGLRenderer,
} from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import DATA from './emblem.json'
import type { Emblem, Pt2 } from './math'

const E = DATA as unknown as Emblem
const FAR = 1500

export interface Pose {
  x: number
  y: number
  z: number
  size: number
  rx: number
  ry: number
  rz: number
}
/** The part of the scene the canvas covers, the whole scene's size, and how many pixels a unit is. */
export interface View {
  x: number
  y: number
  w: number
  h: number
  W: number
  H: number
  px: number
}
export interface Logo {
  canvas: HTMLCanvasElement
  view: (v: View) => void
  draw: (p: Pose, t: number) => void
  end: () => void
}

export function logo(): Logo {
  const canvas = document.createElement('canvas')
  canvas.className = 'ed-ui-logo'
  canvas.setAttribute('aria-hidden', 'true')
  try {
    return solid(canvas)
  } catch {
    return flat(document.createElement('canvas'))
  }
}

function shapes() {
  const to = (p: Pt2[]) => p.map(([x, y]) => new Vector2((x - E.w / 2) / E.h, -(y - E.h / 2) / E.h))
  const within = (p: Vector2, poly: Vector2[]) => {
    let r = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i]
      const b = poly[j]
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) r = !r
    }
    return r
  }
  const out = E.c.filter((c) => !c.hole).map((c) => ({ pts: to(c.p), shape: new Shape(to(c.p)) }))
  for (const c of E.c) {
    if (!c.hole) continue
    const p = to(c.p)
    out.find((o) => within(p[0], o.pts))?.shape.holes.push(new Path(p))
  }
  return out.map((o) => o.shape)
}

function solid(canvas: HTMLCanvasElement): Logo {
  const R = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  R.toneMapping = ACESFilmicToneMapping
  const cam = new PerspectiveCamera(40, 1, 10, 4000)
  cam.position.z = FAR
  const scene = new Scene()

  // the studio: a broad light overhead, one at each side, a low one, all white
  const studio = new Scene()
  studio.background = new Color('#0d0d10')
  const light = (x: number, y: number, z: number, w: number, h: number, colour: string, k: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(k), side: DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    studio.add(m)
  }
  light(0, 9, 3, 12, 3, '#fff', 7)
  light(-9, 1, 4, 2, 12, '#fff', 6)
  light(9, -1, 2, 1.4, 12, '#f6f9ff', 5)
  light(3, -8, 5, 10, 1.2, '#eef1f5', 2.4)
  light(0, 1, 10, 3, 5, '#fff', 1.1)
  const gen = new PMREMGenerator(R)
  const env = gen.fromScene(studio, 0.03)
  gen.dispose()
  scene.environment = env.texture

  const raw = new ExtrudeGeometry(shapes(), { depth: 0.085, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.009, bevelSegments: 4, curveSegments: 4 })
  raw.translate(0, 0, -0.0425)
  const geo = toCreasedNormals(raw, 0.62)
  const face = new MeshPhysicalMaterial({ color: '#fff', metalness: 0.62, roughness: 0.24, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 1.25 })
  const side = face.clone()
  side.color.set('#86888d')
  side.metalness = 0.95
  side.roughness = 0.3
  side.clearcoat = 0.3
  const g = new Group()
  g.add(new Mesh(geo, [face, side]))
  scene.add(g)
  const key = new DirectionalLight('#fff', 2.1)
  key.position.set(300, 500, 900)
  scene.add(key)
  const rim = new PointLight('#fff', 1.6e6, 0, 2)
  scene.add(rim)

  let V: View = { x: 0, y: 0, w: 1, h: 1, W: 1, H: 1, px: 1 }
  return {
    canvas,
    view: (v) => {
      V = v
      Object.assign(canvas.style, { left: `${v.x}px`, top: `${v.y}px`, width: `${v.w}px`, height: `${v.h}px` })
      R.setPixelRatio(v.px)
      R.setSize(v.w, v.h, false)
      cam.aspect = v.W / v.H
      cam.fov = MathUtils.radToDeg(2 * Math.atan(v.H / 2 / FAR))
      cam.setViewOffset(v.W, v.H, v.x, v.y, v.w, v.h)
    },
    draw: (p, t) => {
      g.position.set(p.x - V.W / 2, V.H / 2 - p.y, p.z)
      g.scale.setScalar(p.size)
      g.rotation.set(p.rx, p.ry, p.rz)
      rim.position.set(g.position.x - Math.cos(t * 0.7) * p.size * 1.3, g.position.y - p.size * 0.7, p.z + Math.sin(t * 0.7) * p.size * 1.2 + 60)
      R.render(scene, cam)
    },
    end: () => {
      raw.dispose()
      geo.dispose()
      face.dispose()
      side.dispose()
      env.dispose()
      studio.traverse((o) => {
        if (!(o instanceof Mesh)) return
        o.geometry.dispose()
        ;(o.material as MeshBasicMaterial).dispose()
      })
      R.dispose()
      R.forceContextLoss()
    },
  }
}

function flat(canvas: HTMLCanvasElement): Logo {
  canvas.className = 'ed-ui-logo'
  canvas.setAttribute('aria-hidden', 'true')
  const g = canvas.getContext('2d')
  let V: View = { x: 0, y: 0, w: 1, h: 1, W: 1, H: 1, px: 1 }
  const shape = new Path2D()
  for (const c of E.c) {
    c.p.forEach(([x, y], i) => shape[i ? 'lineTo' : 'moveTo']((x - E.w / 2) / E.h, (y - E.h / 2) / E.h))
    shape.closePath()
  }
  return {
    canvas,
    view: (v) => {
      V = v
      Object.assign(canvas.style, { left: `${v.x}px`, top: `${v.y}px`, width: `${v.w}px`, height: `${v.h}px` })
      canvas.width = Math.round(v.w * v.px)
      canvas.height = Math.round(v.h * v.px)
    },
    draw: (p) => {
      if (!g) return
      const c = Math.cos(p.ry)
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, canvas.width, canvas.height)
      g.setTransform(V.px, 0, 0, V.px, (p.x - V.x) * V.px, (p.y - V.y) * V.px)
      g.rotate(-p.rz)
      g.scale(p.size * (Math.abs(c) < 0.06 ? 0.06 : c), p.size)
      g.fillStyle = '#fff'
      g.fill(shape, 'evenodd')
    },
    end: () => {},
  }
}
