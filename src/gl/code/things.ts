/**
 * The solid things in Beyond the Interface's world: his NN Design emblem in 3D, his Lexus page's Monterey circuit as a
 * road of code to drive, his Pirates of the Caribbean site with its own layers standing in depth, and a tunnel of his
 * Mazda kiosk's rings. Everything is made from his own files; the light, the road and the depth are made here.
 */
import * as T from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import EMBLEM from '../../ed/ui/emblem.json'
import TRACK from '../../ed/ui/track.json'
import type { PictureName } from './pictures'
import { raw, RAW_END } from './raw'

/** How far the camera stands: a height of 10 fills the view. */
export const D = 5 / Math.tan(Math.PI / 9)
const E = EMBLEM as unknown as { w: number; h: number; c: { p: [number, number][]; hole?: boolean }[] }
const TR = TRACK as unknown as [number, number][]
type Pictures = (n: PictureName) => T.Texture

const flat = (o: T.MeshBasicMaterialParameters) => raw(new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, ...o }))

function shapes() {
  const to = (p: [number, number][]) => p.map(([x, y]) => new T.Vector2((x - E.w / 2) / E.h, -(y - E.h / 2) / E.h))
  const within = (p: T.Vector2, q: T.Vector2[]) => {
    let r = false
    for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
      const a = q[i]
      const b = q[j]
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) r = !r
    }
    return r
  }
  const out = E.c.filter((c) => !c.hole).map((c) => ({ pts: to(c.p), s: new T.Shape(to(c.p)) }))
  for (const c of E.c)
    if (c.hole) {
      const p = to(c.p)
      out.find((o) => within(p[0], o.pts))?.s.holes.push(new T.Path(p))
    }
  return out.map((o) => o.s)
}

/** His emblem as a picture, for the code to take its light from. */
export function emblemPicture() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, 1024, 1024)
  const p = new Path2D()
  for (const k of E.c) {
    k.p.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](512 + ((x - E.w / 2) / E.h) * 880, 512 + ((y - E.h / 2) / E.h) * 880))
    p.closePath()
  }
  const l = g.createLinearGradient(100, 60, 900, 980)
  l.addColorStop(0, '#fff')
  l.addColorStop(0.5, '#c9c9c9')
  l.addColorStop(1, '#fff')
  g.fillStyle = l
  g.fill(p, 'evenodd')
  return new T.CanvasTexture(c)
}

