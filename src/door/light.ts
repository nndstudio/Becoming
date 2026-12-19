/**
 * The door to the meditation room, in the site's Menu (approved mockup, 2026-12-19; the board approved for the room:
 * "a door from the site's menu"). The door is drawn by the room's own light (meditation/frag.ts, the approved room's
 * shader, compiled with DOOR): the flower of life whole and small, its centre circle the way in, breathing as the room
 * breathes (4 s in, 6 s out), and holding its breath in while the pointer rests on it. Going in, the same canvas
 * becomes the screen: the door travels to the centre and opens to the size of the room's door, the room's light
 * settling to the dark it has before Enter, so the room's page opens on the picture already there.
 * Reduced motion: no breath, and the way in is a dissolve: the door stays where it stands while the room's door comes
 * up over it, each picture drawn once and the two mixed frame by frame. Without WebGL: RoomDoor.tsx's CSS door.
 */
import { hourLight } from '../content/localtime'
import { DOOR_UNIFORMS, FRAG_DOOR, UNIFORMS, VERT } from '../meditation/frag'

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u))
const inOut = (u: number) => {
  const x = clamp(u)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
/** The room's breath (session.ts): 4 s in, 6 s out. */
const breath = (t: number) => {
  if (t < 0) return 0
  const u = t % 10
  return u < 4 ? ease(u / 4) : 1 - ease((u - 4) / 6)
}
/** The Menu's own black (App.css .menu). */
const MENU_BG = rgb('#0b0908')
/** At rest the room's light is a little awake behind the door; going in, it settles to the room's door before Enter. */
const WAKE = 0.35
/** The way in, in seconds: the door travels and opens, then the room's page is asked for. */
export const WAY_IN = 1.8
/** With reduced motion: the dissolve. */
export const WAY_IN_STILL = 0.75

type Name = (typeof UNIFORMS)[number] | (typeof DOOR_UNIFORMS)[number]

/** The dissolve's mix of two stored pictures, read pixel for pixel (no filtering) at the canvas's own size. */
const MIX_VERT = 'attribute vec2 p;\nvoid main() { gl_Position = vec4(p, 0.0, 1.0); }'
const MIX_FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uRes;
uniform float uK;
void main() {
  vec2 q = gl_FragCoord.xy / uRes;
  gl_FragColor = vec4(mix(texture2D(uA, q).rgb, texture2D(uB, q).rgb, uK), 1.0);
}`

interface Going {
  t0: number
  /** The door's centre and size on the screen when it was chosen (CSS pixels). */
  cx: number
  cy: number
  d: number
  b: number
  wake: number
  /** How far the light leaned towards the pointer when the door was chosen. */
  lean: number
  done: () => void
  called: boolean
}

/** One picture of the light: where the door is (canvas pixels), its unit, and its measures in that unit. */
interface Look {
  x: number
  y: number
  px: number
  r: number
  win: number
  soft: number
  b: number
  wake: number
  load: number
  ptrX: number
  ptrY: number
  ptrOn: number
}

export class DoorLight {
  readonly hasGL: boolean
  private gl: WebGLRenderingContext | null = null
  private prog: WebGLProgram | null = null
  private loc = 0
  private U = {} as Record<Name, WebGLUniformLocation | null>
  /** Reduced motion: the dissolve's two pictures (the door as it was chosen, the room's door), each drawn once. */
  private still: { tex: WebGLTexture[]; fb: WebGLFramebuffer[] } | null = null
  private mixer: { prog: WebGLProgram; res: WebGLUniformLocation | null; k: WebGLUniformLocation | null } | null = null
  private raf = 0
  private born = performance.now()
  private last = performance.now()
  private scale = 1
  private W = 0
  private H = 0
  private held = 0
  private holdTo = 0
  private b = 0
  private ptr = { x: 0, y: 0, on: 0, last: -1e9, cx: 0, cy: 0 }
  private seen = true
  private io: IntersectionObserver | null = null
  private going: Going | null = null

  constructor(
    private canvas: HTMLCanvasElement,
    private disc: HTMLElement,
    private motion: boolean,
  ) {
    this.hasGL = this.init()
    if (!this.hasGL) return
    addEventListener('pointermove', this.onPointer, { passive: true })
    addEventListener('resize', this.onResize)
    document.addEventListener('visibilitychange', this.kick)
    this.io = new IntersectionObserver(([e]) => {
      this.seen = e.isIntersecting
      this.kick()
    })
    this.io.observe(disc)
    this.size()
    this.kick()
  }

  private init() {
    let gl: WebGLRenderingContext | null = null
    try {
      gl = this.canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false })
    } catch {
      gl = null
    }
    if (!gl) return false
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
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG_DOOR))
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link')
      gl.useProgram(prog)
      const buf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      const loc = gl.getAttribLocation(prog, 'p')
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      this.prog = prog
      this.loc = loc
      for (const n of [...UNIFORMS, ...DOOR_UNIFORMS]) this.U[n] = gl.getUniformLocation(prog, n)
      const hour = hourLight()
      gl.uniform3fv(this.U.uSky, rgb(hour.sky))
      gl.uniform3fv(this.U.uShaft, rgb(hour.shaft))
      gl.uniform3fv(this.U.uBg, MENU_BG)
      gl.uniform1f(this.U.uRM, this.motion ? 0 : 1)
    } catch (e) {
      console.warn('The door to the meditation room: drawn in CSS', e)
      return false
    }
    this.gl = gl
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.gl = null
      this.disc.classList.remove('has-gl')
    })
    this.disc.classList.add('has-gl')
    return true
  }

  /** The canvas's resolution, as the room's (so the light's grain and lines are the room's own when it opens). */
  private size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const small = Math.min(innerWidth, innerHeight) < 560
    this.scale = dpr * (small ? 0.7 : 0.8)
    const w = this.going ? innerWidth : this.canvas.clientWidth
    const h = this.going ? innerHeight : this.canvas.clientHeight
    this.W = Math.max(1, Math.round(w * this.scale))
    this.H = Math.max(1, Math.round(h * this.scale))
    if (this.canvas.width !== this.W) this.canvas.width = this.W
    if (this.canvas.height !== this.H) this.canvas.height = this.H
    this.gl?.viewport(0, 0, this.W, this.H)
  }

  private onResize = () => {
    this.stillDrawn = false
    this.dropStill()
    if (this.going) {
      this.canvas.style.width = innerWidth + 'px'
      this.canvas.style.height = innerHeight + 'px'
    }
    this.size()
    this.kick()
  }

  private onPointer = (e: PointerEvent) => {
    this.ptr.cx = e.clientX
    this.ptr.cy = e.clientY
    this.ptr.last = performance.now()
    this.kick()
  }

  /** The pointer rests on the door (or the keys have it): its breath is held in. */
  hold(on: boolean) {
    this.holdTo = on ? 1 : 0
    this.kick()
  }

  private kick = () => {
    if (!this.raf && this.gl && (this.seen || this.going) && !document.hidden) this.raf = requestAnimationFrame(this.frame)
  }

  /** Going in: the canvas becomes the screen and the door opens there; `done` asks for the room's page. */
  leave(done: () => void) {
    if (this.going) return
    const r = this.disc.getBoundingClientRect()
    this.going = { t0: performance.now(), cx: r.left + r.width / 2, cy: r.top + r.height / 2, d: r.width, b: this.b, wake: WAKE, lean: this.ptr.on, done, called: false }
    if (!this.gl) {
      window.setTimeout(done, WAY_IN_STILL * 1000)
      return
    }
    const s = this.canvas.style
    s.position = 'fixed'
    s.left = '0'
    s.top = '0'
    s.width = innerWidth + 'px'
    s.height = innerHeight + 'px'
    s.transform = 'none'
    // its box is made anew: with reduced motion Chrome kept the canvas's old place and size when it became fixed inside
    // the Menu's dialog (every time, in a test of six; never with motion), and the light was drawn into a small box at
    // the screen's corner. Nothing is drawn in between, so nothing is seen of it
    s.display = 'none'
    void this.canvas.offsetWidth
    s.display = ''
    this.size()
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    // drawn at once, in the same frame as the switch, so the switch itself is never seen
    this.frame(performance.now())
  }

  /** QA and the film: the way in held at a given second (null lets it run). */
  qaHold: number | null = null

  /** With reduced motion the way in ends on one picture: once it is whole it is not drawn again (unless resized). */
  private stillDrawn = false

  private frame = (now: number) => {
    this.raf = 0
    const gl = this.gl
    if (!gl) return
    const g = this.going
    if (g && !this.motion && this.stillDrawn) {
      this.goIfTime(g, now)
      if (!g.called) this.kick()
      return
    }
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000))
    this.last = now
    const k = (tc: number) => 1 - Math.exp(-dt / tc)
    const t = (now - this.born) / 1000
    const m = 0.5 * Math.min(innerWidth, innerHeight)
    if (!g) {
      const rect = this.disc.getBoundingClientRect()
      const D = rect.width
      this.held += (this.holdTo - this.held) * k(0.7)
      const br = this.motion ? breath(t - 1.4) : 0
      const b = br + (1 - br) * this.held
      // the door's circle draws itself round as the Menu opens, as the room's does while it loads
      const load = this.motion ? clamp((t - 0.4) / 1.1) : 1
      this.b = b
      // the light leans a little towards the pointer while it moves, as the room's does
      const want = now - this.ptr.last < 2500 && this.motion ? 1 : 0
      this.ptr.on += (want - this.ptr.on) * (1 - Math.pow(0.98, dt * 60))
      const cx = rect.left + D / 2
      const cy = rect.top + D / 2
      this.paint({ x: this.W / 2, y: this.H / 2, px: 1 / (m * this.scale), r: D / 6 / m, win: (D * 0.53) / m, soft: (D * 0.2) / m, b, wake: WAKE, load, ptrX: (this.ptr.cx - cx) / m, ptrY: (cy - this.ptr.cy) / m, ptrOn: this.ptr.on })
      // with reduced motion the door is still: it is drawn again only while something changes
      if (this.motion || Math.abs(this.holdTo - this.held) > 0.002 || this.ptr.on > 0.002) this.kick()
      return
    }
    const u = this.qaHold ?? (now - g.t0) / 1000
    const vw = innerWidth
    const vh = innerHeight
    // in the room's own measures from the first frame of the way in (its canvas's centre, half its shorter side in
    // its pixels), so where the canvas's size was rounded the last frame is still the room's first to the pixel
    const px = 1 / (0.5 * Math.min(this.W, this.H))
    const R = (Math.min(vw, vh) < 560 ? 0.5 : 0.4) * m
    const r0 = g.d / 6
    const win0 = g.d * 0.53
    const winEnd = Math.hypot(vw, vh) * 1.1
    const x0 = g.cx * this.scale
    const y0 = (vh - g.cy) * this.scale
    /** The way in at p (0 the door as it was chosen, 1 the room's door). */
    const at = (p: number, ptrOn: number): Look => {
      const cx = g.cx + (vw / 2 - g.cx) * p
      const cy = g.cy + (vh / 2 - g.cy) * p
      return {
        x: x0 + (this.W / 2 - x0) * p,
        y: y0 + (this.H / 2 - y0) * p,
        px,
        r: (r0 * Math.pow(R / r0, p)) / m,
        win: (win0 * Math.pow(winEnd / win0, p)) / m,
        soft: (g.d * 0.2 * Math.pow(winEnd / win0, p)) / m,
        b: g.b * (1 - p),
        wake: g.wake * (1 - p),
        load: 1,
        ptrX: (this.ptr.cx - cx) / m,
        ptrY: (cy - this.ptr.cy) / m,
        ptrOn,
      }
    }
    if (this.motion) {
      // the door travels to the centre and opens; the lean lets go in its first moments (the room opens without one)
      this.ptr.on = g.lean * Math.exp(-u / 0.25)
      this.paint(at(inOut((u - 0.1) / (WAY_IN - 0.3)), this.ptr.on))
    } else {
      // reduced motion: nothing travels. The door stays where it stands and the room's door comes up over it: each
      // picture is drawn once and the two are mixed, frame by frame (the light itself twice a frame is more than a slow
      // GPU draws in time, and the room's page then waits for it); the last frame is the room's door itself, drawn whole
      const a = ease(u / (WAY_IN_STILL - 0.1))
      if (a >= 1) {
        this.paint(at(1, 0))
        this.stillDrawn = true
        this.dropStill()
      } else {
        if (!this.still) this.makeStill(at(0, g.lean), at(1, 0))
        if (this.still) this.mix(a)
        else {
          this.paint(at(0, g.lean))
          if (a > 0) this.paint(at(1, 0), a)
        }
      }
    }
    this.goIfTime(g, now)
    this.kick()
  }

  /** One picture of the light; with `over`, laid over the last one at that strength. */
  private paint(L: Look, over?: number) {
    const gl = this.gl
    if (!gl) return
    const U = this.U
    gl.useProgram(this.prog)
    if (over !== undefined) {
      gl.enable(gl.BLEND)
      gl.blendColor(0, 0, 0, over)
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA)
    }
    gl.uniform2f(U.uC, L.x, L.y)
    gl.uniform2f(U.uRes, this.W, this.H)
    gl.uniform1f(U.uPx, L.px)
    gl.uniform1f(U.uTime, 0)
    gl.uniform1f(U.uB, L.b)
    gl.uniform1f(U.uOpen, 0)
    gl.uniform1f(U.uWake, L.wake)
    gl.uniform1f(U.uRingA, 1)
    gl.uniform1f(U.uR0, L.r)
    gl.uniform1f(U.uDim, 0)
    gl.uniform1f(U.uDawn, 0)
    gl.uniform1f(U.uHalo, 0)
    gl.uniform1f(U.uLoad, L.load)
    gl.uniform1f(U.uReady, L.load >= 1 ? 1 : 0)
    gl.uniform2f(U.uPtr, L.ptrX, L.ptrY)
    gl.uniform1f(U.uPtrOn, L.ptrOn)
    gl.uniform1f(U.uWin, L.win)
    gl.uniform1f(U.uSoft, L.soft)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (over !== undefined) gl.disable(gl.BLEND)
  }

  /** Reduced motion: the dissolve's two pictures, drawn once each into textures of the canvas's size (none if the GPU
   * refuses: the dissolve is then drawn in the light itself, twice a frame). */
  private makeStill(A: Look, B: Look) {
    const gl = this.gl
    if (!gl || !this.prog) return
    try {
      if (!this.mixer) {
        const sh = (type: number, src: string) => {
          const s = gl.createShader(type)
          if (!s) throw new Error('shader')
          gl.shaderSource(s, src)
          gl.compileShader(s)
          return s
        }
        const prog = gl.createProgram()
        if (!prog) throw new Error('program')
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, MIX_VERT))
        gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, MIX_FRAG))
        gl.bindAttribLocation(prog, this.loc, 'p')
        gl.linkProgram(prog)
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link')
        gl.useProgram(prog)
        gl.uniform1i(gl.getUniformLocation(prog, 'uA'), 0)
        gl.uniform1i(gl.getUniformLocation(prog, 'uB'), 1)
        this.mixer = { prog, res: gl.getUniformLocation(prog, 'uRes'), k: gl.getUniformLocation(prog, 'uK') }
      }
      const tex: WebGLTexture[] = []
      const fb: WebGLFramebuffer[] = []
      for (const L of [A, B]) {
        const t = gl.createTexture()
        const f = gl.createFramebuffer()
        if (!t || !f) throw new Error('texture')
        tex.push(t)
        fb.push(f)
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.W, this.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.bindFramebuffer(gl.FRAMEBUFFER, f)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
        this.paint(L)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      this.still = { tex, fb }
    } catch {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      this.mixer = null
    }
  }

  /** The two stored pictures mixed: 0 the door as it was chosen, 1 the room's door. */
  private mix(k: number) {
    const gl = this.gl
    const s = this.still
    const m = this.mixer
    if (!gl || !s || !m) return
    gl.useProgram(m.prog)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, s.tex[1])
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, s.tex[0])
    gl.uniform2f(m.res, this.W, this.H)
    gl.uniform1f(m.k, k)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  private dropStill() {
    const gl = this.gl
    const s = this.still
    this.still = null
    if (!gl || !s) return
    s.fb.forEach((f) => gl.deleteFramebuffer(f))
    s.tex.forEach((t) => gl.deleteTexture(t))
  }

  /** The way in is over (unless QA holds it): the room's page is asked for. */
  private goIfTime(g: Going, now: number) {
    const u = this.qaHold ?? (now - g.t0) / 1000
    if (!g.called && this.qaHold === null && u >= (this.motion ? WAY_IN : WAY_IN_STILL)) {
      g.called = true
      g.done()
    }
  }

  destroy() {
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    removeEventListener('pointermove', this.onPointer)
    removeEventListener('resize', this.onResize)
    document.removeEventListener('visibilitychange', this.kick)
    this.io?.disconnect()
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext()
    this.gl = null
  }
}
