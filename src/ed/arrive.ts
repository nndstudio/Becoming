/**
 * How a treated work arrives in the editorial edition: blooming as one of his clips does (bloom.ts, three.js, loaded
 * only when the first work arrives) where the browser can draw it; otherwise a plain fade. With reduced motion it is
 * simply there.
 */
import { gsap } from 'gsap'

type BloomModule = typeof import('./bloom')
let mod: Promise<BloomModule | null> | null = null
/** Loads the bloom (and three.js) once; null where it cannot load. */
export const loadBloom = () => (mod ??= import('./bloom').catch(() => null))

export async function arrive(layer: HTMLElement, img: HTMLImageElement, arr: string, motion: boolean, duration = 2.2): Promise<void> {
  if (!motion) {
    img.style.opacity = ''
    return
  }
  img.style.opacity = '0'
  const m = await loadBloom()
  if (!layer.isConnected) return
  if (m && m.canBloom()) return m.bloom(layer, img, arr, duration)
  try {
    await img.decode()
  } catch {
    // shown as it is
  }
  await gsap.to(img, { opacity: 1, duration: 0.9, ease: 'power1.inOut', clearProps: 'opacity' })
}

/** A treated work in a new layer of `host` (the old ones fade and go), arriving as above. */
export function layerIn(host: HTMLElement, src: string, arr: string, motion: boolean, alt = '', duration?: number) {
  for (const old of [...host.children] as HTMLElement[]) {
    if (old.classList.contains('is-leaving')) continue
    old.classList.add('is-leaving')
    window.setTimeout(() => old.remove(), 700)
  }
  const layer = document.createElement('div')
  const img = new Image()
  img.alt = alt
  img.decoding = 'async'
  img.src = src
  layer.append(img)
  host.append(layer)
  void arrive(layer, img, arr, motion, duration)
  return layer
}
