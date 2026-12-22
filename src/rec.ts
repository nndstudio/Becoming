/**
 * A recorder for the review preview only (VITE_REC=1; an ordinary build holds none of it): what a phone does through the
 * way in, written down as it happens, so a fault that shows on one iPhone and nowhere here can be read (his iPhone goes
 * black after the intro, 2026-12-22). It keeps the kind of browser, the screen's size, and what the page itself is
 * doing; nothing about the person. Kept in the browser as it goes, so a page the phone throws away leaves its last
 * lines, and in the private preview's own store.
 */
interface Store {
  doc(path: string): { set(data: unknown): Promise<unknown> }
}
interface Run {
  id: string
  began: string
  ended: string
  lines: string[]
}

const KEY = 'becoming.rec'
const FOR = 75000

function record() {
  const t0 = performance.now()
  const run: Run = { id: Date.now().toString(36), began: new Date().toISOString(), ended: '', lines: [] }
  let before: Run | null = null
  try {
    before = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Run | null
  } catch {
    // private mode
  }
  let store: Store | null = null
  let busy = false
  let dirty = false
  const send = async () => {
    if (!store || busy || !dirty) return
    busy = true
    dirty = false
    try {
      await store.doc(`runs/${run.id}`).set({ ...run, lines: run.lines.join('\n') })
      tag('sent')
    } catch (e) {
      tag('not sent: ' + String(e).slice(0, 80))
    }
    busy = false
  }
  const say = (what: string) => {
    if (run.lines.length > 900) return
    run.lines.push(`${((performance.now() - t0) / 1000).toFixed(2)} ${what}`)
    dirty = true
    try {
      localStorage.setItem(KEY, JSON.stringify(run))
    } catch {
      // private mode
    }
  }

  const el = document.createElement('div')
  // well above a phone's own bars, and readable on the black and on the white (his word, 2026-12-22)
  el.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 150px);transform:translateX(-50%);z-index:9999;pointer-events:none;white-space:nowrap;padding:7px 14px;border-radius:99px;font:600 14px/1.3 monospace;color:#fff;background:rgba(20,20,20,.86);outline:1px solid rgba(255,255,255,.55)'
  document.documentElement.append(el)
  const tag = (s: string) => (el.textContent = `phone check ${run.id} · ${s}`)
  tag('recording')

  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  say(`begin nav=${nav?.type} ${innerWidth}x${innerHeight} dpr=${devicePixelRatio} screen=${screen.width}x${screen.height} framed=${self !== top} reduced=${matchMedia('(prefers-reduced-motion: reduce)').matches} seen=${(() => { try { return localStorage.getItem('becoming.house') } catch { return 'none' } })()}`)
  say(navigator.userAgent)
  if (before && !before.ended) say(`THE PAGE BEFORE (${before.id}, ${before.began}) NEVER ENDED; its last: ${before.lines.slice(-6).join(' | ')}`)

  addEventListener('error', (e) => say(`ERROR ${e.message} ${(e.target as HTMLElement | null)?.tagName ?? ''} ${(e.target as HTMLImageElement | null)?.src ?? ''}`), true)
  addEventListener('unhandledrejection', (e) => say(`REJECTED ${String(e.reason).slice(0, 200)}`))
  for (const k of ['warn', 'error'] as const) {
    const was = console[k]
    console[k] = (...a: unknown[]) => {
      say(`console.${k} ${a.map(String).join(' ').slice(0, 300)}`)
      was.apply(console, a)
    }
  }
  document.addEventListener('visibilitychange', () => say(`visibility ${document.visibilityState}`))
  addEventListener('pagehide', (e) => {
    say(`pagehide kept=${e.persisted}`)
    run.ended = 'left'
    say('left')
  })
  addEventListener('pointerdown', (e) => say(`touch ${Math.round(e.clientX)},${Math.round(e.clientY)} on ${name(e.target as Element)}`), true)

  // every graphics context: asked for, lost, given back
  const all: { c: HTMLCanvasElement; g: WebGL2RenderingContext }[] = []
  const get = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, k: string, o?: unknown) => unknown
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, o?: unknown) {
    const g = get.call(this, k, o)
    if (/webgl/.test(k) && !all.some((x) => x.g === g)) {
      say(`context ${k} ${g ? 'given' : 'REFUSED'} to ${this.className || 'canvas'}`)
      if (g) {
        all.push({ c: this, g: g as WebGL2RenderingContext })
        const d = (g as WebGL2RenderingContext).getExtension('WEBGL_debug_renderer_info')
        if (all.length === 1) say(`gpu ${d ? (g as WebGL2RenderingContext).getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'} float=${!!(g as WebGL2RenderingContext).getExtension('EXT_color_buffer_float')} half=${!!(g as WebGL2RenderingContext).getExtension('EXT_color_buffer_half_float')}`)
        this.addEventListener('webglcontextlost', () => say(`CONTEXT LOST ${this.className || 'canvas'} ${this.width}x${this.height}`))
      }
    }
    return g
  } as typeof HTMLCanvasElement.prototype.getContext

  // what the way in has really drawn, at five places, twice a second
  let looked = 0
  const P = WebGL2RenderingContext.prototype
  const draw = P.drawArrays
  P.drawArrays = function (this: WebGL2RenderingContext, ...a: Parameters<typeof draw>) {
    draw.apply(this, a)
    const now = performance.now()
    const c = this.canvas as HTMLCanvasElement
    if (now - looked < 500 || c.className !== 'house-light' || this.getParameter(this.FRAMEBUFFER_BINDING)) return
    looked = now
    const px = new Uint8Array(4)
    const at = [[0.5, 0.5], [0.5, 0.25], [0.5, 0.75], [0.2, 0.5], [0.8, 0.5]].map(([x, y]) => {
      this.readPixels(Math.floor(c.width * x), Math.floor(c.height * y), 1, 1, this.RGBA, this.UNSIGNED_BYTE, px)
      return [...px].map((v) => v.toString(16).padStart(2, '0')).join('')
    })
    say(`drawn ${c.width}x${c.height} ${at.join(' ')} err=${this.getError()}`)
  }

  const name = (e: Element | null) => (e ? `${e.tagName.toLowerCase()}.${String(e.getAttribute('class') ?? '').slice(0, 50)}` : 'nothing')
  let last = ''
  let gap = 0
  let prev = performance.now()
  const beat = (now: number) => {
    gap = Math.max(gap, now - prev)
    prev = now
    if (now - t0 < FOR) requestAnimationFrame(beat)
  }
  requestAnimationFrame(beat)
  let n = 0
  const id = window.setInterval(() => {
    n++
    const h = document.querySelector<HTMLElement>('.house')
    const ed = document.querySelector('.ed')
    const st = ed && getComputedStyle(ed)
    const now = [
      `house=${h ? h.className.replace('house', '').trim() || 'stands' : 'none'}`,
      `ms=${h?.dataset.ms ?? '-'}`,
      `ed=${ed ? `${String(ed.getAttribute('class')).slice(0, 60)} op=${st!.opacity} vis=${st!.visibility}` : 'none'}`,
      `gl=${!!document.querySelector('.is-gl')}`,
      `curtain=${document.querySelector('.curtain')?.className ?? '-'}`,
      `ground=${getComputedStyle(document.documentElement).backgroundColor}`,
      `top=${document.elementsFromPoint(innerWidth / 2, innerHeight / 2).slice(0, 3).map(name).join(' < ')}`,
      `canvases=${[...document.querySelectorAll('canvas')].map((c) => `${c.className}:${c.width}x${c.height}`).join(',')}`,
      `lost=${all.filter((x) => x.g.isContextLost()).length}/${all.length}`,
    ].join(' ')
    if (now !== last || n % 12 === 0) say(`${now === last ? 'same' : now} gap=${Math.round(gap)} y=${Math.round(scrollY)}`)
    last = now
    gap = 0
    if (performance.now() - t0 > FOR) {
      window.clearInterval(id)
      run.ended = 'whole'
      say('end of the recording')
      void send()
    }
  }, 250)
  window.setInterval(() => void send(), 1500)

  const claude = (window as Window & { claude?: { use(n: string): Promise<unknown> } }).claude
  if (!claude) return tag('recording here only')
  void claude.use('db').then((db) => {
    store = db as Store | null
    if (!store) return tag('no store')
    if (before && !before.ended) void store.doc(`runs/${before.id}`).set({ ...before, ended: 'thrown away', lines: before.lines.join('\n') }).catch(() => undefined)
    void send()
  })
}

if (import.meta.env.VITE_REC === '1') record()
