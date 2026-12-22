/**
 * Shared building blocks for the chapter scenes. Imperative on purpose: each
 * scene updates its camera first and then its objects, in one useFrame, so a
 * hung work is always exactly fronto-parallel to the camera that sees it.
 */
import { heartEnvelope } from '../audio/heart'
import * as THREE from 'three'
import { ARTWORKS, type ArtworkId, type Palette } from '../content/story'
import { LIFE, type Effect } from '../content/life'
import { clipFile, motionOf } from '../content/motion'
import { shaders } from './shaders'
import { stage } from './store'

export const FOV = 32
export const TAN_HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
export const WALL_Z = -1.6
export const SHADOW_OFFSET = new THREE.Vector2(0.16, -0.22)
const PANEL_DEPTH = 0.05
const EDGE_COLOR = new THREE.Color('#1b1a18')

/**
 * One source pixel may cover at most this many device pixels. The parallax
 * margin keeps the bound true while the camera breathes around its rest pose.
 */
export const MAX_MAGNIFICATION = 1
const PARALLAX_MARGIN = 0.96

// The type system (fonts.css), for type drawn into the scenes.
export const FONT_IDENTITY = "'Archivo Black', 'Arial Black', sans-serif"
export const FONT_CHAPTER = "'Anton', Impact, sans-serif"
export const FONT_DISPLAY = "'Bodoni Moda', Didot, Georgia, serif"
export const FONT_GROTESK = "'Space Grotesk', 'Helvetica Neue', Arial, sans-serif"

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const smooth = (t: number) => {
  const x = clamp01(t)
  return x * x * x * (x * (x * 6 - 15) + 10)
}
export const damp = THREE.MathUtils.damp

export function cropAspect(id: ArtworkId) {
  const a = ARTWORKS[id]
  const [u0, v0, u1, v1] = a.crop
  return ((u1 - u0) * a.width) / ((v1 - v0) * a.height)
}
export function nativeHeight(id: ArtworkId) {
  const a = ARTWORKS[id]
  return (a.crop[3] - a.crop[1]) * a.height
}

/** Visible world height at a depth along the view axis. */
export const visibleHeight = (depth: number) => 2 * depth * TAN_HALF

/**
 * Size of a hung work, in world units: as large as the composition asks
 * (maxW × maxH) but never larger than its native pixels on this display,
 * seen from `depth` along the camera's axis.
 */
export function fitArt(id: ArtworkId, depth: number, maxW: number, maxH: number, canvasPxH: number) {
  const aspect = cropAspect(id)
  const nativeMax = ((nativeHeight(id) * visibleHeight(depth)) / canvasPxH) * MAX_MAGNIFICATION * PARALLAX_MARGIN
  const h = Math.min(maxH, maxW / aspect, nativeMax)
  return { w: h * aspect, h }
}

// ---------------------------------------------------------------------------
// Camera rig: a rest pose, an arrival move, a departure move, and breathing.
// Arrival and departure offsets must never bring the camera closer to the
// work than its rest pose (that would magnify the artwork).

export interface Shot {
  pos: THREE.Vector3
  target: THREE.Vector3
  /** Offset the camera arrives from (added at enter = 0). */
  arrive: THREE.Vector3
  /** Offset the camera leaves towards (added at exit = 1). */
  depart: THREE.Vector3
  /** Pointer parallax in world units. */
  parallax: number
}

const tmpV = new THREE.Vector3()
const tmpT = new THREE.Vector3()

export function placeCamera(camera: THREE.PerspectiveCamera, shot: Shot, enter: number, exit: number, look: { x: number; y: number }, reduced: boolean) {
  const a = reduced ? 0 : 1 - smooth(enter)
  const d = reduced ? 0 : smooth(exit)
  tmpV.copy(shot.pos).addScaledVector(shot.arrive, a).addScaledVector(shot.depart, d)
  const px = reduced ? 0 : look.x * shot.parallax
  const py = reduced ? 0 : look.y * shot.parallax * 0.6
  tmpV.x += px
  tmpV.y += py
  tmpT.copy(shot.target).addScaledVector(shot.arrive, a * 0.35).addScaledVector(shot.depart, d * 0.35)
  tmpT.x += px * 0.25
  tmpT.y += py * 0.25
  camera.position.copy(tmpV)
  camera.lookAt(tmpT)
  camera.updateMatrixWorld()
}

