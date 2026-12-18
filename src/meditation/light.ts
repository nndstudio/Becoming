/**
 * The meditation room's light (approved mockup, 2026-12-18): living pigment in the visitor's hour, gold motes, the
 * flower of life as the door, the ember that breathes behind closed eyes, the morning at the return. Drawn in code by
 * one WebGL shader; where WebGL is missing, the same moments in CSS light (#fallback). No photographs, no generated
 * pictures.
 */
import { hourLight } from '../content/localtime'
import { GL_OFF, RES, RM, STILL, FRAMES, smooth, type Light } from './session'

const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uPx, uTime, uB, uOpen, uWake, uRingA, uR0, uDim, uDawn, uHalo, uLoad, uReady, uRM;
uniform vec3 uSky, uShaft; uniform vec2 uPtr; uniform float uPtrOn;
const float TAU = 6.2831853;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0; mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = r * p * 2.03 + 3.1; a *= 0.5; }
  return s;
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
// The flower of life: 19 circles of radius r on a hexagonal lattice, and the circle that encloses them.
// Returns the line's light; the centre circle (the door) is given its own weight.
float flower(vec2 p, float r, float w, float door, float rest) {
  float acc = 0.0;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
    vec2 c = r * (float(i) * vec2(1.0, 0.0) + float(j) * vec2(0.5, 0.8660254));
    float lc = length(c);
    if (lc > 2.0 * r + 0.001) continue;
    float x = length(p - c) - r;
    float wgt = lc < 0.001 ? door : rest * (lc < 1.01 * r ? 1.0 : 0.55);
    acc += wgt * (exp(-x * x / (w * w)) + 0.10 * exp(-abs(x) / (w * 14.0)));
  }
  float xo = length(p) - 3.0 * r;
  acc += rest * 0.7 * (exp(-xo * xo / (w * w)) + 0.10 * exp(-abs(xo) / (w * 14.0)));
  return acc;
}
// Gold light hanging in the air: one mote in some cells of a drifting grid.
float motes(vec2 p, float t, float scale, float seed, float rise) {
  vec2 g = p * scale + vec2(0.0, -t * rise * scale);
  vec2 id = floor(g); vec2 f = fract(g) - 0.5;
  float h = hash(id + seed);
  vec2 o = (vec2(hash(id + seed + 1.31), hash(id + seed + 7.17)) - 0.5) * 0.6;
  o += 0.12 * vec2(sin(t * 0.21 + h * TAU), cos(t * 0.17 + h * 5.0));
  float dd = length(f - o);
  float size = (0.018 + 0.03 * h) ;
  float tw = 0.55 + 0.45 * sin(t * (0.35 + 0.5 * h) + h * 40.0);
  return step(0.62, h) * (smoothstep(size, 0.0, dd) + 0.35 * exp(-dd * dd / (size * size * 9.0))) * tw;
}
void main() {
  vec2 fc = gl_FragCoord.xy;
  vec2 p = (fc - 0.5 * uRes) * uPx;
  float d = length(p);
  float t = uTime * (1.0 - uRM);
  float b = uB;
  vec2 tp = uPtr - p; vec2 pw = p + tp * 0.07 * uPtrOn * exp(-dot(tp, tp) * 1.5);
  // the dawn and the hour
  vec3 shaft = mix(uShaft, vec3(1.0, 0.72, 0.42), uDawn * 0.6);
  vec3 sky = mix(uSky, vec3(0.40, 0.16, 0.10), uDawn * 0.5);
  sky = max(mix(vec3(dot(sky, vec3(0.3333))), sky, 1.4), 0.0); // the hour's colour, a little deeper in the mist
  vec3 gold = vec3(0.804, 0.725, 0.541);
  // ---- the living pigment: two veils of warped light, the near one finer and a little faster
  vec2 s = pw * 0.8;
  vec2 q = vec2(fbm(s + vec2(0.0, t * 0.019)), fbm(s + vec2(5.2, 1.3) - vec2(t * 0.015, 0.0)));
  vec2 r = vec2(fbm(s + 3.2 * q + vec2(1.7, 9.2) + t * 0.010), fbm(s + 3.2 * q + vec2(8.3, 2.8) - t * 0.012));
  float f = fbm(s + 2.8 * r);
  float ridge = 1.0 - abs(2.0 * fbm(pw * 1.6 + 2.2 * r + vec2(t * 0.022, -t * 0.016)) - 1.0);
  float veins = pow(ridge, 7.0);
  // light: the breath's glow at the centre lights the air around it
  float reach = 0.55 + 0.5 * b * (1.0 - uRM);
  float lit = exp(-d * d / (reach * reach * 1.6));
  vec3 air = sky * (0.10 + 0.85 * smoothstep(0.25, 0.85, f)) * (0.25 + 0.75 * lit);
  air += shaft * 0.30 * veins * (0.2 + 0.8 * lit) * (0.5 + 0.5 * r.y);
  air += mix(shaft, gold, 0.45) * (0.05 + 0.15 * b) * exp(-d * d / (reach * reach * 0.35));
  air *= 0.55 + 0.45 * b;
  // gold motes, two depths
  float m = motes(pw, t, 5.0, 3.7, 0.010) * 0.9 + motes(pw * 1.0 + 7.0, t, 9.0, 11.3, 0.006) * 0.55;
  air += gold * m * (0.35 + 0.65 * lit) * (0.45 + 0.55 * b);
  // the room's edge falls into the dark
  air *= 1.0 - 0.62 * smoothstep(0.45, 2.0, d);
  vec3 awake = air * mix(0.18, 1.0, uWake);
  // ---- behind closed eyes: a warm ember that keeps breathing. Long wavelengths pass the eyelid, so it is bright
  // enough to be felt with the eyes closed, rising on each in-breath; with the eyes open, a slow glow of living pigment.
  float glow = exp(-d * d * 0.42);
  vec3 emberCol = mix(vec3(0.50, 0.10, 0.03), vec3(0.88, 0.38, 0.11), smoothstep(0.2, 0.85, f));
  vec3 ember = emberCol * (0.32 + 0.42 * b) * glow;
  ember += vec3(1.0, 0.56, 0.22) * 0.16 * veins * glow * (0.35 + 0.65 * b);
  ember += gold * m * 0.22 * glow + sky * 0.03 * f;
  vec3 col = mix(awake, ember, uDim);
  // ---- the return: the ember's light becomes the first light of the morning, rising from below
  float yb = -0.5 * uRes.y * uPx;
  float rise = exp(-(p.y - yb) * 1.7) * exp(-p.x * p.x * 0.12);
  col += mix(shaft, vec3(1.0, 0.60, 0.30), 0.55) * 0.34 * rise * uDawn * (0.85 + 0.15 * b);
  // ---- the door: the flower of life, its centre circle the way in; entering, it opens past the screen
  if (uRingA > 0.001) {
    float zoom = 1.0 + 5.5 * uOpen * uOpen * (3.0 - 2.0 * uOpen);
    vec2 g = rot(t * 0.0105) * p / zoom;
    float w = 1.15 * uPx / zoom;
    float load = mix(1.0, mix(0.3, 1.0, step(fract(atan(p.x, p.y) / TAU + 1.0), uLoad)), 1.0 - uReady);
    float door = (0.8 + 0.2 * b) * load;
    float rest = 0.20 + 0.06 * b;
    float geo = flower(g, uR0, w, door, rest);
    col += gold * geo * uRingA;
  }
  // ---- the return: the circle comes back around his last words, with the flower faint around it
  if (uHalo > 0.001) {
    vec2 g2 = rot(t * 0.0105) * p;
    float rr = 0.98 + 0.01 * b * (1.0 - uRM);
    float geo2 = flower(g2, rr, 1.15 * uPx, 0.75, 0.12 * smoothstep(0.55, 1.1, d));
    col += gold * geo2 * uHalo;
  }
  col += (hash(fc + fract(uTime * 7.13) * 91.7) - 0.5) * (2.0 / 255.0);
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}`
const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'
const UNIFORMS = ['uRes', 'uPx', 'uTime', 'uB', 'uOpen', 'uWake', 'uRingA', 'uR0', 'uDim', 'uDawn', 'uHalo', 'uLoad', 'uReady', 'uRM', 'uSky', 'uShaft', 'uPtr', 'uPtrOn'] as const
type Uniform = (typeof UNIFORMS)[number]

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)

export class RoomLight {
  readonly hasGL: boolean
  private gl: WebGLRenderingContext | null = null
  private U = {} as Record<Uniform, WebGLUniformLocation | null>
  private W = 0
  private H = 0
  /** The light's resolution against the screen's (lowered once and for all on a device that cannot keep up). */
  private scale = 1
  private cut = 1
  private R0 = 0.4
  private ptr = { x: 0, y: 0, on: 0, last: -1e9 }
  private lastDraw = 0
  private fbParts: HTMLElement[]

  constructor(private canvas: HTMLCanvasElement, fallback: HTMLElement) {
    this.fbParts = [...fallback.children] as HTMLElement[]
    const hour = hourLight()
    this.hasGL = this.init(rgb(hour.sky), rgb(hour.shaft))
    if (!this.hasGL) document.documentElement.classList.add('no-gl')
    fallback.style.setProperty('--fb-sky', hour.sky)
    fallback.style.setProperty('--fb-shaft', hour.shaft + '55')
    addEventListener('resize', () => this.resize())
    this.resize()
  }

  private init(sky: number[], shaft: number[]) {
    if (GL_OFF) return false
    let got: WebGLRenderingContext | null = null
    try {
      got = this.canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: STILL || FRAMES, powerPreference: 'low-power' })
    } catch {
      got = null
    }
    if (!got) return false
    const gl = got
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)
      if (!s) throw new Error('shader')
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
      return s
    }
    try {
      const prog = gl.createProgram()
      if (!prog) throw new Error('program')
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link')
      gl.useProgram(prog)
      const buf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      const loc = gl.getAttribLocation(prog, 'p')
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      for (const n of UNIFORMS) this.U[n] = gl.getUniformLocation(prog, n)
      gl.uniform3fv(this.U.uSky, sky)
      gl.uniform3fv(this.U.uShaft, shaft)
      gl.uniform1f(this.U.uRM, RM ? 1 : 0)
    } catch (e) {
      console.warn('The meditation room: CSS light instead of WebGL', e)
      return false
    }
    this.gl = gl
    // A lost context (a phone reclaiming memory) leaves the CSS light, which needs nothing back.
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.gl = null
      document.documentElement.classList.add('no-gl')
    })
    return true
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const small = Math.min(innerWidth, innerHeight) < 560
    this.scale = (RES || dpr * (small ? 0.7 : 0.8)) * this.cut
    this.R0 = small ? 0.5 : 0.4
    this.W = Math.round(innerWidth * this.scale)
    this.H = Math.round(innerHeight * this.scale)
    this.canvas.width = this.W
    this.canvas.height = this.H
    const ringPx = this.R0 * 0.5 * Math.min(innerWidth, innerHeight)
    document.documentElement.style.setProperty('--ring-px', ringPx + 'px')
    this.gl?.viewport(0, 0, this.W, this.H)
  }

  /** A device that cannot keep up draws the light at a lower resolution (each step about a fifth fewer pixels). */
  lower() {
    if (!this.gl || RES || this.cut < 0.45) return false
    this.cut *= 0.85
    this.resize()
    return true
  }

  pointer(clientX: number, clientY: number) {
    const m = 0.5 * Math.min(innerWidth, innerHeight)
    this.ptr.x = (clientX - innerWidth / 2) / m
    this.ptr.y = (innerHeight / 2 - clientY) / m
    this.ptr.last = performance.now()
  }

  /** One frame at session time t: L the light, load the door's loading (0..1), ready once it may be entered. */
  draw(t: number, L: Light, load: number, ready: boolean) {
    const now = performance.now()
    const dt = Math.min(0.1, Math.max(0, (now - this.lastDraw) / 1000))
    this.lastDraw = now
    const gl = this.gl
    if (gl) {
      // the light leans a little towards the pointer while it moves (at 60 frames a second, 2% of the way a frame)
      const want = now - this.ptr.last < 2500 && !RM ? 1 : 0
      this.ptr.on += (want - this.ptr.on) * (1 - Math.pow(0.98, dt * 60))
      const U = this.U
      gl.uniform2f(U.uRes, this.W, this.H)
      gl.uniform1f(U.uPx, 1 / (0.5 * Math.min(this.W, this.H)))
      gl.uniform1f(U.uTime, t)
      gl.uniform1f(U.uB, L.b)
      gl.uniform1f(U.uOpen, L.open)
      gl.uniform1f(U.uWake, L.wake)
      gl.uniform1f(U.uRingA, L.ringA)
      gl.uniform1f(U.uR0, this.R0)
      gl.uniform1f(U.uDim, L.dim)
      gl.uniform1f(U.uDawn, L.dawn)
      gl.uniform1f(U.uHalo, L.halo)
      gl.uniform1f(U.uLoad, load)
      gl.uniform1f(U.uReady, ready ? 1 : 0)
      gl.uniform2f(U.uPtr, this.ptr.x, this.ptr.y)
      gl.uniform1f(U.uPtrOn, this.ptr.on)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    } else {
      const [mist, ember, dawn, ring] = this.fbParts
      mist.style.opacity = String((0.25 + 0.75 * L.wake) * (0.45 + 0.55 * L.b) * (1 - L.dim))
      ember.style.opacity = String(L.dim * (0.45 + 0.55 * L.b))
      dawn.style.opacity = String(L.dawn * (0.85 + 0.15 * L.b))
      const m = Math.min(innerWidth, innerHeight)
      ring.style.opacity = String(L.halo > 0 ? L.halo * 0.6 : L.wake > 0 ? 1 - smooth(0, 0.4, L.wake) : 0.7 + 0.3 * L.b)
      ring.style.setProperty('--ring', (L.halo > 0 ? 0.98 * m : this.R0 * m) + 'px')
    }
  }
}
