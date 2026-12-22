import type { QualityTier } from './store'

export interface Capabilities {
  webgl: boolean
  /** Reason WebGL is unavailable or disabled, for the status line / debugging. */
  reason?: string
  tier: QualityTier
}

/**
 * Probe WebGL2 support without keeping a context alive. three r163+ is
 * WebGL2-only, so WebGL1-only devices go straight to the editorial fallback.
 */
export function probeWebGL(allowSoftware = false): { ok: boolean; reason?: string } {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: !allowSoftware })
    if (!gl) {
      const soft = document.createElement('canvas').getContext('webgl2')
      if (soft) {
        soft.getExtension('WEBGL_lose_context')?.loseContext()
        return { ok: false, reason: 'software-rendered WebGL' }
      }
      return { ok: false, reason: 'WebGL2 unavailable' }
    }
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    if (maxTex < 2048) return { ok: false, reason: 'GPU texture limit too low' }
    return { ok: true }
  } catch {
    return { ok: false, reason: 'WebGL probe failed' }
  }
}

/** Heuristic starting tier; PerformanceMonitor adjusts it at runtime. */
function initialTier(): QualityTier {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  if (nav.connection?.saveData) return 0
  const cores = nav.hardwareConcurrency ?? 4
  const memory = nav.deviceMemory ?? 4
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const pixels = window.screen.width * window.screen.height * Math.min(window.devicePixelRatio || 1, 2) ** 2
  // Desktop starts at native DPR (capped at 2); the PerformanceMonitor steps
  // down if frames drop. Only clearly constrained devices start lower.
  if (cores <= 2 || memory <= 2) return 0
  if (coarse && (cores <= 4 || pixels > 9_000_000)) return 1
  return 2
}

export function detectCapabilities(): Capabilities {
  const params = new URLSearchParams(window.location.search)
  const forced = params.get('gl')
  if (forced === '0' || forced === 'off') return { webgl: false, reason: 'disabled by ?gl=off', tier: 0 }

  // ?gl=force accepts software renderers (QA / headless browsers).
  const probe = probeWebGL(forced === 'force')
  const q = params.get('quality')
  const tier: QualityTier = q === 'low' ? 0 : q === 'medium' ? 1 : q === 'high' ? 2 : initialTier()
  return { webgl: probe.ok, reason: probe.reason, tier }
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