/** Depth of a world point along a (rest) view axis. */
export function depthAlong(pos: THREE.Vector3, target: THREE.Vector3, point: THREE.Vector3) {
  const f = tmpV.copy(target).sub(pos).normalize()
  return tmpT.copy(point).sub(pos).dot(f)
}

/**
 * The world position of a point seen at viewport fraction (fx, fy) — centre is
 * (0, 0), edges ±0.5 — at `depth` along the rest view of `shot`.
 */
export function pointInView(shot: Shot, aspect: number, fx: number, fy: number, depth: number, out = new THREE.Vector3()) {
  const f = new THREE.Vector3().copy(shot.target).sub(shot.pos).normalize()
  const right = new THREE.Vector3().crossVectors(f, THREE.Object3D.DEFAULT_UP).normalize()
  const up = new THREE.Vector3().crossVectors(right, f)
  const vh = visibleHeight(depth)
  return out
    .copy(shot.pos)
    .addScaledVector(f, depth)
    .addScaledVector(right, fx * vh * aspect)
    .addScaledVector(up, fy * vh)
}

// ---------------------------------------------------------------------------
// Textures

export function configureTexture(t: THREE.Texture, gl: THREE.WebGLRenderer) {
  if (t.userData.configured) return t
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.userData.configured = true
  t.needsUpdate = true
  return t
}

// ---------------------------------------------------------------------------
// A hung work: the pristine artwork plus its mount edge.

const CORNERS = [
  [-0.5, 0.5],
  [0.5, 0.5],
  [0.5, -0.5],
  [-0.5, -0.5],
] as const

export interface Mount {
  group: THREE.Group
  art: ArtworkId
  w: number
  h: number
  center: THREE.Vector3
  /** The art material's uniforms (a living work drives its own here). */
  uniforms: Record<string, THREE.IUniform>
  update(camera: THREE.Camera, center: THREE.Vector3, w: number, h: number): void
  /** Swap in a texture loaded after the mount was made. */
  setTexture(texture: THREE.Texture): void
  /** Publish the projected rectangle as CSS variables on `[data-rect=key]`. */
  publish(camera: THREE.Camera, width: number, height: number, dpr: number): void
}

const debugRects: Record<string, unknown> = {}
if (import.meta.env.DEV) (window as unknown as { __rects: unknown }).__rects = debugRects

// ---------------------------------------------------------------------------
// Living works (content/life.ts). Every mounted work with a recipe is drawn
// by shaders.life; the clock, the audio level, the visitor's lean and the
// on/off switch are shared by all of them and set once a frame (Stage).

const LIFE_OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('life') === 'off'
export const LIFE_U = {
  uTime: { value: 0 },
  uLive: { value: 0 },
  uAudio: { value: 0 },
  uLean: { value: new THREE.Vector2() },
  /** The heart's swell (audio/heart.ts), 0..1. */
  uBeat: { value: 0 },
}
export function updateLife(time: number, dt: number, reduced: boolean, rms: number) {
  // DEV: QA can hold the living works' clock to record smooth frames.
  const qa = import.meta.env.DEV ? (window as unknown as { __lifeTime?: number }).__lifeTime : undefined
  LIFE_U.uTime.value = qa ?? time
  LIFE_U.uLive.value = reduced || LIFE_OFF ? 0 : damp(LIFE_U.uLive.value, 1, 1.5, dt)
  LIFE_U.uAudio.value = damp(LIFE_U.uAudio.value, rms, 6, dt)
  LIFE_U.uBeat.value = reduced || LIFE_OFF ? 0 : heartEnvelope()
  LIFE_U.uLean.value.set(damp(LIFE_U.uLean.value.x, look.x, 1.2, dt), damp(LIFE_U.uLean.value.y, look.y, 1.2, dt))
}

