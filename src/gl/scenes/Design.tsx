/**
 * III — Beyond the Interface. The scene only holds the world and tells it the beat: the world itself (gl/code/world.ts)
 * is fetched as the visitor comes near the chapter, so the stage does not wait for it.
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { DESIGN_STEPS, type DesignStep } from '../../content/design'
import { onAct } from '../../design/hand'
import { director, phaseOf } from '../../director/director'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import type { Lay, World } from '../code/world'

const FULL = new Set(['disciplines', 'system', 'directory'])
const layOf = (s: DesignStep): Lay => (FULL.has(s.kind) ? 'full' : s.view === 'one' ? 'side' : s.kind === 'title' || s.kind === 'card' || s.kind === 'pirates' || s.view === 'brands' ? 'foot' : 'side')

export function Design({ index, camera, reduced }: SceneProps) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const group = useMemo(() => new THREE.Group(), [])
  const st = useRef({ world: null as World | null, asked: false, beat: -1, w: 0, h: 0, near: 0 })

  useEffect(() => {
    scene.background = new THREE.Color('#000')
  }, [scene])
  // A touch is answered even while the stage draws only when woken (reduced motion).
  useEffect(() => onAct(() => stage.invalidate()), [])

  useFrame((state, dt) => {
    const m = st.current
    const ph = phaseOf(index)
    if (!m.world) {
      // beside this chapter for a moment, or in it
      m.near = Math.abs(director.to - index) <= 1 && !director.busy ? m.near + dt : 0
      if (!m.asked && (ph.live || m.near > 2)) {
        m.asked = true
        import('../code/world')
          .then((k) => k.createWorld(gl, reduced))
          .then((world) => {
            m.world = world
            group.add(world.group)
            stage.awakeUntil = performance.now() + 1500
            stage.invalidate()
          })
          .catch(() => window.setTimeout(() => (m.asked = false), 3000))
      }
      return
    }
    if (!ph.live) {
      if (m.beat >= 0) {
        m.beat = -1
        m.world.rest()
      }
      return
    }
    const { width, height } = state.size
    if (width !== m.w || height !== m.h) {
      m.w = width
      m.h = height
      m.world.size(width, height)
    }
    if (ph.beat !== m.beat) {
      m.beat = ph.beat
      const views = [ph.beat - 1, ph.beat, ph.beat + 1, ph.beat + 2].flatMap((b) => DESIGN_STEPS[b]?.view ?? [])
      m.world.keep(views)
      const s = DESIGN_STEPS[ph.beat] ?? DESIGN_STEPS[0]
      m.world.go(s.view, layOf(s))
    }
    m.world.frame(Math.min(0.05, dt), camera, director.paused)
  })

  return <primitive object={group} />
}
