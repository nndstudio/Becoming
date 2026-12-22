/**
 * His washes, alive (the approved boards, 2026-12-19: "the threshold over your own wash climbs in a shader, so every
 * edge is one of yours"): a treated work arrives as one of his clips of a blot blooming from one drop does. Its
 * arrival map (docs/qa/ed-treat.py `blooms`, from docs/qa/ed-clips.py) holds when his paint reaches each point; a
 * threshold climbs over it at the clip's own pace. Freshly reached paper is wet, the work half there behind a crisp
 * front a shade darker, then it dries to full strength, as in his clips. Colour and light only: nothing of the work is
 * displaced. Once it has arrived the plain image stands and the canvas goes. Loaded only when a work blooms (three.js
 * stays out of the first load); one renderer for the edition, and a new bloom finishes the last at once.
 */
import { gsap } from 'gsap'
import {
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoBlending,
  NoColorSpace,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Texture,
  Vector4,
  WebGLRenderer,
} from 'three'
import { drawn } from './frame'

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

// FRONT, DRY_AT, DRY and WET as docs/qa/ed-treat.py's sheet draws them (the moment's fraction of the whole bloom)
const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D map;
uniform sampler2D arr;
uniform float p;
uniform vec4 fit;
varying vec2 vUv;
const float FRONT = 0.03;
const float DRY_AT = 0.03;
const float DRY = 0.16;
const float WET = 0.55;
void main() {
  vec2 uv = vUv * fit.xy + fit.zw;
  vec4 c = texture2D(map, uv);
  float a = texture2D(arr, uv).r;
  float since = p * (1.0 + FRONT + DRY_AT + DRY) - a;
  float m = smoothstep(0.0, FRONT, since);
  float dry = smoothstep(DRY_AT, DRY_AT + DRY, since);
  float front = 4.0 * m * (1.0 - m);
  float k = m * mix(WET, 1.0, dry);
  gl_FragColor = vec4(c.rgb * (1.0 - 0.12 * front) * k, c.a * k);
}`

let renderer: WebGLRenderer | null = null
let failed = false
const scene = new Scene()
const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
// fit: where the picture lies in the canvas, as the page's <img> draws it (cover or fill; frame.ts drawn)
const uniforms = { map: { value: null as Texture | null }, arr: { value: null as Texture | null }, p: { value: 0 }, fit: { value: new Vector4(1, 1, 0, 0) } }
const material = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, blending: NoBlending, transparent: true, depthTest: false })
scene.add(new Mesh(new PlaneGeometry(2, 2), material))

let current: { tween: gsap.core.Tween; done: () => void } | null = null

const wait = (ms: number) => new Promise<null>((done) => window.setTimeout(() => done(null), ms))

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image()
    im.decoding = 'async'
    im.onload = () => resolve(im)
    im.onerror = reject
    im.src = src
  })

function texture(im: HTMLImageElement, mips: boolean) {
  const t = new Texture(im)
  t.colorSpace = NoColorSpace
  t.premultiplyAlpha = true
  t.generateMipmaps = mips
  t.minFilter = mips ? LinearMipmapLinearFilter : LinearFilter
  t.magFilter = LinearFilter
  t.needsUpdate = true
  return t
}

/** Which bloom has the one canvas now. */
let runs = 0

function context() {
  if (renderer || failed) return renderer
  try {
    // the context asked for first, so a browser without WebGL 2 fades the work in without three.js logging an error
    const canvas = document.createElement('canvas')
    const attrs: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }
    const gl = canvas.getContext('webgl2', attrs)
    if (!gl) {
      failed = true
      return null
    }
    renderer = new WebGLRenderer({ ...attrs, canvas, context: gl })
    renderer.setClearColor(0x000000, 0)
    renderer.domElement.className = 'w-bloom'
    renderer.domElement.addEventListener('webglcontextlost', () => {
      current?.done()
      renderer = null
      failed = true
    })
  } catch {
    failed = true
  }
  return renderer
}

/** Can this browser bloom? (No: the edition fades the work in instead.) */
export const canBloom = () => !!context()

/**
 * The work in `img` (inside `layer`, which the canvas covers while it runs) arrives through the map at `arrSrc` over
 * `duration` seconds. Resolves when the plain image stands.
 */
export async function bloom(layer: HTMLElement, img: HTMLImageElement, arrSrc: string, duration = 2.2): Promise<void> {
  current?.done()
  const r = context()
  img.style.opacity = '0'
  const show = () => {
    img.style.opacity = ''
  }
  if (!r) return show()
  let map: HTMLImageElement
  let arrIm: HTMLImageElement
  try {
    // a detached copy (from the cache): three sizes the mipmaps by an image's width, which for the page's own <img> is
    // its size on screen, so on a wide screen it asked for more levels than the picture has and drew nothing
    const both = await Promise.race([Promise.all([load(img.currentSrc || img.src), load(arrSrc)]), wait(2500)])
    // not loaded in 2.5 s: the work is shown as it comes, without the bloom
    if (!both) return show()
    ;[map, arrIm] = both
  } catch {
    return show()
  }
  if (!layer.isConnected) return show()
  current?.done()
  const w = layer.offsetWidth
  const h = layer.offsetHeight
  if (!w || !h) return show()
  const tMap = texture(map, true)
  const tArr = texture(arrIm, false)
  uniforms.map.value = tMap
  uniforms.arr.value = tArr
  uniforms.p.value = 0
  const d = drawn(img, map.naturalWidth, map.naturalHeight, w, h)
  uniforms.fit.value.set(w / d.w, h / d.h, -d.x / d.w, 1 - h / d.h + d.y / d.h)
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1))
  r.setSize(w, h, false)
  const canvas = r.domElement
  runs += 1
  layer.append(canvas)
  const draw = () => r.render(scene, camera)
  draw()
  return new Promise<void>((resolve) => {
    let finished = false
    const done = () => {
      if (finished) return
      finished = true
      const p = uniforms.p.value
      tween.kill()
      show()
      // the picture is painted beneath before the canvas goes: at once, the work blinked out for a frame. A new bloom
      // takes the canvas itself, and is left alone.
      const turn = (runs += 1)
      const off = () => turn === runs && canvas.parentNode === layer && canvas.remove()
      if (p === 1) void Promise.race([img.decode().catch(() => undefined), wait(400)]).then(() => requestAnimationFrame(() => requestAnimationFrame(off)))
      else off()
      tMap.dispose()
      tArr.dispose()
      if (current?.done === done) current = null
      resolve()
    }
    // at the clip's own pace (the map holds it: the drop forming quickly, the front slowing as it spreads)
    const tween = gsap.to(uniforms.p, { value: 1, duration, ease: 'none', onUpdate: draw, onComplete: done })
    current = { tween, done }
  })
}