const MAX_EFFECTS = 8
/**
 * A work's generated motion (content/motion.ts), when the artist has supplied one: a muted, looping, inline film. It is
 * opened when the work is first drawn, plays only while it is being drawn, and gives its memory back once it has not
 * been seen for a while; the painting stays until the film has a picture to show, and again whenever it has none. (All
 * nine used to be opened and played with the stage, whatever was on the screen: more than an iPhone can decode at once,
 * and it went black after the way in, 2026-12-22.)
 */
interface Clip {
  src: string
  /** What the shader reads, shared by every mount of the work. */
  map: { value: THREE.VideoTexture | null }
  has: { value: number }
  v: HTMLVideoElement | null
  /** When the work was last drawn, and when its film may next be asked to play (ms). */
  seen: number
  ask: number
  /** When it was first wanted: the painting waits still for its film this long, then lives by its own recipe. */
  since: number
}
const CLIP_WAIT = 4000
const clips = new Map<ArtworkId, Clip | null>()
/** Films playing at once: a phone has few decoders. */
const CLIPS = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 2 : 6
const CLIP_REST = 900 // ms unseen before a film is paused
const CLIP_DROP = 12000 // ms unseen before its file and its texture are let go
let clipTimer = 0

function clipOf(art: ArtworkId): Clip | null {
  const had = clips.get(art)
  if (had !== undefined) return had
  const m = motionOf(art)
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const clip = !m || LIFE_OFF || reduced || typeof document === 'undefined' ? null : { src: `${import.meta.env.BASE_URL}${clipFile(m)}`, map: { value: null }, has: { value: 0 }, v: null, seen: 0, ask: 0, since: 0 }
  clips.set(art, clip)
  return clip
}

/** The work is being drawn now (its material's onBeforeRender). */
export function clipSeen(art: ArtworkId) {
  const c = clipOf(art)
  if (!c || document.hidden) return
  const now = performance.now()
  const dt = Math.min(100, now - c.seen)
  c.seen = now
  if (!clipTimer) clipTimer = window.setInterval(clipRound, 300)
  if (!c.v) {
    const v = document.createElement('video')
    v.muted = true
    v.defaultMuted = true
    v.loop = true
    v.playsInline = true
    v.setAttribute('playsinline', '')
    v.crossOrigin = 'anonymous'
    v.preload = 'auto'
    c.v = v
    c.ask = 0
    c.since = now
  }
  const v = c.v
  if (v.paused && now >= c.ask && [...clips.values()].filter((x) => x?.v && !x.v.paused).length < CLIPS) {
    c.ask = now + 2000 // refused (a phone saving power): asked again a little later, the painting meanwhile
    if (!v.getAttribute('src')) v.src = c.src
    void v.play().catch(() => undefined)
  }
  if (!c.map.value && !v.paused && v.readyState >= 3 && v.currentTime > 0) {
    const t = new THREE.VideoTexture(v)
    t.colorSpace = THREE.SRGBColorSpace
    t.minFilter = THREE.LinearFilter
    t.generateMipmaps = false
    t.needsUpdate = true
    c.map.value = t
  }
  c.has.value = c.map.value ? Math.min(1, c.has.value + dt / 600) : now - c.since < CLIP_WAIT ? 1e-6 : 0
}

