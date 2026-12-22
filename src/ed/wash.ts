/**
 * What the voice leaves on the paper while a story reads itself (read.ts): a wash of the story's colour under each word as
 * it is said, wet, spreading, then drying away; and his work painted in as its passage is read, from its face outward (its
 * arrival map, as the bloom has it). One canvas the size of the screen under the words, drawn only while something is
 * wet or being painted; no library. A work with a painted heart (The Breaking) is lit from it, and it beats while read. The washes take their edges and their pigment from his own clip (cover-d-arr).
 * The approved mockup's own drawing (2026-12-22).
 */
import { COVER_ARR } from './art'

const VERT = `#version 300 es
uniform vec4 box;uniform vec2 scr,rot;out vec2 uv;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);uv=c;vec2 q=(c-.5)*box.zw;q=vec2(q.x*rot.x-q.y*rot.y,q.x*rot.y+q.y*rot.x);
vec2 s=box.xy+box.zw*.5+q;gl_Position=vec4(s.x/scr.x*2.-1.,1.-s.y/scr.y*2.,0,1);}`

const PAINT = `#version 300 es
precision highp float;uniform sampler2D map,arr;uniform float p,trace,al,tint,hw,beat;uniform vec2 hc;uniform vec3 wet;in vec2 uv;out vec4 o;
void main(){vec4 c=texture(map,uv);float a=texture(arr,uv).r;
if(hw>0.){float hl=length(uv-hc);a=mix(a,clamp(hl*1.05,0.,1.),hw);
c.rgb*=1.+beat*smoothstep(.12,.5,c.r-max(c.g,c.b))*exp(-hl*hl*14.);}
float s=p*1.22-a;
float m=smoothstep(0.,.03,s),dry=smoothstep(.03,.19,s),fr=4.*m*(1.-m),k=m*mix(.55,1.,dry);
vec4 ink=vec4(c.rgb*(1.-.12*fr)*k,c.a*k);float w=m*(1.-dry);ink.rgb=mix(ink.rgb,wet*ink.a,w*tint);
o=max(ink,c*trace*(1.-m))*al;}`

const WASH = `#version 300 es
precision highp float;uniform sampler2D map;uniform float p,al,wy,dp,sz;uniform vec2 scr;uniform vec3 col;in vec2 uv;out vec4 o;
vec2 mir(vec2 q){return abs(mod(q,2.)-1.);}
void main(){vec2 px=vec2(gl_FragCoord.x/dp,scr.y-gl_FragCoord.y/dp+wy)/sz;
float big=texture(map,mir(px/vec2(330.,250.))).r,mid=texture(map,mir(px.yx/vec2(120.,150.)+.37)).r,fine=texture(map,mir(px/vec2(47.,39.)+.61)).r;
float n=(big-.45)*.55+(mid-.45)*.5+(fine-.45)*.28;
vec2 q=(uv-.5)*2.;float r=length(q),s=p*.70-r*.86-n*.62;
float m=smoothstep(0.,.055,s),edge=smoothstep(0.,.03,s)*(1.-smoothstep(.03,.15,s));
float pig=.30+.55*smoothstep(.75,.2,big*.55+mid*.45)+.12*fine;
float k=m*clamp(pig+.32*edge,0.,1.)*al*(1.-smoothstep(.86,1.,r));o=vec4(col*k,k);}`

/** A drop under a word or a letter: its centre on the page, its size, when it fell (seconds), its own turn. */
export interface Drop {
  x: number
  y: number
  w: number
  h: number
  s: number
  k: number
  /** Under a headline's letter (larger, paler). */
  letter: boolean
  /** Its colour (0..1 each). */
  col: number[]
}
/** His work being painted: where it stands, how much of it (0..1), how strongly, and its colours. */
export interface Painting {
  img: HTMLImageElement
  arr: HTMLImageElement
  p: number
  al: number
  /** A work in colour keeps its own colours while wet. */
  colour: boolean
  /** The colour left in it while wet (0..1 each). */
  wet: number[]
  /** Its painted heart, in the picture (0..1): the first of it to come, beating by `beat`. */
  heart?: [number, number]
  beat?: number
}

const cl = (x: number) => Math.max(0, Math.min(1, x))
const ss = (x: number) => {
  x = cl(x)
  return x * x * (3 - 2 * x)
}
const rnd = (k: number) => {
  const s = Math.sin(k * 127.1 + 11.7) * 43758.5
  return s - Math.floor(s)
}
/** A drop has dried away. */
export const DRY = 6.4

export class Wash {
  private gl: WebGL2RenderingContext | null
  private paint!: WebGLProgram
  private wash!: WebGLProgram
  private at = new Map<string, WebGLUniformLocation | null>()
  private spread: WebGLTexture | null = null
  private work: { img: HTMLImageElement; map: WebGLTexture; arr: WebGLTexture } | null = null
  private clean = true
  private dead = false

