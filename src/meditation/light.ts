/**
 * The meditation room's light (approved mockup, 2026-12-18): living pigment in the visitor's hour, gold motes, the
 * flower of life as the door, the ember that breathes behind closed eyes, the morning at the return. Drawn in code by
 * one WebGL shader; where WebGL is missing, the same moments in CSS light (#fallback). No photographs, no generated
 * pictures.
 */
import { hourLight } from '../content/localtime'
import { FRAG, UNIFORMS, VERT } from './frag'
import { GL_OFF, RES, RM, STILL, FRAMES, smooth, type Light } from './session'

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
