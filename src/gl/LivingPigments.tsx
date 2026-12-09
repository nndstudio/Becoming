import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { ARTWORKS, ART_BASE, ENVIRONMENTS, ENV_INDEX, type ArtworkId, type Environment } from '../content/story'
import { QUALITY, stage, type QualityTier } from './store'
import { shaders } from './shaders'
import { PRELUDE_ARRIVAL, PRELUDE_PANELS, preludeCameraZ, preludePanelZ } from './prelude'

const ART_LIST = Object.values(ARTWORKS)
const ART_URLS = ART_LIST.map((a) => ART_BASE + a.file)
const LAST = ENVIRONMENTS.length - 1
const FOV = 32
const TAN_HALF_FOV = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
const BASE_DISTANCE = 6
const PROLOGUE = ENVIRONMENTS[ENV_INDEX.prologue]
const OPENING = ENVIRONMENTS[ENV_INDEX.opening]

/** The room. */
const WALL_Z = -1.6
const PANEL_DEPTH = 0.05 // the mount's thickness (world units)
const SHADOW_OFFSET = new THREE.Vector2(0.16, -0.22)
const EDGE_COLOR = '#1b1a18'

/**
 * Magnification ceiling: one source pixel may cover at most this many device
 * pixels. 1 = never enlarge the artwork beyond its native resolution.
 */
const MAX_MAGNIFICATION = 1

const CORNERS = [
  [-0.5, 0.5],
  [0.5, 0.5],
  [0.5, -0.5],
  [-0.5, -0.5],
] as const

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const lerp = THREE.MathUtils.lerp
const damp = THREE.MathUtils.damp
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** Smootherstep: gentle departure and arrival for every transition. */
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

function cropAspect(id: ArtworkId) {
  const a = ARTWORKS[id]
  const [u0, v0, u1, v1] = a.crop
  return ((u1 - u0) * a.width) / ((v1 - v0) * a.height)
}
/** Native pixel height of the displayed (cropped) region. */
function nativeHeight(id: ArtworkId) {
  const a = ARTWORKS[id]
  return (a.crop[3] - a.crop[1]) * a.height
}

interface Layout {
  w: number
  h: number
  x: number
  y: number
}

/**
 * Where an environment's artwork hangs, in world units, for the current
 * viewport — then clamped so that, seen from this environment's camera
 * distance, it never exceeds its native pixel size on this display.
 */
function layoutFor(env: Environment, vw: number, vh: number, canvasPxH: number, out: Layout) {
  const aspect = cropAspect(env.art)
  const wide = vw / vh > 1.05
  let maxW: number, maxH: number, x: number, y: number
  if (wide) {
    if (env.side === 0) {
      maxW = vw * 0.56
      maxH = vh * 0.7
      x = 0
      y = 0
    } else {
      maxW = vw * 0.4
      maxH = vh * 0.68
      x = env.side * vw * 0.2
      y = 0.01 * vh
    }
  } else {
    maxW = vw * 0.86
    maxH = env.side === 0 ? vh * 0.56 : vh * 0.44
    x = 0
    y = env.side === 0 ? vh * 0.06 : vh * 0.19
  }
  // Fidelity clamp: projected px = h * canvasPxH / (vh * dolly).
  const nativeMaxH = (nativeHeight(env.art) * vh * env.shot.dolly * MAX_MAGNIFICATION) / canvasPxH
  const h = Math.min(maxH, maxW / aspect, nativeMaxH)
  out.w = h * aspect
  out.h = h
  out.x = x
  out.y = y
  return out
}

function pigmentMaterial(uniforms: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    vertexShader: shaders.pigment.vertex,
    fragmentShader: shaders.pigment.fragment,
    uniforms,
    transparent: true,
  })
}

interface Props {
  tier: QualityTier
  reduced: boolean
  onReady: () => void
}