  constructor(
    private cv: HTMLCanvasElement,
    private phone: boolean,
  ) {
    this.gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
    const gl = this.gl
    if (!gl) return
    try {
      this.paint = this.make(gl, PAINT)
      this.wash = this.make(gl, WASH)
    } catch {
      this.gl = null
      return
    }
    cv.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.gl = null
    })
    gl.enable(gl.BLEND)
    const img = new Image()
    img.onload = () => {
      if (this.gl && !this.dead) this.spread = this.texture(img, false)
    }
    img.src = COVER_ARR.d
  }

  /** Whether it can draw (else the works fade in and the words have no wash). */
  get ok() {
    return !!this.gl
  }

  private make(gl: WebGL2RenderingContext, frag: string) {
    const p = gl.createProgram()
    for (const [type, src] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, frag],
    ] as const) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('wash')
    return p
  }

  private u(p: WebGLProgram, name: string) {
    const k = (p === this.paint ? 'p' : 'w') + name
    if (!this.at.has(k)) this.at.set(k, this.gl!.getUniformLocation(p, name))
    return this.at.get(k)!
  }

  private texture(img: HTMLImageElement, mip: boolean) {
    const gl = this.gl!
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    if (mip) gl.generateMipmap(gl.TEXTURE_2D)
    return t
  }

  /** The moment `now` (seconds), the page scrolled to `y`: the washes, `soft` of them left, then the work over them. */
  draw(now: number, y: number, drops: readonly Drop[], soft: number, art: Painting | null) {
    const gl = this.gl
    if (!gl) return
    const wet = this.spread && soft > 0 ? drops : []
    if (!wet.length && !art) {
      if (!this.clean) gl.clear(gl.COLOR_BUFFER_BIT)
      this.clean = true
      return
    }
    this.clean = false
    const W = this.cv.clientWidth
    const H = this.cv.clientHeight
    const dp = Math.min(devicePixelRatio || 1, 2)
    const w = Math.round(W * dp)
    const h = Math.round(H * dp)
    if (this.cv.width !== w || this.cv.height !== h) {
      this.cv.width = w
      this.cv.height = h
    }
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    if (wet.length) {
      const P = this.wash
      gl.useProgram(P)
      // joined by their darkest, never adding up
      gl.blendEquation(gl.MAX)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.spread)
      gl.uniform2f(this.u(P, 'scr'), W, H)
      gl.uniform1f(this.u(P, 'dp'), dp)
      gl.uniform1f(this.u(P, 'wy'), y)
      gl.uniform1f(this.u(P, 'sz'), this.phone ? 1.15 : 1.75)
      for (const d of wet) {
        const t = now - d.s
        if (t <= 0 || t > DRY) continue
        const grow = 1 - (1 - cl(t / (d.letter ? 1.7 : 1.5))) ** 3
        const al = d.letter ? 0.62 * (1 - ss((t - 1.4) / 4.6)) : 0.74 * (1 - ss((t - 1.6) / 4.6))
        const bw = d.letter ? d.w + 170 : d.w + d.h * 1.8 + 58
        const bh = d.letter ? d.h * 2.3 : d.h * 2.5 + 46
        const cy = d.y - y
        if (cy + bh < 0 || cy - bh > H) continue
        const r = (rnd(d.k) - 0.5) * 0.5
        gl.uniform2f(this.u(P, 'rot'), Math.cos(r) * (rnd(d.k + 9) > 0.5 ? 1 : -1), Math.sin(r))
        gl.uniform4f(this.u(P, 'box'), d.x - bw / 2, cy - bh / 2, bw, bh)
        gl.uniform1f(this.u(P, 'p'), d.letter ? 0.3 + 0.7 * grow : 0.35 + 0.65 * grow)
        gl.uniform1f(this.u(P, 'al'), al * soft)
        gl.uniform3f(this.u(P, 'col'), d.col[0], d.col[1], d.col[2])
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    }
    if (art && art.al > 0 && art.img.naturalWidth && art.arr.naturalWidth) {
      if (this.work?.img !== art.img) {
        this.drop()
        this.work = { img: art.img, map: this.texture(art.img, true), arr: this.texture(art.arr, false) }
      }
      const b = art.img.getBoundingClientRect()
      const P = this.paint
      gl.useProgram(P)
      gl.blendEquation(gl.FUNC_ADD)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, this.work!.arr)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.work!.map)
      gl.uniform1i(this.u(P, 'map'), 0)
      gl.uniform1i(this.u(P, 'arr'), 1)
      gl.uniform2f(this.u(P, 'scr'), W, H)
      gl.uniform2f(this.u(P, 'rot'), 1, 0)
      gl.uniform4f(this.u(P, 'box'), b.left, b.top, b.width, b.height)
      gl.uniform1f(this.u(P, 'p'), art.p)
      gl.uniform1f(this.u(P, 'trace'), art.colour ? 0.07 : 0.085)
      gl.uniform1f(this.u(P, 'tint'), art.colour ? 0.12 : 0.5)
      gl.uniform1f(this.u(P, 'al'), art.al)
      gl.uniform3f(this.u(P, 'wet'), art.wet[0], art.wet[1], art.wet[2])
      gl.uniform1f(this.u(P, 'hw'), art.heart ? 0.62 : 0)
      gl.uniform2f(this.u(P, 'hc'), art.heart?.[0] ?? 0, art.heart?.[1] ?? 0)
      gl.uniform1f(this.u(P, 'beat'), art.beat ?? 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  }

  /** The work it was painting stands on the page by itself: its pictures leave the graphics chip. */
  drop() {
    if (this.gl && this.work) {
      this.gl.deleteTexture(this.work.map)
      this.gl.deleteTexture(this.work.arr)
    }
    this.work = null
  }

  end() {
    this.dead = true
    this.drop()
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext()
    this.gl = null
  }
}
