/**
 * III — Beyond the Interface. The world is designed in code
 * (gl/sets/Design.ts): seven environments, one per scene, coming in through
 * an ink edge, each moving on its own clock. In the convergence, pigment
 * reconstructs one of his works: it gathers out of fragments over the ink,
 * covers the frame and lives by its own recipe (content/life.ts), with a
 * shade on the words' side.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CONVERGENCE_ART, DESIGN_ART, DESIGN_STEPS, designArtOf } from '../../content/design'
import { ARTWORKS } from '../../content/story'
import { phaseOf } from '../../director/director'
import { audio } from '../../audio/engine'
import { createMount, damp, look, visibleHeight } from '../kit'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { frameOf, useDeferredTextures } from './common'
import { designMask, designWorld } from '../sets/Design'

const D = 6
const DRIFT = 48
const BLANK = (() => {
  const t = new THREE.DataTexture(new Uint8Array([5, 5, 6, 255]), 1, 1)
  t.needsUpdate = true
  return t
})()

export function Design({ index, camera, reduced }: SceneProps) {
  const set = useMemo(() => {
    const group = new THREE.Group()
    const world = designWorld()
    const veil = designMask(world.u)
    const mount = createMount(CONVERGENCE_ART, BLANK, 'design-0')
    mount.group.children[0].visible = false
    mount.group.visible = false
    mount.group.renderOrder = 20
    const shadeU = { uPortrait: { value: 0 }, uAmount: { value: 0 } }
    const shade = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: shadeU,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uPortrait, uAmount; varying vec2 vUv;
void main(){
  float side = mix(1.0 - smoothstep(0.0, 0.62, vUv.x), 1.0 - smoothstep(0.0, 0.7, vUv.y), uPortrait);
  float a = min(0.92, (0.8 * side * side * (3.0 - 2.0 * side) + 0.1) * uAmount);
  gl_FragColor = vec4(0.02, 0.02, 0.03, a);
}`,
      }),
    )
    shade.renderOrder = 30
    group.add(world.mesh, mount.group, shade, veil)
    return { group, world, veil, mount, shade, shadeU, loaded: false }
  }, [])

  const textures = useDeferredTextures(
    DESIGN_ART,
    (_, t) => {
      set.mount.setTexture(t)
      set.loaded = true
    },
    () => {
      set.mount.setTexture(BLANK)
      set.loaded = false
    },
  )

  const st = useMemo(() => ({ scene: -1, from: 0, mix: 1, at: 0, open: 0, beat: -1, want: new Set<number>() }), [])
  const fwd = useMemo(() => new THREE.Vector3(), [])
  const c = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) {
      if (st.want.size) {
        st.want.clear()
        textures.ensure(st.want)
      }
      return
    }
    const f = frameOf(state)
    const time = state.clock.elapsedTime
    const step = DESIGN_STEPS[ph.beat] ?? DESIGN_STEPS[0]
    const want = designArtOf(step)

    // Hold the convergence's work on the GPU only near the convergence.
    if (ph.beat !== st.beat) {
      st.beat = ph.beat
      st.want.clear()
      for (const b of [ph.beat - 1, ph.beat, ph.beat + 1, ph.beat + 2, ph.beat + 3]) {
        const s = DESIGN_STEPS[b]
        if (s && designArtOf(s)) st.want.add(0)
      }
      textures.ensure(st.want)
    }

    const u = set.world.u
    if (step.scene !== st.scene) {
      st.from = st.scene < 0 ? step.scene : st.scene
      st.mix = st.scene < 0 || reduced ? 1 : 0
      st.scene = step.scene
      if (st.from !== step.scene) st.at = 0
    }
    st.mix = Math.min(1, st.mix + dt / 2.4)
    st.at = reduced ? step.at : damp(st.at, step.at, 0.35, dt)
    u.uTime.value = reduced ? 20 : time
    u.uAspect.value = f.aspect
    u.uA.value = st.from
    u.uB.value = step.scene
    u.uMix.value = st.mix * st.mix * (3 - 2 * st.mix)
    u.uAt.value = st.at
    u.uLevel.value = audio.levels.rms
    u.uPortrait.value = f.portrait ? 1 : 0
    // The tokens step back while an exhibit holds the stage.
    u.uQuiet.value = damp(u.uQuiet.value, step.kind === 'disciplines' || step.kind === 'system' ? 1 : 0, 2, dt)
    // The opening is calm; the first world rises out of it on the first card.
    u.uCalm.value = damp(u.uCalm.value, step.kind === 'title' ? 1 : 0, step.kind === 'title' ? 3 : 0.9, dt)
    const p = u.uPointer.value
    p.x = damp(p.x, reduced ? 0 : stage.pointer.x, 3, dt)
    p.y = damp(p.y, reduced ? 0 : stage.pointer.y, 3, dt)

    camera.position.set(0, 0, D)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    camera.getWorldDirection(fwd)

    // The work gathers out of fragments over the ink (pigment reconstructing it), and leaves through ink.
    const showing = !!want && set.loaded
    const speed = reduced ? 30 : 1
    st.open = showing ? Math.min(1, st.open + dt * speed * 0.3) : Math.max(0, st.open - dt * speed * 0.9)
    const vh = visibleHeight(D)
    const vw = vh * f.aspect
    const on = st.open > 0.001 && set.loaded
    set.mount.group.visible = on
    if (on) {
      const a = ARTWORKS[CONVERGENCE_ART]
      const ar = (a.width * (a.crop[2] - a.crop[0])) / (a.height * (a.crop[3] - a.crop[1]))
      const phase = reduced ? 0.5 : 0.5 - 0.5 * Math.cos((time / DRIFT) * Math.PI)
      const breathe = reduced ? 1 : 1 + 0.04 * (0.5 - 0.5 * Math.cos((time / 23) * Math.PI))
      const zoom = 1.06 * (f.portrait ? 1.12 : 1) * breathe * (1 + (reduced ? 0 : (1 - st.open) * 0.06))
      let su = 1
      let sv = 1
      if (ar > f.aspect) su = f.aspect / ar
      else sv = ar / f.aspect
      su /= zoom
      sv /= zoom
      const sx = 0.5 + (reduced ? 0 : look.x * 0.01)
      const sy = 0.45 + (phase - 0.5) * 0.08 - (reduced ? 0 : look.y * 0.01)
      const px = f.portrait ? 0.5 : 0.64
      const py = f.portrait ? 0.34 : 0.46
      const u0 = THREE.MathUtils.clamp(sx - su * px, 0, 1 - su)
      const v0 = THREE.MathUtils.clamp(sy - sv * py, 0, 1 - sv)
      const base = a.crop
      const bw = base[2] - base[0]
      const bh = base[3] - base[1]
      ;(set.mount.uniforms.uCrop.value as THREE.Vector4).set(base[0] + bw * u0, base[1] + bh * v0, base[0] + bw * (u0 + su), base[1] + bh * (v0 + sv))
      c.copy(camera.position).addScaledVector(fwd, D)
      set.mount.update(camera, c, vw, vh)
    }
    // The world, drawn again over the work wherever it has not yet gathered.
    set.veil.visible = on && st.open < 0.999
    u.uOpen.value = st.open
    c.copy(camera.position).addScaledVector(fwd, D - 0.01)
    set.shade.position.copy(c)
    set.shade.quaternion.copy(camera.quaternion)
    set.shade.scale.set(vw * 1.01, vh * 1.01, 1)
    set.shadeU.uPortrait.value = f.portrait ? 1 : 0
    set.shadeU.uAmount.value = damp(set.shadeU.uAmount.value, on ? st.open : 0, 1.2, dt)
    set.shade.visible = set.shadeU.uAmount.value > 0.002
  })

  return <primitive object={set.group} />
}
