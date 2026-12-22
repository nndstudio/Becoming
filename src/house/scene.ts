/**
 * The House of Light, live (the artist approved its film, 2026-12-22): WebGL 2 alone, none of three.js, so the doors
 * stand on the screen before the exhibition's stage has even loaded. It holds the pictures, the passes and the size it
 * draws at; score.ts says what to draw, House.tsx when. A phone gets smaller pictures and fewer steps; `measure` times
 * the hall while the logo is being drawn and picks the size, and `lighter` steps down if frames still run late.
 */
import { BAYS, WINDOWS_L, WINDOWS_R, type Shot } from './score'
import { AFTERGLOW, BLUR, finish, GLASS, L, LINES_F, LINES_V, QUAD, RAYS, SPRING, SUM, W, world } from './shaders'

type GL = WebGL2RenderingContext
interface Prog {
  p: WebGLProgram
  u: Record<string, WebGLUniformLocation | null>
}
interface Target {
  t: WebGLTexture
  f: WebGLFramebuffer
  w: number
  h: number
}

const ADDRESS = `${import.meta.env.BASE_URL}house/`
/** The share of the screen's own pixels drawn, largest first. */
const SCALES = [1, 0.82, 0.66, 0.52, 0.4]
/** The targets made once, whatever the size drawn. */
const KEPT = /^(rays|glass)/
/** The house's share of a frame (ms), with room for the page's own work beside it. */
const ENOUGH = 11
/** Slower than this at the smallest size (ms a frame), and the house is shown as stills. */
const TOO_SLOW = 70

const arch = (s: number) => {
  const a = (s * Math.PI) / 3
  return [W - 2 * W * Math.cos(a), SPRING + 2 * W * Math.sin(a)]
}
/** The vault across, u from -1 (left foot) through the apex to 1: two circles, each through the other's centre. */
const vault = (u: number) => {
  const [x, y] = arch(1 - Math.abs(u))
  return [u < 0 ? x : -x, y]
}

/** Every gold line of the house, as segments: ribs, diagonals, the Flower of Life on the vault, the windows' arches. */
function lines(fine: boolean): Float32Array {
  const out: number[] = []
  const add = (p: number[][], w: number, i: number) => {
    for (let k = 1; k < p.length; k++) out.push(...p[k - 1], ...p[k], w, i)
  }
  const n = fine ? 48 : 30
  for (let k = 0; k <= BAYS; k++) {
    const z = -k * L
    for (const [dz, w, i] of [[0, 0.05, 1], [0.3, 0.018, 0.5], [-0.3, 0.018, 0.5]]) {
      const p = [[-W, 0, z + dz]]
      for (let s = 0; s <= 60; s++) p.push([...vault(-1 + s / 30), z + dz])
      p.push([W, 0, z + dz])
      add(p, w, i)
    }
    if (k === BAYS) break
    for (const a of [1, -1]) {
      const p = []
      for (let s = 0; s <= 50; s++) p.push([...vault(a - (2 * a * s) / 50), z - (L * s) / 50])
      add(p, 0.028, 0.62)
    }
    const len = (2 * W * Math.PI) / 3
    const rad = len / 4
    for (let i = -3; i <= 3; i++)
      for (let j = 0; j < 3; j++) {
        const cu = i * rad * 0.866
        const cz = j * rad + (i & 1 ? rad / 2 : 0)
        if (cz > L + 0.1) continue
        let p: number[][] = []
        for (let s = 0; s <= n; s++) {
          const a = (s / n) * 2 * Math.PI
          const u = (cu + rad * 0.98 * Math.cos(a)) / len
          if (Math.abs(u) > 1) {
            add(p, 0.022, 0.62)
            p = []
          } else p.push([...vault(u), z - cz - rad * 0.98 * Math.sin(a)])
        }
        add(p, 0.022, 0.62)
      }
    for (const s of [-1, 1]) {
      const c = z - L / 2
      const h = 2.95
      const sy = 12.9 - 2 * h * Math.sin(Math.PI / 3)
      const p = [[s * W, 1.5, c + h]]
      for (let t = 0; t <= 20; t++) p.push([s * W, sy + 2 * h * Math.sin((t / 60) * Math.PI), c - h + 2 * h * Math.cos((t / 60) * Math.PI)])
      for (let t = 20; t >= 0; t--) p.push([s * W, sy + 2 * h * Math.sin((t / 60) * Math.PI), c + h - 2 * h * Math.cos((t / 60) * Math.PI)])
      p.push([s * W, 1.5, c - h])
      add(p, 0.03, 0.7)
    }
  }
  const [x, y] = vault(0)
  add([[x, y, 2], [x, y, -BAYS * L]], 0.028, 0.6)
  return new Float32Array(out)
}