/** Rests the films nobody sees, and lets go of those not seen for long. */
function clipRound() {
  const now = performance.now()
  let any = false
  for (const c of clips.values()) {
    if (!c?.v) continue
    any = true
    const unseen = now - c.seen
    if (unseen > CLIP_REST && !c.v.paused) {
      c.v.pause()
      c.ask = 0
    }
    if (unseen > CLIP_DROP) {
      c.has.value = 0
      c.map.value?.dispose()
      c.map.value = null
      c.v.pause()
      c.v.removeAttribute('src')
      c.v.load()
      c.v = null
    }
  }
  if (!any) {
    window.clearInterval(clipTimer)
    clipTimer = 0
  }
}
const RAD = Math.PI / 180
export function lifeUniforms(art: ArtworkId): Record<string, THREE.IUniform> | null {
  const recipe = LIFE[art]
  if (!recipe || recipe.effects.length === 0) return null
  const a = ARTWORKS[art]
  const clip = clipOf(art)
  const K: number[] = Array.from({ length: MAX_EFFECTS }, () => 0)
  const A = Array.from({ length: MAX_EFFECTS }, () => new THREE.Vector4())
  const B = Array.from({ length: MAX_EFFECTS }, () => new THREE.Vector4())
  const C = Array.from({ length: MAX_EFFECTS }, () => new THREE.Vector4())
  const effects = recipe.effects.slice(0, MAX_EFFECTS)
  effects.forEach((e: Effect, i) => {
    switch (e.kind) {
      case 'breathe':
        K[i] = 1
        A[i].set(e.at[0], e.at[1], e.r[0], e.r[1])
        B[i].set(e.amp, e.speed, e.lean ?? 0, 0)
        C[i].set(e.phase ?? 0, 0, 0, 0)
        break
      case 'flow':
        K[i] = 2
        A[i].set(e.at[0], e.at[1], e.r[0], e.r[1])
        B[i].set(e.amp, e.scale, e.speed, e.angle * RAD)
        C[i].set(e.cross ?? 0.5, e.seed ?? 0, 0, 0)
        break
      case 'haze':
        K[i] = 3
        A[i].set(e.at[0], e.at[1], e.r[0], e.r[1])
        B[i].set(e.amp, e.scale, e.speed, 0)
        break
      case 'rays':
        K[i] = 4
        A[i].set(e.at[0], e.at[1], e.rIn, e.rOut)
        B[i].set(e.speed, e.y?.[0] ?? 0, e.y?.[1] ?? 1, 0)
        C[i].set(e.hue?.[0] ?? 14, e.hue?.[1] ?? 58, 0, 0)
        break
      case 'glint':
        K[i] = 5
        A[i].set(...e.box)
        B[i].set(e.period, e.width ?? 0.05, e.light ?? 0.55, e.slope ?? 0.5)
        C[i].set(e.gain ?? 0.45, 0, 0, 0)
        break
      case 'beat':
        K[i] = 7
        A[i].set(e.at[0], e.at[1], e.r[0], e.r[1])
        B[i].set(e.amp, e.light, 0, 0)
        C[i].set(e.hue[0], e.hue[1], 0, 0)
        break
      case 'pulse':
        K[i] = 6
        A[i].set(e.at[0], e.at[1], e.r[0], e.r[1])
        B[i].set(e.hue[0], e.hue[1], e.sat ?? 0.3, e.speed)
        C[i].set(e.amp, e.scale, e.angle * RAD, 0)
        break
    }
  })
  const keep = Array.from({ length: 3 }, (_, i) => {
    const k = recipe.keep?.[i]
    return k ? new THREE.Vector4(k.at[0], k.at[1], k.r[0], k.r[1]) : new THREE.Vector4()
  })
  return {
    ...LIFE_U,
    // Per work: the living collection's gain and clock (gl/living.ts), and a
    // supplied generated-motion clip (content/motion.ts), if any.
    uGain: { value: 1 },
    uPhase: { value: 0 },
    uMotion: clip?.map ?? { value: null },
    uHasMotion: clip?.has ?? { value: 0 },
    uMotionSide: { value: clip && motionOf(art)?.alpha === 'side' ? 1 : 0 },
    uAR: { value: a.height / a.width },
    uN: { value: effects.length },
    uK: { value: K },
    uA: { value: A },
    uB: { value: B },
    uC: { value: C },
    uKeep: { value: keep },
    // The motion gallery's current act (content/sequences.ts, set by gl/living.ts).
    uSeq: { value: new THREE.Vector4() },
    uSeqF: { value: new THREE.Vector4(0.5, 0.5, 1, 0) },
  }
}

/**
 * Every work with a recipe in content/life.ts comes to life (shaders.life).
 * `life`: a bespoke living treatment living treatment (a fragment shader with extra
 * uniforms) drawn in place of the plain single-sample art shader.
 */
