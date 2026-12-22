import * as THREE from 'three'

const AGAIN = [500, 1500, 4000]

/** Pictures given to the graphics chip one at a time: all of a stage's at once, as it is built, is a load a phone may
 *  answer by taking the graphics away. */
const queue: (() => void)[] = []
let busy = false
export function giveInTurn(gl: THREE.WebGLRenderer, t: THREE.Texture) {
  queue.push(() => !gl.getContext().isContextLost() && gl.initTexture(t))
  if (busy) return
  busy = true
  const next = () => {
    const f = queue.shift()
    if (!f) return void (busy = false)
    f()
    window.setTimeout(next, 90)
  }
  window.setTimeout(next, 90)
}

/**
 * A work's picture for the stage. One that does not come is asked for again, and the stage never waits for it nor falls
 * with it: it stands on a clear texel until its file is here (2026-12-22: one picture that failed after the intro took
 * the whole exhibition down, and the page went dark and opened as the editorial edition on his iPhone).
 */
export class SurePicture extends THREE.TextureLoader {
  override load(url: string, onLoad?: (t: THREE.Texture<HTMLImageElement>) => void) {
    const t = new THREE.Texture<HTMLImageElement>()
    let told = false
    const tell = () => {
      if (!told) onLoad?.(t)
      told = true
    }
    const ask = (n: number) => {
      const img = new Image()
      img.onload = () => {
        // a texture already standing has its size for good: made again at the picture's own
        if (told) t.dispose()
        t.image = img
        t.needsUpdate = true
        tell()
      }
      img.onerror = () => {
        if (n === 1 && !told) {
          const c = document.createElement('canvas')
          c.width = c.height = 1
          t.image = c as unknown as HTMLImageElement
          t.needsUpdate = true
          tell()
        }
        window.setTimeout(() => ask(n + 1), AGAIN[n] ?? 15000)
      }
      img.src = url
    }
    ask(0)
    return t
  }
}