export function emblem(R: T.WebGLRenderer) {
  // the studio it is lit in: soft lights around it, seen only in its metal
  const st = new T.Scene()
  st.background = new T.Color('#0d0d10')
  const light = (x: number, y: number, z: number, w: number, h: number, c: string, k: number) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    st.add(m)
  }
  light(0, 9, 3, 12, 3, '#fff', 7)
  light(-9, 1, 4, 2, 12, '#fff0cd', 9)
  light(9, -1, 2, 1.4, 12, '#f6f9ff', 5)
  light(3, -8, 5, 10, 1.2, '#ffe2a0', 2.6)
  light(0, 1, 10, 3, 5, '#fff', 1.1)
  const pm = new T.PMREMGenerator(R)
  const env = pm.fromScene(st, 0.03)
  pm.dispose()

  const block = new T.ExtrudeGeometry(shapes(), { depth: 0.11, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.009, bevelSegments: 4, curveSegments: 4 })
  block.translate(0, 0, -0.055)
  const face = raw(new T.MeshPhysicalMaterial({ color: '#fff', metalness: 0.7, roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.12, envMap: env.texture, envMapIntensity: 2.5, transparent: true }))
  const side = raw(new T.MeshPhysicalMaterial({ color: '#8d8778', metalness: 0.95, roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.12, envMap: env.texture, envMapIntensity: 2.5, transparent: true }))
  const g = new T.Group()
  const solid = new T.Mesh(toCreasedNormals(block, 0.62), [face, side])
  solid.renderOrder = 5
  g.add(solid)
  const line = (color: string) => raw(new T.LineBasicMaterial({ color, transparent: true, opacity: 0, depthTest: false }))
  const wire = line('#ffe9b0')
  const wires = new T.LineSegments(new T.EdgesGeometry(block, 12), wire)
  wires.renderOrder = 6
  const dots = raw(new T.PointsMaterial({ color: '#fff', size: 3.2, sizeAttenuation: false, transparent: true, opacity: 0, depthTest: false }))
  const points = new T.Points(new T.EdgesGeometry(block, 20), dots)
  points.renderOrder = 6
  const axes = new T.Group()
  const axis: (T.LineBasicMaterial | T.MeshBasicMaterial)[] = []
  for (const [c, x, y, z] of [['#ff4a4a', 0.95, 0, 0], ['#58e06a', 0, 0.95, 0], ['#4c8dff', 0, 0, 0.95]] as const) {
    const m = line(c)
    const tip = new T.Mesh(new T.ConeGeometry(0.022, 0.07, 12), flat({ color: c }))
    tip.position.set(x, y, z)
    if (x) tip.rotation.z = -Math.PI / 2
    if (z) tip.rotation.x = Math.PI / 2
    axis.push(m, tip.material)
    axes.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(x, y, z)]), m), tip)
  }
  axes.traverse((o) => void (o.renderOrder = 7))
  g.add(wires, points, axes)
  const ghosts = Array.from({ length: 6 }, () => {
    const o = new T.LineSegments(wires.geometry, line('#f1d58c'))
    o.renderOrder = 3
    return o
  })
  const key = new T.DirectionalLight('#fff', 4)
  key.position.set(3, 5, 9)
  const rim = new T.PointLight('#ffd98a', 60, 0, 2)
  const floor = new T.GridHelper(40, 40, '#f1d58c', '#7c683a')
  const fm = raw(floor.material as T.LineBasicMaterial)
  fm.transparent = true
  fm.opacity = 0
  fm.depthTest = false
  floor.renderOrder = 2
  return { g, face, side, wire, dots, axis, ghosts, key, rim, floor, floorMat: fm }
}

/** The corners as his page names them, and where on it each stands. */
const CORNERS: [string, number, number][] = [['TURN 1', 0.5, 0.96], ['ANDRETTI HAIRPIN', 0.7, 0.94], ['TURN 3', 0.48, 0.8], ['TURN 4', 0.46, 0.53], ['TURN 6', 0.92, 0.11], ['RAHAL STRAIGHT', 0.73, 0.07], ['TURN 7', 0.55, 0.06], ['TURN 8', 0.43, 0.04], ['TURN 8A', 0.41, 0.19], ['TURN 9', 0.28, 0.29], ['TURN 10', 0.23, 0.52], ['TURN 11', 0.13, 0.6]]

/** The Monterey circuit of his Lexus page (its line traced from it: track.json), at full size, to drive. */
export function circuit(atl: T.Texture, small: boolean) {
  const K = 95
  const flatCurve = new T.CatmullRomCurve3(TR.filter((_, i) => i % 5 === 0).map(([x, y]) => new T.Vector3((x - 0.5) * K * 1.13, 0, (y - 0.5) * K)), true, 'centripetal')
  const nearest = (c: T.CatmullRomCurve3, x: number, z: number) => {
    let best = 9e9
    let at = 0
    const p = new T.Vector3()
    for (let i = 0; i < 700; i++) {
      c.getPointAt(i / 700, p)
      const d = Math.hypot(p.x - x, p.z - z)
      if (d < best) {
        best = d
        at = i / 700
      }
    }
    return at
  }
  const where = (x: number, y: number): [number, number] => [(x - 0.5) * K * 1.13, (y - 0.5) * K]
  const u = Object.fromEntries(CORNERS.map(([n, x, y]) => [n, nearest(flatCurve, ...where(x, y))]))
  const pts: T.Vector3[] = []
  for (let i = 0; i < 260; i++) {
    const p = flatCurve.getPointAt(i / 260)
    const d = Math.abs(((i / 260 - u['TURN 7'] + 1.5) % 1) - 0.5)
    p.y = 7.5 * Math.exp(-Math.pow(d / 0.1, 2))
    pts.push(p)
  }
  if ((u['TURN 4'] - u['TURN 3'] + 1) % 1 >= 0.5) pts.reverse()
  const curve = new T.CatmullRomCurve3(pts, true)
  const across = (g: T.Vector3) => new T.Vector3(-g.z, 0, g.x)

  const n = 1100
  const P: number[] = []
  const Q: number[] = []
  const I: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = (i / n) % 1
    const p = curve.getPointAt(t)
    const s = across(curve.getTangentAt(t)).normalize()
    for (const k of [-1, 1]) {
      P.push(p.x + s.x * 2.1 * k, p.y, p.z + s.z * 2.1 * k)
      Q.push(i / n, (k + 1) / 2)
    }
    const a = i * 2
    if (i < n) I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(Q, 2))
  geo.setIndex(I)
  const U = { uA: { value: atl }, uL: { value: curve.getLength() }, uO: { value: 0 }, uT: { value: 0 } }
  const road = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
      vertexShader: 'varying vec2 vU; varying float vD; void main(){ vU = uv; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform sampler2D uA; uniform float uL, uO, uT; varying vec2 vU; varying float vD;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