const sub = (a: number[], b: number[]) => a.map((x, i) => x - b[i])
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: number[]) => {
  const l = Math.hypot(...a)
  return a.map((x) => x / l)
}

export class HouseScene {
  /** The doors can be drawn; everything can. */
  doorReady = false
  ready = false
  failed = false
  /** Too slow a machine to move: stills. */
  still = false
  tall = false
  private gl: GL
  private small: boolean
  private step = 0
  private progs: Record<string, Prog> = {}
  private tex: Record<string, { t: WebGLTexture; array?: boolean }> = {}
  private rts: Record<string, Target> = {}
  private tri: WebGLBuffer | null = null
  private lineVao: WebGLVertexArrayObject | null = null
  private segments = 0
  private hdr: number
  private gone = false
  private canvas: HTMLCanvasElement
  private logo: number

  private white: boolean
  private glass: Target | null = null
  /** The light over the wheel came out as no picture on this machine: it is left out, and the page simply arrives. */
  private dull = false

  constructor(canvas: HTMLCanvasElement, logo: number, white: boolean) {
    this.white = white
    this.canvas = canvas
    this.logo = logo
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, depth: false, powerPreference: 'high-performance' })
    if (!gl) throw new Error('no WebGL 2')
    this.gl = gl
    const float = gl.getExtension('EXT_color_buffer_float')
    if (!float && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no half-float targets')
    this.hdr = float ? gl.R11F_G11F_B10F : gl.RGBA16F
    const data = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    this.small = Math.min(screen.width, screen.height) < 700 || matchMedia('(pointer: coarse)').matches || !!data?.saveData
    this.compile()
    this.resize()
  }

  /** The programs, compiled beside the page where the browser can. */
  private compile() {
    const gl = this.gl
    gl.getExtension('KHR_parallel_shader_compile')
    const make = (name: string, vs: string, fs: string) => {
      const p = gl.createProgram()!
      for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
        const s = gl.createShader(type)!
        gl.shaderSource(s, text)
        gl.compileShader(s)
        gl.attachShader(p, s)
        gl.deleteShader(s)
      }
      gl.bindAttribLocation(p, 0, vs === QUAD ? 'p' : 'a')
      gl.linkProgram(p)
      this.progs[name] = { p, u: {} }
    }
    const s = this.small
    // the pictures' own sizes, against the film's 2048
    const lods = `#define WLOD ${s ? '-1.' : '0.'}\n#define RLOD ${s ? '-.415' : '0.'}\n`
    const withDefines = (text: string, more = '') => text.replace('300 es\n', `300 es\n${more}${lods}`)
    make('hard', QUAD, withDefines(world(false, 1, s ? 2 : 3)))
    make('soft', QUAD, withDefines(world(true, s ? 18 : 28, 1), '#define SOFT\n'))
    make('lines', LINES_V, LINES_F)
    make('blur', QUAD, BLUR)
    make('sum', QUAD, SUM)
    make('finish', QUAD, finish(s ? 16 : 26))
    make('rays', QUAD, RAYS)
    make('glass', QUAD, GLASS)
    make('after', QUAD, AFTERGLOW)
  }

  /** The programs are linked (asking sooner would hold the page until they are). */
  private async linked() {
    const gl = this.gl
    const ext = gl.getExtension('KHR_parallel_shader_compile')
    for (const [name, { p }] of Object.entries(this.progs)) {
      while (ext && !gl.isContextLost() && !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 16))
      if (this.gone || gl.isContextLost()) throw new Error('gone')
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(p) || gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join(' ')}`)
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number
      for (let i = 0; i < n; i++) {
        const u = gl.getActiveUniform(p, i)!.name.replace('[0]', '')
        this.progs[name].u[u] = gl.getUniformLocation(p, u)
      }
    }
  }

  private async picture(name: string): Promise<ImageBitmap | HTMLImageElement> {
    const r = await fetch(`${ADDRESS}${name}.webp`)
    if (!r.ok) throw new Error(`${name}: ${r.status}`)
    const blob = await r.blob()
    try {
      return await createImageBitmap(blob)
    } catch {
      const el = new Image()
      el.src = URL.createObjectURL(blob)
      await el.decode()
      URL.revokeObjectURL(el.src)
      return el
    }
  }

  private async upload(key: string, name: string, one: boolean) {
    const im = await this.picture(name)
    const gl = this.gl
    if (this.gone) return
    const t = gl.createTexture()!
    gl.activeTexture(gl.TEXTURE15)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    if (one) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if ('close' in im) im.close()
    this.tex[key] = { t }
  }

  /** Every window in one texture of ten layers, each put in as it comes. */
  private async windows() {
    const gl = this.gl
    const [w, h] = this.small ? [512, 1024] : [1024, 2048]
    const t = gl.createTexture()!
    const bind = () => {
      gl.activeTexture(gl.TEXTURE15)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, t)
    }
    bind()
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(h) + 1, gl.RGBA8, w, h, 10)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    this.tex.win = { t, array: true }
    await Promise.all(
      Array.from({ length: 10 }, async (_, k) => {
        const im = await this.picture(`w${k}${this.small ? '-s' : ''}`)
        if (this.gone) return
        bind()
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, im)
        if ('close' in im) im.close()
      }),
    )
    if (this.gone) return
    bind()
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  }

  /** Everything the house needs, the doors first. `onDoors`: they can stand on the screen. */
  async load(onDoors: () => void) {
    const s = this.small ? '-s' : ''
    try {
      await Promise.all([this.linked(), this.upload('door', `door${s}`, true)])
      if (this.gone) return
      this.geometry()
      this.doorReady = true
      onDoors()
      await Promise.all([this.upload('rose', `rose${s}`, false), this.upload('roseL', `rose-lines${s}`, true), this.upload('logo', `logo-${this.logo + 1}`, false), this.upload('title', 'title', true), this.windows()])
      if (this.gone) return
      this.rays()
      this.ready = true
    } catch (e) {
      if (!this.gone) {
        this.failed = true
        console.warn('House of Light:', (e as Error).message)
      }
    }
  }

  private geometry() {
    const gl = this.gl
    this.tri = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tri)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const data = lines(!this.small)
    this.segments = data.length / 8
    const { p } = this.progs.lines
    this.lineVao = gl.createVertexArray()
    gl.bindVertexArray(this.lineVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    for (const [n, size, at] of [['a', 3, 0], ['b', 3, 12], ['wi', 2, 24]] as const) {
      const l = gl.getAttribLocation(p, n)
      gl.enableVertexAttribArray(l)
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, 32, at)
      gl.vertexAttribDivisor(l, 1)
    }
    gl.bindVertexArray(null)
  }

  /** The canvas's own size: the screen's, never more pixels than the machine's class can carry, times the step's share. */
  resize() {
    const w = innerWidth
    const h = innerHeight
    this.tall = h > w
    const most = this.small ? 1_250_000 : 2_600_000
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / (w * h))) * SCALES[this.step]
    const [cw, ch] = [Math.max(2, Math.round(w * dpr)), Math.max(2, Math.round(h * dpr))]
    if (this.canvas.width === cw && this.canvas.height === ch) return
    this.canvas.width = cw
    this.canvas.height = ch
    for (const [name, r] of Object.entries(this.rts)) {
      if (KEPT.test(name)) continue
      this.gl.deleteTexture(r.t)
      this.gl.deleteFramebuffer(r.f)
    }
    this.rts = Object.fromEntries(Object.entries(this.rts).filter(([name]) => KEPT.test(name)))
  }

  /** One size down; false when there is none left. */
  lighter() {
    if (this.step >= SCALES.length - 1) return false
    this.step++
    this.resize()
    return true
  }

  /** The hall timed on this machine, unseen, while his logo is drawn over it, and the size chosen: a frame at a time,
      so the logo never waits for more than one. Null if the visitor went on meanwhile (`waiting`). */
  async measure(shot: Shot, waiting: () => boolean) {
    const gl = this.gl
    const pixel = new Float32Array(4)
    const draw = async () => {
      await new Promise((r) => requestAnimationFrame(r))
      if (this.gone || !waiting()) return null
      const t0 = performance.now()
      this.light(shot)
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.rts.b3.f)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, pixel)
      return performance.now() - t0
    }
    // each program's first drawing is not counted
    await draw()
    for (;;) {
      const [a, b] = [await draw(), await draw()]
      if (a === null || b === null) return null
      const ms = Math.min(a, b)
      if (ms < ENOUGH) return ms
      const share = SCALES[this.step] * Math.sqrt(ENOUGH / ms)
      const next = SCALES.findIndex((x, i) => i > this.step && x <= share * 1.12)
      if (this.step === SCALES.length - 1) {
        this.still = ms > TOO_SLOW
        return ms
      }
      this.step = next < 0 ? SCALES.length - 1 : next
      this.resize()
    }
  }

  private target(name: string, w: number, h: number, format: number) {
    const gl = this.gl
    let r = this.rts[name]
    if (!r) {
      const t = gl.createTexture()!
      gl.activeTexture(gl.TEXTURE15)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
      const f = gl.createFramebuffer()!
      gl.bindFramebuffer(gl.FRAMEBUFFER, f)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
      r = this.rts[name] = { t, f, w, h }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, r.f)
    gl.viewport(0, 0, r.w, r.h)
    return r
  }

  private use(name: string, floats: Record<string, number>, textures: Record<string, WebGLTexture | undefined>) {
    const gl = this.gl
    const { p, u } = this.progs[name]
    gl.useProgram(p)
    for (const k in floats) if (u[k]) gl.uniform1f(u[k], floats[k])
    let i = 0
    for (const k in textures) {
      if (!u[k]) continue
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(k === 'win' ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, textures[k] ?? null)
      gl.uniform1i(u[k], i++)
    }
    return u
  }

  private full() {
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tri)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  private blur(src: Target, name: string, w: number, h: number, by: number, lim: number) {
    const gl = this.gl
    const x = this.target(`${name}x`, w, h, gl.RGBA16F)
    let u = this.use('blur', { lim }, { t: src.t })
    gl.uniform2f(u.R, w, h)
    gl.uniform2f(u.d, by / w, 0)
    this.full()
    const y = this.target(name, w, h, gl.RGBA16F)
    u = this.use('blur', { lim }, { t: x.t })
    gl.uniform2f(u.d, 0, by / h)
    this.full()
    return y
  }

  /** The picture's light, before the film's curve: lines, air, glass and water, glow. */
  private light(q: Shot) {
    const gl = this.gl
    const { width: w, height: h } = this.canvas
    const f = unit(sub(q.look, q.eye))
    const rx = unit(cross(f, [0, 1, 0]))
    const ux = cross(rx, f)
    const r = rx.map((v, i) => v * Math.cos(q.roll) + ux[i] * Math.sin(q.roll))
    const u = cross(r, f)
    const cam = [...r, ...u, ...f.map((x) => -x)]
    gl.disable(gl.DEPTH_TEST)
    // the gold lines and, in the second channel, their mirror
    const lines = this.target('lines', w, h, gl.RG16F)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    if (q.lineI > 0) {
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      const l = this.use('lines', { F: h / 2 / Math.tan(q.fov / 2), shift: q.shift, fog: q.fog, doorZ: q.doorZ }, {})
      gl.uniform2f(l.R, w, h)
      gl.uniform3fv(l.eye, q.eye)
      gl.uniformMatrix3fv(l.cam, false, cam)
      gl.bindVertexArray(this.lineVao)
      for (const m of [0, 1]) {
        gl.colorMask(m === 0, m === 1, false, false)
        gl.uniform1f(l.up, m ? -1 : 1)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.segments)
      }
      gl.bindVertexArray(null)
      gl.colorMask(true, true, true, true)
      gl.disable(gl.BLEND)
    }
    const t = this.tex
    const { eye, look, litL, litR, roll, rose, expo, rush, ringT, flash, vig, dark, ...floats } = q
    void [look, roll, expo, rush, ringT, flash, vig, dark]
    const pass = (name: string, W: number, H: number) => {
      const p = this.use(name, { ...floats, RY: q.ry, roseI: rose }, { win: t.win?.t, rose: t.rose?.t, roseL: t.roseL?.t, lines: lines.t, logo: t.logo?.t, door: t.door?.t, title: t.title?.t })
      gl.uniform2f(p.R, W, H)
      gl.uniform3fv(p.eye, eye)
      gl.uniformMatrix3fv(p.cam, false, cam)
      if (p.litL) gl.uniform1fv(p.litL, litL)
      if (p.litR) gl.uniform1fv(p.litR, litR)
      if (p.wl) gl.uniform1iv(p.wl, WINDOWS_L)
      if (p.wr) gl.uniform1iv(p.wr, WINDOWS_R)
      this.full()
    }
    const sw = Math.max(8, Math.round(w / 5))
    const sh = Math.max(8, Math.round(h / 5))
    const air = this.target('air', sw, sh, gl.RGBA16F)
    pass('soft', sw, sh)
    const soft = this.blur(air, 'soft', sw, sh, 0.5, 50)
    const hard = this.target('hard', w, h, this.hdr)
    pass('hard', w, h)
    const size = (k: number): [number, number] => [Math.max(8, w >> k), Math.max(8, h >> k)]
    const sum = this.target('sum', ...size(1), gl.RGBA16F)
    const s = this.use('sum', {}, { a: hard.t, b: soft.t })
    gl.uniform2f(s.R, ...size(1))
    this.full()
    const b0 = this.blur(sum, 'b0', ...size(1), 1, 6)
    const b1 = this.blur(b0, 'b1', ...size(2), 1, 6)
    const b2 = this.blur(b1, 'b2', ...size(4), 1, 6)
    const b3 = this.blur(b2, 'b3', ...size(5), 1, 6)
    return { hard: hard.t, soft: soft.t, sum: sum.t, b0: b0.t, b1: b1.t, b2: b2.t, b3: b3.t }
  }

  /** A picture on the screen; with `mix`, over the one already there. */
  draw(q: Shot, mix = 1) {
    const gl = this.gl
    const { width: w, height: h } = this.canvas
    const lit = this.light(q)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, w, h)
    if (mix < 1) {
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    }
    const u = this.use('finish', { expo: q.expo, rush: q.rush, ringT: q.ringT, flash: q.flash, vig: q.vig, dark: q.dark, seed: (q.time * 7.13) % 1, mixA: mix }, lit)
    gl.uniform2f(u.R, w, h)
    this.full()
    gl.disable(gl.BLEND)
  }

  private rays() {
    const gl = this.gl
    const sharp = this.target('glass0', 512, 512, gl.RGBA16F)
    const g = this.use('glass', {}, { rose: this.tex.rose.t })
    gl.uniform2f(g.R, 512, 512)
    this.full()
    const once = this.blur(sharp, 'glass1', 512, 512, 1.4, 50)
    // softer on paper, where it lies as a stain
    this.glass = this.white ? this.blur(this.blur(once, 'glass2', 512, 512, 2.6, 50), 'glass', 512, 512, 2.6, 50) : this.blur(once, 'glass', 512, 512, 1.4, 50)
    this.target('rays', 512, 512, gl.RGBA16F)
    const u = this.use('rays', {}, { rose: this.tex.rose.t })
    gl.uniform2f(u.R, 512, 512)
    this.full()
    // tried once, unseen, as it will stand two seconds after the drop: solid black is never this light (a stain on paper,
    // or nothing at all), it is a sum that came out as no number, and it would cover the page
    this.target('try', 8, 8, gl.RGBA8)
    this.afterglow({ ring: 3, rot: 0, e: 2, white: this.white ? 1 : 0, z: 1, k: 0.55, fl: 0 }, 4, 4)
    const px = new Uint8Array(8 * 8 * 4)
    gl.readPixels(0, 0, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, px)
    for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 250 && px[i] + px[i + 1] + px[i + 2] < 6) this.dull = true
  }

  private afterglow(floats: Record<string, number>, x: number, y: number) {
    const u = this.use('after', floats, { glass: this.glass?.t, rays: this.rts.rays.t })
    this.gl.uniform2f(u.C, x, y)
    this.full()
  }

  /** The rose's light over the page's own wheel, `e` seconds after the drop; the ring's place in CSS pixels. */
  after(e: number, white: boolean, ring: { x: number; y: number; r: number; turn: number }) {
    const gl = this.gl
    this.lighten()
    const { width: w, height: h } = this.canvas
    const k = w / innerWidth
    // his snare at 29.24
    const hit = e > 0.8 ? Math.exp(-(e - 0.8) * 3.5) * 0.55 : 0
    const x = Math.min(1, Math.max(0, (e - 3.4) / 1.2))
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    if (this.dull) return
    this.afterglow(
      { ring: ring.r * k, rot: (-ring.turn * Math.PI) / 180, e, white: white ? 1 : 0, z: 1 + 0.38 * Math.exp(-e * 2.6) + 0.03 * hit, k: (Math.exp(-e * 0.62) * 1.9 + hit) * (1 - x * x * (3 - 2 * x)), fl: Math.exp(-e * 8.5) * 3 },
      ring.x * k,
      h - ring.y * k,
    )
  }

  /** The halls are behind: their pictures and targets go back at once, before the page's own graphics begin under the light. */
  private lighten() {
    if (!Object.keys(this.tex).length) return
    for (const { t } of Object.values(this.tex)) this.gl.deleteTexture(t)
    this.tex = {}
    for (const [name, r] of Object.entries(this.rts)) {
      if (r === this.glass || name === 'rays') continue
      this.gl.deleteTexture(r.t)
      this.gl.deleteFramebuffer(r.f)
      delete this.rts[name]
    }
  }

  /** Everything given back: a phone holds little, and the exhibition's stage comes next. */
  dispose() {
    this.gone = true
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
    this.canvas.width = this.canvas.height = 1
    this.tex = {}
    this.rts = {}
  }
}