export function createMount(art: ArtworkId, texture: THREE.Texture, rectKey: string, life?: { fragment: string; uniforms: Record<string, THREE.IUniform> }): Mount {
  const a = ARTWORKS[art]
  if (!life) {
    const u = lifeUniforms(art)
    if (u) life = { fragment: shaders.life.fragment, uniforms: u }
  }
  const artMat = new THREE.ShaderMaterial({
    vertexShader: shaders.art.vertex,
    fragmentShader: life?.fragment ?? shaders.art.fragment,
    uniforms: { uMap: { value: texture }, uCrop: { value: new THREE.Vector4(...a.crop) }, uCutout: { value: 'cutout' in a && a.cutout ? 1 : 0 }, ...life?.uniforms },
    transparent: 'cutout' in a && !!a.cutout,
  })
  if (life) artMat.onBeforeRender = () => clipSeen(art)
  const edgeMat = new THREE.ShaderMaterial({
    vertexShader: shaders.edge.vertex,
    fragmentShader: shaders.edge.fragment,
    uniforms: { uEdge: { value: EDGE_COLOR } },
  })
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), artMat)
  const edge = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), edgeMat)
  edge.position.z = -PANEL_DEPTH / 2 - 0.002
  const group = new THREE.Group()
  group.add(edge, plane)
  // A cut-out hangs without a mount: no panel edge behind it.
  edge.visible = !('cutout' in a && a.cutout)

  let el: HTMLElement | null = null
  const last = [0, 0, 0, 0]
  const v = new THREE.Vector3()

  const mount: Mount = {
    group,
    art,
    w: 1,
    h: 1,
    center: new THREE.Vector3(),
    uniforms: artMat.uniforms,
    update(camera, center, w, h) {
      mount.w = w
      mount.h = h
      mount.center.copy(center)
      group.position.copy(center)
      group.quaternion.copy(camera.quaternion)
      plane.scale.set(w, h, 1)
      edge.scale.set(w, h, PANEL_DEPTH)
      group.updateMatrixWorld()
    },
    setTexture(texture) {
      artMat.uniforms.uMap.value = texture
    },
    publish(camera, width, height, dpr) {
      let l = Infinity,
        r = -Infinity,
        t = Infinity,
        b = -Infinity
      const corners = CORNERS.map(([cx, cy]) => {
        v.set(cx, cy, 0).applyMatrix4(plane.matrixWorld).project(camera)
        const px = ((v.x + 1) / 2) * width
        const py = ((1 - v.y) / 2) * height
        l = Math.min(l, px)
        r = Math.max(r, px)
        t = Math.min(t, py)
        b = Math.max(b, py)
        return [px, py]
      })
      if (Math.abs(last[0] - l) + Math.abs(last[1] - t) + Math.abs(last[2] - r) + Math.abs(last[3] - b) > 0.5) {
        last[0] = l
        last[1] = t
        last[2] = r
        last[3] = b
        if (!el || !el.isConnected) el = document.querySelector(`[data-rect="${rectKey}"]`)
        if (el) {
          el.style.setProperty('--art-l', `${l.toFixed(1)}px`)
          el.style.setProperty('--art-t', `${t.toFixed(1)}px`)
          el.style.setProperty('--art-r', `${r.toFixed(1)}px`)
          el.style.setProperty('--art-b', `${b.toFixed(1)}px`)
        }
      }
      if (import.meta.env.DEV) {
        const pxH = Math.hypot(corners[3][0] - corners[0][0], corners[3][1] - corners[0][1]) * dpr
        debugRects[rectKey] = { art, corners, dpr, magnification: pxH / nativeHeight(art) }
      }
    },
  }
  group.userData.mount = mount
  return mount
}

// ---------------------------------------------------------------------------
// The wall

export interface Wall {
  mesh: THREE.Mesh
  u: {
    uTop: { value: THREE.Color }
    uBottom: { value: THREE.Color }
    uSpan: { value: number }
    uLight: { value: number }
    uArts: { value: THREE.Vector4[] }
    uArtCount: { value: number }
    uShadowOffset: { value: THREE.Vector2 }
    uShadow: { value: number }
    uPool: { value: THREE.Vector4 }
    uPoolColor: { value: THREE.Color }
    uSpot: { value: THREE.Vector4 }
    uPattern: { value: number }
    uShaft: { value: THREE.Vector4 }
    uWindow: { value: THREE.Vector4 }
    uWindowGain: { value: number }
    uWindowColor: { value: THREE.Color }
    uSlide: { value: THREE.Vector2 }
    uArch: { value: THREE.Vector4 }
    uArchGain: { value: number }
    uHorizon: { value: THREE.Vector4 }
    uSea: { value: THREE.Color }
    uTime: { value: number }
  }
  /** Copy hung works' positions into the wall's shadow list. */
  setArts(mounts: Mount[]): void
}