void main(){ float s = vU.x * uL; float v = vU.y; vec2 q = vec2(v * 24., s / .27); vec2 id = floor(q), f = fract(q); float line = h(vec2(id.y, 3.)); float on = step(id.x, 2. + line * 22.) * step(1., id.x) * step(.16, h(id + 9.));
 float k = floor(h(id) * 90.) + 1.; float a = texture2D(uA, vec2((mod(k, 16.) + f.x) / 16., 1. - (floor(k / 16.) + 1. - f.y) / 6.)).a * on;
 float e = smoothstep(.945, .96, abs(v - .5) * 2.); float d = step(.5, fract(s / 3.2)) * (1. - smoothstep(.01, .018, abs(v - .5)));
 float fog = exp(-max(vD, 0.) * .028); float nearF = smoothstep(.2, 2.4, vD);
 vec3 c = vec3(.025, .024, .03) + vec3(1., .8, .42) * a * .8 * (1. - smoothstep(5., 26., vD)) + vec3(1., .97, .9) * e * 1.25 + vec3(1., .83, .45) * d * 1.1;
 float w = fract(s / 40. - uT * .9); c += vec3(1., .24, .1) * e * smoothstep(0., .05, w) * (1. - smoothstep(.05, .12, w)) * 2.;
 gl_FragColor = vec4(c * mix(.25, 1., fog), uO * nearF * clamp(fog * 1.8, 0., 1.));
 ${RAW_END} }`,
    }),
  )
  road.frustumCulled = false
  road.renderOrder = 3
  const g = new T.Group()
  g.add(road)

  // light streaming past
  const SN = small ? 340 : 520
  const sp = new Float32Array(SN * 6)
  const sc = new Float32Array(SN * 6)
  for (let i = 0; i < SN; i++) {
    const t = Math.random()
    const p = curve.getPointAt(t)
    const dir = curve.getTangentAt(t)
    const a = p.clone().addScaledVector(across(dir), (Math.random() < 0.5 ? -1 : 1) * (2.8 + Math.random() * 9))
    const b = a.clone().addScaledVector(dir, 1 + Math.random() * 3.4)
    const y = p.y + 0.1 + Math.pow(Math.random(), 2) * 6
    sp.set([a.x, y, a.z, b.x, y, b.z], i * 6)
    sc.set([0, 0, 0, ...(Math.random() < 0.2 ? [1, 0.2, 0.1] : [1, 0.84, 0.5])], i * 6)
  }
  const sg = new T.BufferGeometry()
  sg.setAttribute('position', new T.BufferAttribute(sp, 3))
  sg.setAttribute('color', new T.BufferAttribute(sc, 3))
  const streaks = raw(new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthTest: false }))
  const stream = new T.LineSegments(sg, streaks)
  stream.frustumCulled = false
  stream.renderOrder = 4
  g.add(stream)

  // the corners' names, standing at the roadside
  const marks = CORNERS.map(([name, x, y]) => ({ name, at: nearest(curve, ...where(x, y)) })).sort((a, b) => a.at - b.at)
  const signs = marks.map(({ name, at }, i) => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 128
    const x = c.getContext('2d')!
    x.font = '100px Anton, Impact, sans-serif'
    x.fillStyle = '#fff'
    x.fillText(name, 4, 106, 500)
    const m = flat({ map: new T.CanvasTexture(c), side: T.DoubleSide, color: i % 3 ? '#fff6e0' : '#f1d58c' })
    const o = new T.Mesh(new T.PlaneGeometry(6.4, 1.6), m)
    o.position.copy(curve.getPointAt((at + 0.004) % 1)).addScaledVector(across(curve.getTangentAt(at)), (i % 2 ? 1 : -1) * 6.2)
    o.position.y += 1.25
    const to = curve.getPointAt((at - 0.03 + 1) % 1)
    o.lookAt(to.x, o.position.y, to.z)
    o.renderOrder = 4
    g.add(o)
    return m
  })

  /** The sky of his Lexus page's road photograph, following the camera. */
  const S = { m: { value: null as T.Texture | null }, o: { value: 0 }, s: { value: 0 }, a: { value: 1 } }
  const sky = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: S,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D m; uniform float o, s, a; varying vec2 u;
void main(){ vec2 q = vec2(.5 + (u.x - .5) * .62 * a + s, .56 + u.y * .44); q.x = 1. - abs(mod(q.x, 2.) - 1.); vec3 c = pow(max(texture2D(m, q).rgb, vec3(0.)), vec3(1.25)) * vec3(1.2, .74, .52) * 1.05;
 float f = smoothstep(0., .16, u.y) * (1. - smoothstep(.62, 1., u.y)) * smoothstep(0., .1, u.x) * (1. - smoothstep(.9, 1., u.x)); gl_FragColor = vec4(c * f, o * f);
 ${RAW_END} }`,
    }),
  )
  sky.renderOrder = 0
  sky.frustumCulled = false
  const set = (o: number) => {
    U.uO.value = S.o.value = o
    streaks.opacity = o * 0.9
    signs.forEach((m) => (m.opacity = o))
    g.visible = sky.visible = o > 0.002
  }
  set(0)
  return { g, curve, U, marks, sky, S, set }
}