export function LivingPigments({ tier, reduced, onReady }: Props) {
  const gl = useThree((s) => s.gl)
  const loaded = useTexture(ART_URLS) as THREE.Texture[]

  // Texture setup, once per texture: sRGB decode, trilinear + anisotropic
  // minification, linear magnification (which the layout clamp avoids).
  const maxAniso = Math.min(8, gl.capabilities.getMaxAnisotropy())
  const textures = {} as Record<ArtworkId, THREE.Texture>
  ART_LIST.forEach((art, i) => {
    const t = loaded[i]
    if (t.colorSpace !== THREE.SRGBColorSpace) {
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = maxAniso
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.magFilter = THREE.LinearFilter
      t.generateMipmaps = true
      t.needsUpdate = true
    }
    textures[art.id] = t
  })
  const texRef = useRef(textures)
  texRef.current = textures

  const q = QUALITY[tier]

  // ---------------------------------------------------------------------------
  // Uniforms & materials — created ONCE, mutated in useFrame. Materials are
  // built by hand and attached with <primitive>: R3F copies a JSX `uniforms`
  // prop into the material's own objects, detaching shared uniforms.
  // ---------------------------------------------------------------------------
  const gpu = useMemo(() => {
    const first = loaded[0]
    const shared = {
      uTexA: { value: first },
      uTexB: { value: first },
      uCropA: { value: new THREE.Vector4(0, 0, 1, 1) },
      uCropB: { value: new THREE.Vector4(0, 0, 1, 1) },
      uAspectA: { value: 1 },
      uAspectB: { value: 1 },
      uPlaneAspect: { value: 1 },
      uMix: { value: 0 },
      uTime: { value: 0 },
      uIntro: { value: 0 },
      uVelocity: { value: 0 },
      uAccent: { value: new THREE.Color() },
    }
    const pigment = {
      ...shared,
      uFlow: { value: 1 },
      uPresence: { value: 1 },
    }
    const dust = {
      ...shared,
      uDust: { value: 0.5 },
      uPixelRatio: { value: 1 },
      uPlaneCenter: { value: new THREE.Vector3() },
      uPlaneSize: { value: new THREE.Vector2(1, 1) },
      uVolume: { value: new THREE.Vector2(4, 3) },
      uPointerWorld: { value: new THREE.Vector3(99, 99, 0) },
      uPointerForce: { value: 0 },
      uTunnel: { value: 1 },
    }
    const wall = {
      uTopA: { value: new THREE.Color() },
      uBottomA: { value: new THREE.Color() },
      uTopB: { value: new THREE.Color() },
      uBottomB: { value: new THREE.Color() },
      uMix: { value: 0 },
      uTime: shared.uTime,
      uArtCenter: { value: new THREE.Vector2() },
      uArtHalf: { value: new THREE.Vector2(1, 1) },
      uArtPresence: { value: 1 },
      uLight: { value: 0 },
      uShadowOffset: { value: SHADOW_OFFSET.clone() },
    }
    const edge = {
      uEdge: { value: new THREE.Color(EDGE_COLOR) },
      uOpacity: { value: 1 },
    }
    const panels = PRELUDE_PANELS.map((p) => {
      const art = ARTWORKS[p.art]
      const tex = loaded[ART_LIST.findIndex((a) => a.id === p.art)]
      const [u0, v0, u1, v1] = art.crop
      const u = {
        uTexA: { value: tex },
        uTexB: { value: tex },
        uCropA: { value: new THREE.Vector4(u0, v0, u1, v1) },
        uCropB: { value: new THREE.Vector4(u0, v0, u1, v1) },
        uAspectA: { value: cropAspect(p.art) },
        uAspectB: { value: cropAspect(p.art) },
        uPlaneAspect: { value: cropAspect(p.art) },
        uMix: { value: 0 },
        uTime: shared.uTime,
        uIntro: { value: 1 },
        uAccent: { value: new THREE.Color(p.accent) },
        uFlow: { value: 1 },
        uPresence: { value: 0 },
      }
      return { def: p, uniforms: u, material: pigmentMaterial(u) }
    })

    const materials = {
      wall: new THREE.ShaderMaterial({ vertexShader: shaders.wall.vertex, fragmentShader: shaders.wall.fragment, uniforms: wall }),
      edge: new THREE.ShaderMaterial({
        vertexShader: shaders.edge.vertex,
        fragmentShader: shaders.edge.fragment,
        uniforms: edge,
        transparent: true,
      }),
      pigment: pigmentMaterial(pigment),
      dust: new THREE.ShaderMaterial({
        vertexShader: shaders.dust.vertex,
        fragmentShader: shaders.dust.fragment,
        uniforms: dust,
        transparent: true,
        depthWrite: false,
      }),
    }
    return { shared, pigment, dust, wall, edge, panels, materials }
    // Created once by design — see the note above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(
    () => () => {
      Object.values(gpu.materials).forEach((m) => m.dispose())
      gpu.panels.forEach((p) => p.material.dispose())
    },
    [gpu],
  )

  const dustGeometry = useMemo(() => {
    const count = q.particles
    const g = new THREE.BufferGeometry()
    const seeds = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      seeds[i * 4] = Math.random() * 2 - 1
      seeds[i * 4 + 1] = Math.random() * 2 - 1
      seeds[i * 4 + 2] = Math.random()
      seeds[i * 4 + 3] = Math.random()
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
    return g
  }, [q.particles])
  useEffect(() => () => dustGeometry.dispose(), [dustGeometry])

  const mount = useRef<THREE.Group>(null)
  const surface = useRef<THREE.Mesh>(null)
  const edgeMesh = useRef<THREE.Mesh>(null)
  const prelude = useRef<THREE.Group>(null)
  const panelMeshes = useRef<(THREE.Mesh | null)[]>([])
  const live = useRef({ world: 0, time: 0, ready: false, velocity: 0, px: 0, py: 0, rect: [0, 0, 0, 0] })
  const scratch = useMemo(
    () => ({
      a: {} as Layout,
      b: {} as Layout,
      colA: new THREE.Color(),
      colB: new THREE.Color(),
      introPos: new THREE.Vector3(),
      introLook: new THREE.Vector3(),
      rigPos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      corner: new THREE.Vector3(),
    }),
    [],
  )

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const s = live.current
    const { size, camera } = state
    const { shared, pigment, dust, wall, edge, panels } = gpu
    const tex = texRef.current
    const canvasPxH = size.height * state.viewport.dpr

    // --- Timeline position (snaps exactly onto a chapter when settled) -------
    s.world = reduced ? stage.world : damp(s.world, stage.world, 3.4, dt)
    if (Math.abs(s.world - stage.world) < 5e-4) s.world = stage.world
    if (!reduced) s.time += dt
    else s.time = 18

    const intro = reduced ? 1 : stage.intro
    const arrive = smoothstep(PRELUDE_ARRIVAL - 0.16, 0.985, intro)

    const i = Math.min(LAST, Math.max(0, Math.floor(s.world)))
    const f = i >= LAST ? 0 : clamp01(s.world - i)
    const e = ease(f)
    const A = ENVIRONMENTS[i]
    const B = ENVIRONMENTS[Math.min(LAST, i + 1)]
    const tw = Math.sin(Math.PI * e)

    stage.velocity = damp(stage.velocity, 0, 3, dt)
    s.px = reduced ? 0 : damp(s.px, stage.pointer.x, 2.5, dt)
    s.py = reduced ? 0 : damp(s.py, stage.pointer.y, 2.5, dt)

    // --- Shared uniforms -----------------------------------------------------
    const cropA = ARTWORKS[A.art].crop
    const cropB = ARTWORKS[B.art].crop
    shared.uTime.value = s.time
    shared.uMix.value = e
    shared.uIntro.value = arrive
    shared.uTexA.value = tex[A.art]
    shared.uTexB.value = tex[B.art]
    shared.uCropA.value.set(cropA[0], cropA[1], cropA[2], cropA[3])
    shared.uCropB.value.set(cropB[0], cropB[1], cropB[2], cropB[3])
    shared.uAspectA.value = cropAspect(A.art)
    shared.uAspectB.value = cropAspect(B.art)
    shared.uAccent.value.copy(scratch.colA.set(A.accent)).lerp(scratch.colB.set(B.accent), e)

    const presence = lerp(A.presence, B.presence, e)
    pigment.uFlow.value = reduced ? 0 : lerp(A.flow, B.flow, e)
    pigment.uPresence.value = presence
    dust.uDust.value = reduced ? 0.2 : Math.max(lerp(A.dust, B.dust, e), 1 - arrive) * 0.7
    dust.uTunnel.value = reduced ? 0 : 1 - smoothstep(PRELUDE_ARRIVAL - 0.1, 1, intro)

    // --- The wall: palette, light, shadow ------------------------------------
    if (intro < 1 && s.world < 0.5) {
      wall.uTopA.value.set(PROLOGUE.sky[0])
      wall.uBottomA.value.set(PROLOGUE.sky[1])
      wall.uTopB.value.set(OPENING.sky[0])
      wall.uBottomB.value.set(OPENING.sky[1])
      wall.uMix.value = smoothstep(PRELUDE_ARRIVAL - 0.12, 1, intro)
    } else {
      wall.uTopA.value.set(A.sky[0])
      wall.uBottomA.value.set(A.sky[1])
      wall.uTopB.value.set(B.sky[0])
      wall.uBottomB.value.set(B.sky[1])
      wall.uMix.value = e
    }

    // --- Layout --------------------------------------------------------------
    const aspect = size.width / size.height
    const vh = 2 * BASE_DISTANCE * TAN_HALF_FOV
    const vw = vh * aspect
    const la = layoutFor(A, vw, vh, canvasPxH, scratch.a)
    const lb = layoutFor(B, vw, vh, canvasPxH, scratch.b)
    const w = lerp(la.w, lb.w, e)
    const h = lerp(la.h, lb.h, e)
    const x = lerp(la.x, lb.x, e)
    const y = lerp(la.y, lb.y, e)
    shared.uPlaneAspect.value = w / h

    wall.uArtCenter.value.set(x, y)
    wall.uArtHalf.value.set(w / 2, h / 2)
    wall.uArtPresence.value = presence * arrive * (1 - tw * 0.6)
    wall.uLight.value = arrive

    dust.uPixelRatio.value = state.viewport.dpr
    dust.uPlaneCenter.value.set(x, y, 0)
    dust.uPlaneSize.value.set(w, h)
    dust.uVolume.value.set(vw * 0.62, vh * 0.62)
    dust.uPointerWorld.value.set((stage.pointer.x * vw) / 2, (stage.pointer.y * vh) / 2, -0.8)

    // --- Story camera rig ----------------------------------------------------
    const travel = reduced ? 0 : Math.sin(Math.PI * f)
    const yaw = reduced ? 0 : lerp(A.shot.yaw, B.shot.yaw, e) + s.px * 0.035 + Math.sin(s.time * 0.13) * 0.006
    const pitch = reduced ? 0 : lerp(A.shot.pitch, B.shot.pitch, e) + s.py * 0.025 + Math.cos(s.time * 0.11) * 0.004
    const dolly = lerp(A.shot.dolly, B.shot.dolly, e) * (1 + 0.06 * travel)
    const dist = BASE_DISTANCE * dolly
    scratch.rigPos.set(
      Math.sin(yaw) * Math.cos(pitch) * dist,
      Math.sin(pitch) * dist,
      Math.cos(yaw) * Math.cos(pitch) * dist,
    )

    // --- Prelude flight ------------------------------------------------------
    const group = prelude.current
    if (intro < 0.999 && !reduced) {
      const camZ = preludeCameraZ(intro)
      const spread = Math.min(1, aspect / 1.4)
      let cx = 0
      let cy = 0
      scratch.introLook.set(0, 0, camZ - 9)
      panels.forEach((p, k) => {
        const d = p.def
        const pz = preludePanelZ(d.at)
        const px = d.x * (0.55 + 0.45 * spread)
        const focus = Math.exp(-(((intro - d.at) / 0.085) ** 2))
        cx += -px * 0.22 * focus
        cy += d.y * 0.3 * focus
        scratch.look.set(px, d.y, pz)
        scratch.introLook.lerp(scratch.look, focus * 0.45)

        // Visible only while at or below native resolution: fully gone by the
        // closest distance the size below is computed for.
        const dz = camZ - pz
        const pres = smoothstep(17, 8, dz) * smoothstep(2.4, 3.6, dz)
        p.uniforms.uPresence.value = pres
        const pm = panelMeshes.current[k]
        if (pm) {
          const ph = Math.min(1.75, (nativeHeight(d.art) * 2 * 2.4 * TAN_HALF_FOV) / canvasPxH)
          pm.scale.set(ph * cropAspect(d.art), ph, 1)
          pm.position.set(px, d.y, pz)
          pm.rotation.set(0, d.ry * 0.5, 0)
          pm.visible = pres > 0.001
        }
      })
      scratch.introPos.set(cx, cy, camZ)
      const handoff = ease(smoothstep(PRELUDE_ARRIVAL - 0.08, 1, intro))
      camera.position.lerpVectors(scratch.introPos, scratch.rigPos, handoff)
      scratch.look.set(0, 0, 0)
      scratch.introLook.lerp(scratch.look, handoff)
      camera.lookAt(scratch.introLook)
      if (group) group.visible = true
    } else {
      camera.position.copy(scratch.rigPos)
      camera.lookAt(0, 0, 0)
      if (group) group.visible = false
    }
    camera.updateMatrixWorld()

    // --- The mounted work ----------------------------------------------------
    // Parallel to the image plane: projected as a pure similarity (uniform
    // scale, no keystone, no rotation), so the artwork is never resampled
    // anisotropically. Depth comes from the room around it.
    const m = mount.current
    if (m) {
      m.position.set(x, y, 0)
      m.quaternion.copy(camera.quaternion)
    }
    surface.current?.scale.set(w, h, 1)
    const em = edgeMesh.current
    if (em) {
      em.scale.set(w, h, PANEL_DEPTH)
      em.position.set(0, 0, -PANEL_DEPTH / 2 - 0.002)
      const edgeOpacity = presence >= 0.999 ? (1 - tw) * arrive : 0
      edge.uOpacity.value = edgeOpacity
      em.visible = edgeOpacity > 0.01
    }

    // Publish the artwork's on-screen rectangle (CSS px) so the DOM can hang
    // its wall label exactly beneath it. Corners are also kept for QA.
    if (surface.current) {
      surface.current.updateMatrixWorld()
      let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity
      const corners = CORNERS.map(([cx0, cy0]) => {
        const v = scratch.corner.set(cx0, cy0, 0).applyMatrix4(surface.current!.matrixWorld).project(camera)
        const px = ((v.x + 1) / 2) * size.width
        const py = ((1 - v.y) / 2) * size.height
        l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); b = Math.max(b, py)
        return [px, py]
      })
      const rect = s.rect
      if (Math.abs(rect[0] - l) + Math.abs(rect[1] - t) + Math.abs(rect[2] - r) + Math.abs(rect[3] - b) > 0.5) {
        s.rect = [l, t, r, b]
        const st = document.documentElement.style
        st.setProperty('--art-left', `${l.toFixed(1)}px`)
        st.setProperty('--art-top', `${t.toFixed(1)}px`)
        st.setProperty('--art-right', `${r.toFixed(1)}px`)
        st.setProperty('--art-bottom', `${b.toFixed(1)}px`)
      }
      if (import.meta.env.DEV) {
        const pxH = Math.hypot(corners[3][0] - corners[0][0], corners[3][1] - corners[0][1]) * state.viewport.dpr
        const shown = e < 0.5 ? A.art : B.art
        ;(stage as unknown as { debug: unknown }).debug = {
          world: s.world,
          mix: e,
          intro,
          arrive,
          art: shown,
          corners,
          dpr: state.viewport.dpr,
          magnification: pxH / nativeHeight(shown),
        }
      }
    }
    if (!s.ready) {
      s.ready = true
      onReady()
    }
  })

  return (
    <>
      <mesh position={[0, 0, WALL_Z]} renderOrder={-10}>
        <planeGeometry args={[90, 56]} />
        <primitive object={gpu.materials.wall} attach="material" />
      </mesh>

      <points geometry={dustGeometry} frustumCulled={false} renderOrder={-5}>
        <primitive object={gpu.materials.dust} attach="material" />
      </points>

      <group ref={mount}>
        <mesh ref={edgeMesh}>
          <boxGeometry args={[1, 1, 1]} />
          <primitive object={gpu.materials.edge} attach="material" />
        </mesh>
        <mesh ref={surface} renderOrder={2}>
          <planeGeometry key={q.segments} args={[1, 1, q.segments, q.segments]} />
          <primitive object={gpu.materials.pigment} attach="material" />
        </mesh>
      </group>

      <group ref={prelude}>
        {gpu.panels.map((p, k) => (
          <mesh
            key={p.def.art}
            ref={(mesh) => {
              panelMeshes.current[k] = mesh
            }}
            visible={false}
          >
            <planeGeometry args={[1, 1, 48, 48]} />
            <primitive object={p.material} attach="material" />
          </mesh>
        ))}
      </group>
    </>
  )
}

useTexture.preload(ART_URLS)