/** Works whose cast shadows the wall draws (matches uArts[] in wall.frag). */
const MAX_SHADOWS = 12

export function createWall(palette: Palette, opts: { span?: number; light?: number } = {}): Wall {
  const u: Wall['u'] = {
    uTop: { value: new THREE.Color(palette.wallTop) },
    uBottom: { value: new THREE.Color(palette.wallBottom) },
    uSpan: { value: opts.span ?? 4 },
    uLight: { value: opts.light ?? 1 },
    uArts: { value: Array.from({ length: MAX_SHADOWS }, () => new THREE.Vector4()) },
    uArtCount: { value: 0 },
    uShadowOffset: { value: SHADOW_OFFSET.clone() },
    uShadow: { value: 1 },
    uPool: { value: new THREE.Vector4(0, 0, 1, 0) },
    uPoolColor: { value: new THREE.Color(1, 1, 1) },
    uSpot: { value: new THREE.Vector4(0, 0, 1, 0) },
    uPattern: { value: 0 },
    uShaft: { value: new THREE.Vector4(0, 1, 10, 0) },
    uWindow: { value: new THREE.Vector4(0, 0, 1, 1) },
    uWindowGain: { value: 0 },
    uWindowColor: { value: new THREE.Color(1, 1, 1) },
    uSlide: { value: new THREE.Vector2(0, 0) },
    uArch: { value: new THREE.Vector4(0, 0, 0.2, 1) },
    uArchGain: { value: 0 },
    uHorizon: { value: new THREE.Vector4(0, 0.1, 0, 0) },
    uSea: { value: new THREE.Color('#9fb6bd') },
    uTime: { value: 0 },
  }
  const mat = new THREE.ShaderMaterial({
    vertexShader: shaders.wall.vertex,
    fragmentShader: shaders.wall.fragment,
    uniforms: u as unknown as Record<string, THREE.IUniform>,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(90, 56), mat)
  mesh.position.z = WALL_Z
  mesh.renderOrder = -10
  return {
    mesh,
    u,
    setArts(mounts) {
      // Shadows are cast onto the wall plane: project each work's centre
      // along the light (the cast offset already encodes its direction).
      mounts.slice(0, MAX_SHADOWS).forEach((m, i) => u.uArts.value[i].set(m.center.x, m.center.y, m.w / 2, m.h / 2))
      u.uArtCount.value = Math.min(MAX_SHADOWS, mounts.length)
    },
  }
}

// ---------------------------------------------------------------------------
// Dimensional typography: set in canvas with the site's own type, placed in
// space as a plane. The accessible text always lives in the HTML.

export interface TypeOptions {
  text: string
  font?: string
  weight?: number | string
  style?: string
  color: string
  /** Outline instead of fill (line width in em). */
  stroke?: number
  /** Letter spacing in em. */
  tracking?: number
  /** World height of one em. */
  height: number
  /** Texture pixels per em. */
  px?: number
  opacity?: number
}

export function createType(o: TypeOptions) {
  const px = Math.round(o.px ?? 256)
  const font = `${o.style ?? 'normal'} ${o.weight ?? 400} ${px}px ${o.font ?? FONT_DISPLAY}`
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  ctx.font = font
  const tracking = (o.tracking ?? 0) * px
  ;(ctx as unknown as { letterSpacing: string }).letterSpacing = `${tracking}px`
  const m = ctx.measureText(o.text)
  const pad = Math.ceil(px * 0.12)
  const w = Math.ceil(m.width + pad * 2 + Math.abs(tracking))
  const h = Math.ceil(px * 1.25 + pad * 2)
  canvas.width = w
  canvas.height = h
  ctx.font = font
  ;(ctx as unknown as { letterSpacing: string }).letterSpacing = `${tracking}px`
  ctx.textBaseline = 'alphabetic'
  const baseline = pad + px * 0.98
  if (o.stroke) {
    ctx.lineWidth = o.stroke * px
    ctx.strokeStyle = o.color
    ctx.strokeText(o.text, pad, baseline)
  } else {
    ctx.fillStyle = o.color
    ctx.fillText(o.text, pad, baseline)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  // Kinetic type: the glyphs rise into the plane from below its edge (uReveal
  // 0 → 1, a masked reveal in space), and a band of light can pass along them
  // (uSweep, in the plane's width, with uGlow its colour).
  const u = {
    map: { value: tex },
    uOpacity: { value: o.opacity ?? 1 },
    uReveal: { value: 1 },
    uSweep: { value: -1 },
    uSweepGain: { value: 0 },
    uGlow: { value: new THREE.Color('#fff4dc') },
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform float uOpacity, uReveal, uSweep, uSweepGain;
      uniform vec3 uGlow;
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv;
        uv.y += 1.0 - uReveal;
        if (uv.y < 0.0 || uv.y > 1.0) discard;
        vec4 c = texture2D(map, uv);
        float band = exp(-pow((vUv.x - uSweep) * 5.0, 2.0)) * uSweepGain;
        c.rgb = mix(c.rgb, uGlow, clamp(band, 0.0, 1.0));
        gl_FragColor = vec4(c.rgb, c.a * uOpacity);
        #include <colorspace_fragment>
      }`,
  })
  const scale = o.height / px
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * scale, h * scale), mat)
  // Anchor at the left of the baseline, like set type.
  mesh.geometry.translate((w * scale) / 2 - pad * scale, -(h * scale) / 2 + baseline * scale, 0)
  return { mesh, width: m.width * scale, em: o.height, u }
}

/** A staggered 0..1 for the i-th of n items within a 0..1 progress. */
export function stagger(t: number, i: number, n: number, spread = 0.5) {
  const start = n > 1 ? (i / (n - 1)) * spread : 0
  return smooth((t - start) / (1 - spread))
}

/** Pixels per em that keep set type crisp for a given share of the viewport height. */
export function typePx(share: number) {
  return Math.min(1024, Math.ceil(window.innerHeight * Math.min(2, window.devicePixelRatio || 1) * share * 1.15))
}

/** Pointer for the camera, damped (shared across scenes). */
export const look = { x: 0, y: 0 }
export function updateLook(dt: number, reduced: boolean) {
  look.x = damp(look.x, reduced ? 0 : stage.pointer.x, 2.2, dt)
  look.y = damp(look.y, reduced ? 0 : stage.pointer.y, 2.2, dt)
}

/**
 * A monumental chapter word set on a plane between the work and the wall: a
 * tonal watermark in the room's own colours. It sits behind the work in depth,
 * so the work occludes it and is never covered. Each scene drives its motion.
 */
export function createGhost(text: string, P: Palette, k = 0.1, glow?: string) {
  const c = new THREE.Color(P.wallTop).lerp(new THREE.Color(P.wallBottom), 0.45).lerp(new THREE.Color(P.ink), k)
  const t = createType({ text, font: FONT_CHAPTER, weight: 400, color: `#${c.getHexString()}`, tracking: -0.005, height: 1, px: typePx(0.46) })
  t.mesh.renderOrder = -1
  if (glow) t.u.uGlow.value.set(glow)
  const ghost = {
    ...t,
    /** Left baseline at view fraction (fx, fy) at depth; em in world units; vertical reads bottom to top. */
    place(camera: THREE.Camera, shot: Shot, aspect: number, fx: number, fy: number, depth: number, em: number, vertical = false) {
      pointInView(shot, aspect, fx, fy, depth, t.mesh.position)
      t.mesh.quaternion.copy(camera.quaternion)
      if (vertical) t.mesh.rotateZ(Math.PI / 2)
      t.mesh.scale.setScalar(em)
    },
  }
  return ghost
}