/** A layer of the Pirates site: where it stands at rest, and its material. */
export interface Layer {
  o: T.Mesh
  m: T.MeshBasicMaterial
  home: T.Vector3
}
/** His Pirates of the Caribbean site (Disney Entertainment), its own layers standing in depth. */
export function pirates(pic: Pictures) {
  const g = new T.Group()
  const k = 10.25 / 712
  const layer = (n: PictureName, x0: number, y0: number, w: number, h: number, z: number, order: number): Layer => {
    const s = (D - z) / D
    const m = flat({ map: pic(n) })
    const o = new T.Mesh(new T.PlaneGeometry(w * k * s, h * k * s), m)
    o.position.set((x0 + w / 2 - 733) * k * s, -(y0 + h / 2 - 386) * k * s, z)
    o.renderOrder = order
    g.add(o)
    return { o, m, home: o.position.clone() }
  }
  const U = { a: { value: pic('bgParks') }, b: { value: pic('bgActs') }, x: { value: 0 }, t: { value: 0 }, o: { value: 0 }, k: { value: 1 }, w: { value: new T.Vector4(0, 0, 1, 1) }, sea: { value: 1 } }
  const bg = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D a, b; uniform float x, t, o, k, sea; uniform vec4 w; varying vec2 u;
float n(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
void main(){ vec2 q = w.xy + u * w.zw; float band = smoothstep(.36, .42, q.y) * (1. - smoothstep(.49, .55, q.y)) * sea; q.x += sin(q.y * 190. + t * 2.1) * .0022 * band; q.y += sin(q.x * 70. + t * 1.3) * .0016 * band;
 float c = smoothstep(x * 1.5 - .5, x * 1.5 + .0001, u.x + (n(floor(u * vec2(90., 56.))) - .5) * .5); vec3 p = mix(texture2D(b, q).rgb, texture2D(a, q).rgb, x <= 0. ? 1. : (x >= 1. ? 0. : c));
 float fl = .5 + .5 * sin(t * 7.3) * sin(t * 3.1 + 1.); p = mix(p * (1.18 + .34 * fl), p, sea); p += vec3(1., .72, .3) * band * pow(max(n(floor(q * vec2(500., 300.)) + floor(t * 3.)), 0.), 60.) * .9; gl_FragColor = vec4(p * k, o);
 ${RAW_END} }`,
    }),
  )
  bg.renderOrder = 2
  bg.position.z = -7
  g.add(bg)
  const totem = layer('totem', 210, 80, 280, 512, 1.1, 5)
  const rooms = (['parks', 'acts', 'games'] as const).map((n) => layer(n, 476, 88, 760, 502, 0, 4))
  const deck = layer('deck', 0, 586, 1466, 231, 2.2, 6)
  const dial = layer('dial', 685, 597, 86, 86, 2.2, 7)
  // embers over the deck
  const N = 260
  const ep = new Float32Array(N * 3)
  const seed = Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random()])
  for (let i = 0; i < N; i++) ep.set([(Math.random() - 0.5) * 20, (Math.random() - 0.5) * 11, -5 + Math.random() * 11], i * 3)
  const eg = new T.BufferGeometry()
  eg.setAttribute('position', new T.BufferAttribute(ep, 3))
  const cv = document.createElement('canvas')
  cv.width = cv.height = 32
  const cx = cv.getContext('2d')!
  const rg = cx.createRadialGradient(16, 16, 0, 16, 16, 16)
  rg.addColorStop(0, '#fff')
  rg.addColorStop(0.3, 'rgba(255,220,140,.7)')
  rg.addColorStop(1, 'rgba(255,180,60,0)')
  cx.fillStyle = rg
  cx.fillRect(0, 0, 32, 32)
  const glow = raw(new T.PointsMaterial({ map: new T.CanvasTexture(cv), size: 0.11, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthTest: false, color: '#ffcf7a' }))
  const embers = new T.Points(eg, glow)
  embers.frustumCulled = false
  embers.renderOrder = 8
  g.add(embers)
  /** The pictures again, when they were let go and loaded anew. */
  const dress = () => {
    totem.m.map = pic('totem')
    deck.m.map = pic('deck')
    dial.m.map = pic('dial')
    ;(['parks', 'acts', 'games'] as const).forEach((n, i) => (rooms[i].m.map = pic(n)))
  }
  return { g, bg, U, totem, rooms, deck, dial, glow, embers, seed, k, dress }
}

/** A tunnel of his Mazda kiosk's rings. */
export function gates(pic: Pictures) {
  const g = new T.Group()
  const items: { o: T.Mesh; m: T.MeshBasicMaterial; i: number; n: PictureName }[] = []
  const add = (n: PictureName, w: number, h: number, i: number, x: number, z: number, ry: number) => {
    const m = flat({ map: pic(n), blending: T.AdditiveBlending })
    // the light runs out before the picture does, so no edge of it shows in the dark
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n vec2 e = min(vMapUv, 1. - vMapUv); diffuseColor.a *= smoothstep(0., .09, e.x) * smoothstep(0., .07, e.y);')
    }
    const o = new T.Mesh(new T.PlaneGeometry(w, h), m)
    o.position.set(x, 0, z)
    o.rotation.y = ry
    o.renderOrder = 3
    g.add(o)
    items.push({ o, m, i, n })
  }
  for (let i = 0; i < 11; i++) {
    add('k0', 6.6, 7.95, i, 0, -i * 7, 0)
    add('k1', 3.6, 4.8, i, -7.4, -i * 7 - 3, 0.9)
    add('k2', 3.6, 4.8, i, 7.4, -i * 7 - 3, -0.9)
  }
  const dm = flat({ map: pic('k0r'), blending: T.AdditiveBlending })
  const dial = new T.Mesh(new T.PlaneGeometry(4.7, 4.7), dm)
  dial.renderOrder = 4
  dial.position.z = 0.05
  g.add(dial)
  const dress = () => {
    items.forEach((q) => (q.m.map = pic(q.n)))
    dm.map = pic('k0r')
  }
  return { g, items, dial, dm, dress }
}
