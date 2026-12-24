/**
 * Thousands of characters of code. Each is a tile: it flies in from the dark, takes its place in the text, takes the
 * colour of the picture there, and becomes that piece of the picture; or it stays a letter and draws his emblem and the
 * brands' names. `uP`: 0 loose, about 0.55 in place as code, 1 the picture. `uM`: picture A turning into picture B.
 */
import * as T from 'three'
import { RAW_END } from './raw'

const CH = ' {}()[]<>/=;:.,#$@&|!?+-*_"\'0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
const COLS = 16

/** The characters, drawn once: 16 across, 6 down. */
export function atlas() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 768
  const g = c.getContext('2d')!
  const w = c.width / COLS
  const h = c.height / 6
  g.fillStyle = '#fff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = `700 ${h * 0.74}px ui-monospace, Menlo, Consolas, monospace`
  ;[...CH].forEach((k, i) => g.fillText(k, ((i % COLS) + 0.5) * w, (Math.floor(i / COLS) + 0.53) * h))
  const t = new T.CanvasTexture(c)
  t.minFilter = T.LinearMipmapLinearFilter
  t.anisotropy = 4
  return t
}
const codeOf = (k: string) => Math.max(0, CH.indexOf(k))

export function tiles(tex: T.Texture) {
  const v4 = (x = 0, y = 0, z = 1, w = 1) => ({ value: new T.Vector4(x, y, z, w) })
  const pic = () => ({ value: null as T.Texture | null })
  const n = (value: number) => ({ value })
  const U = {
    uAtlas: { value: tex },
    uA: pic(), uB: pic(), uRA: v4(), uRB: v4(), uWA: v4(), uWB: v4(), uDA: v4(-9, 0, -9, 0), uDB: v4(-9, 0, -9, 0), uAsA: n(0), uAsB: n(0),
    uV: { value: new T.Vector2(1, 1) }, uCell: { value: new T.Vector2(1, 1) }, uPt: { value: new T.Vector3(9, 9, 0) },
    uP: n(0), uM: n(0), uT: n(0), uStr: n(0), uRel: n(0), uAmb: n(0.2), uFade: n(1), uBoom: n(1), uUp: n(0.17), uIn: n(0.0193),
    /** Where the words stand: the letters step back there (0 from the left, 1 from the foot; its edge; how soft; how much). */
    uQuiet: v4(0, -9, 0.3, 0),
  }
  const mat = new T.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: `
attribute vec2 aC; attribute vec4 aR; attribute float aG, aH;
uniform sampler2D uA, uB; uniform vec4 uRA, uRB, uWA, uWB, uDA, uDB; uniform vec2 uV, uCell; uniform vec3 uPt;
uniform vec4 uQuiet;
uniform float uP, uM, uT, uStr, uRel, uBoom, uAsA, uAsB, uUp, uIn;
varying vec2 vL, vUA, vUB; varying float vF, vG, vA, vB, vLit, vQ; varying vec3 vC; varying vec4 vIn;
float ez(float x){ return x * x * (3. - 2. * x); }
float inside(vec2 p, vec4 r, vec4 d, float n){
  vec2 q = (p - r.xy) / max(r.zw, vec2(1e-4)) + .5; float e = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.);
  float s = d.y > 0. ? smoothstep(d.x - d.y, d.x + d.y, p.x + (n - .5) * d.y * .9) : 1.;
  float v = d.w > 0. ? smoothstep(d.z - d.w, d.z + d.w, p.y + (n - .5) * d.w * .9) : 1.;
  return e * s * v; }
vec2 uvOf(vec2 p, vec4 r, vec4 w){ vec2 q = (p - r.xy) / max(r.zw, vec2(1e-4)) + .5; return vec2(w.x + q.x * w.z, 1. - (w.y + (1. - q.y) * w.w)); }
void main(){
  vec2 f = (aC - .5) * uV * 1.04; float d = length(f - vec2(uV.x * .18, 0.)) / length(uV) * 1.5;
  float p = clamp(uP * 2.1 - (d * .62 + aR.x * .48), 0., 1.);
  float m = clamp(uM * 2.1 - clamp(aC.x * .55 + aR.y * .55, 0., 1.1), 0., 1.); float b = sin(3.14159 * m); float which = step(.5, m);
  float on = mix(inside(f, uRA, uDA, aR.z), inside(f, uRB, uDB, aR.z), which);
  float as = mix(uAsA, uAsB, which);
  vUA = uvOf(f, uRA, uWA); vUB = uvOf(f, uRB, uWB);
  vC = mix(texture2D(uA, vUA).rgb, texture2D(uB, vUB).rgb, which);
  float lum = dot(vC, vec3(.3, .59, .11));
  float fly = 1. - ez(p);
  vec3 q = vec3(f, 0.);
  float an = aR.w * 6.283 + uT * .12 * (aR.y - .3); float ra = (1.2 + aR.x * 1.6) * uV.y;
  q = mix(q, vec3(cos(an) * ra * 1.1, sin(an) * ra * .72, (aR.z - .35) * 22. - 6.), fly);
  q += vec3(aR.x - .5, aR.z - .5, .35 + aR.y * 1.5) * b * vec3(2.4, 2., 3.6) * uBoom; q.y += b * sin(uT * 2. + aC.x * 9.) * .1;
  // six strings
  float s6 = floor(aR.x * 6.); float pl = sin(uT * (5. + s6) + s6) * .5 + .5; float bow = sin(3.14159 * aC.x);
  float near6 = exp(-pow(((aC.x - .5) * uV.x * 1.15 - uPt.x) / 1.4, 2.)) * uPt.z;
  vec3 str = vec3((aC.x - .5) * uV.x * 1.15, (s6 - 2.5) * uV.y * .074 + uV.y * uUp + bow * sin(aC.x * (14. + s6 * 2.) + uT * (7. + s6 * 1.7)) * uV.y * uIn * (1. + pl + near6 * 1.6) + (aR.y - .5) * uV.y * .018, (aR.z - .5) * .5 + s6 * .18);
  q = mix(q, str, uStr);
  q.z += uRel * (lum - .3) * on * p;
  float near = exp(-pow(length(f - uPt.xy) / (.09 * uV.y + .4), 2.)) * uPt.z * (1. - uStr); q.z += near * 1.1; q.xy += normalize(f - uPt.xy + .001) * near * .12;
  float sit = p * (1. - b) * (1. - uStr);
  vF = smoothstep(.8, 1., sit) * on * (1. - as) * (1. - near * .85);
  vLit = on * smoothstep(.35, .8, p) * (1. - uStr); vG = mix(aG, aH, step(.5, max(uStr, as * on * step(.2, lum)))); vA = m; vB = max(b, fly * .8); vIn = vec4(uStr, near, as, on);
  float sz = mix(1., 1.18, 1. - vF); vL = position.xy + .5;
  vec4 mv = modelViewMatrix * vec4(q, 1.); mv.xy += position.xy * uCell * mix(sz, 1.006, vF); gl_Position = projectionMatrix * mv;
  float at = mix(gl_Position.x, gl_Position.y, uQuiet.x) / max(gl_Position.w, .001); vQ = 1. - uQuiet.w * (1. - smoothstep(uQuiet.y - uQuiet.z, uQuiet.y + uQuiet.z, at)); }`,
    fragmentShader: `
uniform sampler2D uAtlas, uA, uB; uniform vec4 uWA, uWB, uRA, uRB; uniform vec2 uCell; uniform float uAmb, uFade;
varying vec2 vL, vUA, vUB; varying float vF, vG, vA, vB, vLit, vQ; varying vec3 vC; varying vec4 vIn;
void main(){
  vec2 l = vL - .5; vec3 im = vA < .5 ? texture2D(uA, vUA + l * uCell / max(uRA.zw, vec2(1e-4)) * uWA.zw).rgb : texture2D(uB, vUB + l * uCell / max(uRB.zw, vec2(1e-4)) * uWB.zw).rgb;
  float k1 = floor(vG + .5); vec2 g = vec2(mod(k1, 16.), floor(k1 / 16.)); float a = texture2D(uAtlas, vec2((g.x + vL.x) / 16., 1. - (g.y + 1. - vL.y) / 6.)).a;
  vec3 gold = mix(vec3(.93, .74, .36), vec3(1., .95, .8), vB);
  float lum = dot(vC, vec3(.3, .59, .11));
  vec3 lit = mix(vC * 1.35 + .05, gold * (.12 + lum * 1.25), vIn.z);
  vec3 c = mix(gold, lit, vLit * (1. - vB * .6)); float k = mix(uAmb + vB * .75, .95 * mix(1., smoothstep(.02, .4, lum) * .95 + .05, vIn.z), vLit);
  k = max(k, vIn.x * .95); k = max(k, vIn.y * vIn.w); k *= vQ;
  gl_FragColor = vec4(mix(c, im, vF), mix(a * k, 1., vF) * uFade);
  ${RAW_END} }`,
  })
  const mesh = new T.Mesh<T.BufferGeometry, T.ShaderMaterial>(new T.BufferGeometry(), mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  let count = 0
  let cols = 1
  let rows = 1

  /** The page of characters, for a view of W by H with characters of cw by ch. */
  const grid = (W: number, H: number, cw: number, ch: number) => {
    cols = Math.ceil((W * 1.04) / cw)
    rows = Math.ceil((H * 1.04) / ch)
    count = cols * rows
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    const c = new Float32Array(count * 2)
    const r = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      c[i * 2] = ((i % cols) + 0.5) / cols
      c[i * 2 + 1] = 1 - (Math.floor(i / cols) + 0.5) / rows
      for (let j = 0; j < 4; j++) r[i * 4 + j] = Math.random()
    }
    g.setAttribute('aC', new T.InstancedBufferAttribute(c, 2))
    g.setAttribute('aR', new T.InstancedBufferAttribute(r, 4))
    g.setAttribute('aG', new T.InstancedBufferAttribute(new Float32Array(count), 1))
    g.setAttribute('aH', new T.InstancedBufferAttribute(new Float32Array(count), 1))
    g.instanceCount = count
    mesh.geometry.dispose()
    mesh.geometry = g
    U.uV.value.set(W, H)
    U.uCell.value.set((W * 1.04) / cols, (H * 1.04) / rows)
  }

  /** Code laid out as code: line by line, indented, in columns; and close-set (aH) where it draws a mark or a name. */
  const write = (text: string) => {
    const at = mesh.geometry.getAttribute('aG') as T.InstancedBufferAttribute
    const close = mesh.geometry.getAttribute('aH') as T.InstancedBufferAttribute
    const lines = text.split('\n')
    const wide = Math.max(46, Math.min(74, cols))
    const cw = Math.ceil(cols / Math.max(1, Math.round(cols / wide)))
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const k = Math.floor(x / cw)
        at.array[y * cols + x] = codeOf(lines[(y + k * rows) % lines.length][x - k * cw] ?? ' ')
      }
    const z = text.replace(/\s+/g, '')
    for (let i = 0; i < count; i++) close.array[i] = codeOf(z[i % z.length])
    at.needsUpdate = close.needsUpdate = true
  }
  return { mesh, U, grid, write }
}
