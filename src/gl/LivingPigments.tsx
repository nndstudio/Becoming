import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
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
const BASE_DISTANCE = 6
const PROLOGUE = ENVIRONMENTS[ENV_INDEX.prologue]
const OPENING = ENVIRONMENTS[ENV_INDEX.opening]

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

interface Layout {
  w: number
  h: number
  x: number
  y: number
}

/**
 * Where an environment's artwork sits in world space, for the current viewport.
 * Wide screens: artwork beside the copy (or centred). Portrait: artwork above.
 */
function layoutFor(env: Environment, vw: number, vh: number, out: Layout) {
  const aspect = cropAspect(env.art)
  const wide = vw / vh > 1.05
  let maxW: number, maxH: number, x: number, y: number
  if (wide) {
    if (env.side === 0) {
      maxW = vw * 0.6
      maxH = vh * 0.76
      x = 0
      y = 0
    } else {
      maxW = vw * 0.4
      maxH = vh * 0.74
      x = env.side * vw * 0.2
      y = 0
    }
  } else {
    maxW = vw * 0.9
    maxH = env.side === 0 ? vh * 0.6 : vh * 0.48
    x = 0
    y = env.side === 0 ? vh * 0.06 : vh * 0.18
  }
  const h = Math.min(maxH, maxW / aspect)
  out.w = h * aspect
  out.h = h
  out.x = x
  out.y = y
  return out
}

/** A pigment ShaderMaterial bound to exactly the uniform objects given. */
function pigmentMaterial(uniforms: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    vertexShader: shaders.pigment.vertex,
    fragmentShader: shaders.pigment.fragment,
    uniforms,
    transparent: true,
    side: THREE.DoubleSide,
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

  // Idempotent: useTexture may hand back a fresh array on re-render, but the
  // textures themselves are cached — only configure (and upload) them once.
  const maxAniso = Math.min(8, gl.capabilities.getMaxAnisotropy())
  const textures = {} as Record<ArtworkId, THREE.Texture>
  ART_LIST.forEach((art, i) => {
    const t = loaded[i]
    if (t.colorSpace !== THREE.SRGBColorSpace) {
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = maxAniso
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.generateMipmaps = true
      t.needsUpdate = true
    }
    textures[art.id] = t
  })
  const texRef = useRef(textures)
  texRef.current = textures

  const q = QUALITY[tier]

  // ---------------------------------------------------------------------------
  // Uniforms & materials.
  // Everything here is created ONCE and mutated from useFrame. Materials are
  // constructed by hand (not <shaderMaterial uniforms={…}>) because R3F copies
  // a `uniforms` prop into the material's own objects, which would detach the
  // shared uniforms that make every layer change as one.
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
      uGrain: { value: 1 },
      uAccent: { value: new THREE.Color() },
    }
    const pigment = {
      ...shared,
      uFlow: { value: 1 },
      uRelief: { value: 0.5 },
      uPresence: { value: 1 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uPointerForce: { value: 0 },
    }
    const echo = {
      uTexA: shared.uTexA,
      uTexB: shared.uTexB,
      uCropA: shared.uCropA,
      uCropB: shared.uCropB,
      uAspectA: shared.uAspectA,
      uAspectB: shared.uAspectB,
      uPlaneAspect: shared.uPlaneAspect,
      uMix: shared.uMix,
      uTime: shared.uTime,
      uPresence: pigment.uPresence,
      uStrength: { value: 0 },
    }
    const dust = {
      ...shared,
      uDust: { value: 0.5 },
      uPixelRatio: { value: 1 },
      uPlaneCenter: { value: new THREE.Vector3() },
      uPlaneSize: { value: new THREE.Vector2(1, 1) },
      uVolume: { value: new THREE.Vector2(4, 3) },
      uPointerWorld: { value: new THREE.Vector3(99, 99, 0) },
      uPointerForce: pigment.uPointerForce,
      uTunnel: { value: 1 },
    }
    const atmosphere = {
      uTopA: { value: new THREE.Color() },
      uBottomA: { value: new THREE.Color() },
      uTopB: { value: new THREE.Color() },
      uBottomB: { value: new THREE.Color() },
      uAccent: { value: new THREE.Color() },
      uMix: { value: 0 },
      uTime: shared.uTime,
      uGrain: shared.uGrain,
      uBloom: { value: 1 },
      uResolution: { value: new THREE.Vector2(1, 1) },
    }
    // Prelude panels: one independent living-pigment surface per artwork.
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
        uVelocity: { value: 0 },
        uGrain: shared.uGrain,
        uAccent: { value: new THREE.Color(p.accent) },
        uFlow: { value: 1.25 },
        uRelief: { value: 0.85 },
        uPresence: { value: 0 },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uPointerForce: { value: 0 },
      }
      return { def: p, uniforms: u, material: pigmentMaterial(u) }
    })

    const materials = {
      atmosphere: new THREE.ShaderMaterial({
        vertexShader: shaders.atmosphere.vertex,
        fragmentShader: shaders.atmosphere.fragment,
        uniforms: atmosphere,
        depthTest: false,
        depthWrite: false,
      }),
      echo: new THREE.ShaderMaterial({
        vertexShader: shaders.echo.vertex,
        fragmentShader: shaders.echo.fragment,
        uniforms: echo,
        transparent: true,
        depthWrite: false,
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
    return { shared, pigment, echo, dust, atmosphere, panels, materials }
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

  const surface = useRef<THREE.Mesh>(null)
  const echoMesh = useRef<THREE.Mesh>(null)
  const prelude = useRef<THREE.Group>(null)
  const panelMeshes = useRef<(THREE.Mesh | null)[]>([])
  const pointerTarget = useRef({ uv: new THREE.Vector2(0.5, 0.5), over: false })
  const live = useRef({ world: 0, time: 0, ready: false, velocity: 0, px: 0, py: 0 })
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
    }),
    [],
  )

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const s = live.current
    const { size, camera } = state
    const { shared, pigment, echo, dust, atmosphere, panels } = gpu
    const tex = texRef.current

    // --- Timeline position -------------------------------------------------
    s.world = reduced ? stage.world : damp(s.world, stage.world, 3.4, dt)
    if (!reduced) s.time += dt
    else s.time = 18 // a fixed, composed moment of the flow field

    const intro = reduced ? 1 : stage.intro
    // The story surface only condenses at the end of the prelude flight.
    const arrive = smoothstep(PRELUDE_ARRIVAL - 0.16, 0.985, intro)

    const i = Math.min(LAST, Math.max(0, Math.floor(s.world)))
    const f = i >= LAST ? 0 : clamp01(s.world - i)
    const e = ease(f)
    const A = ENVIRONMENTS[i]
    const B = ENVIRONMENTS[Math.min(LAST, i + 1)]

    // --- Velocity & pointer -------------------------------------------------
    stage.velocity = damp(stage.velocity, 0, 3, dt)
    s.velocity = reduced ? 0 : damp(s.velocity, stage.velocity, 6, dt)
    s.px = reduced ? 0 : damp(s.px, stage.pointer.x, 2.5, dt)
    s.py = reduced ? 0 : damp(s.py, stage.pointer.y, 2.5, dt)

    // --- Shared uniforms -----------------------------------------------------
    const cropA = ARTWORKS[A.art].crop
    const cropB = ARTWORKS[B.art].crop
    shared.uTime.value = s.time
    shared.uMix.value = e
    shared.uIntro.value = arrive
    shared.uVelocity.value = s.velocity
    shared.uGrain.value = QUALITY[tier].grain
    shared.uTexA.value = tex[A.art]
    shared.uTexB.value = tex[B.art]
    shared.uCropA.value.set(cropA[0], cropA[1], cropA[2], cropA[3])
    shared.uCropB.value.set(cropB[0], cropB[1], cropB[2], cropB[3])
    shared.uAspectA.value = cropAspect(A.art)
    shared.uAspectB.value = cropAspect(B.art)
    shared.uAccent.value.copy(scratch.colA.set(A.accent)).lerp(scratch.colB.set(B.accent), e)

    pigment.uFlow.value = reduced ? 0.3 : lerp(A.flow, B.flow, e)
    pigment.uRelief.value = lerp(A.relief, B.relief, e)
    pigment.uPresence.value = lerp(A.presence, B.presence, e)
    dust.uDust.value = reduced ? 0.25 : Math.max(lerp(A.dust, B.dust, e), 1 - arrive)
    dust.uTunnel.value = reduced ? 0 : 1 - smoothstep(PRELUDE_ARRIVAL - 0.1, 1, intro)
    echo.uStrength.value = 0.55 * arrive

    // Atmosphere: during the prelude it is the void, dawning into the opening.
    if (intro < 1 && s.world < 0.5) {
      atmosphere.uTopA.value.set(PROLOGUE.sky[0])
      atmosphere.uBottomA.value.set(PROLOGUE.sky[1])
      atmosphere.uTopB.value.set(OPENING.sky[0])
      atmosphere.uBottomB.value.set(OPENING.sky[1])
      atmosphere.uMix.value = smoothstep(PRELUDE_ARRIVAL - 0.12, 1, intro)
      atmosphere.uAccent.value.set(PROLOGUE.accent)
    } else {
      atmosphere.uTopA.value.set(A.sky[0])
      atmosphere.uBottomA.value.set(A.sky[1])
      atmosphere.uTopB.value.set(B.sky[0])
      atmosphere.uBottomB.value.set(B.sky[1])
      atmosphere.uMix.value = e
      atmosphere.uAccent.value.copy(shared.uAccent.value)
    }
    atmosphere.uResolution.value.set(size.width, size.height)
    atmosphere.uBloom.value = reduced ? 0.4 : 1

    // --- Layout --------------------------------------------------------------
    const aspect = size.width / size.height
    const vh = 2 * BASE_DISTANCE * Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    const vw = vh * aspect
    const la = layoutFor(A, vw, vh, scratch.a)
    const lb = layoutFor(B, vw, vh, scratch.b)
    const w = lerp(la.w, lb.w, e)
    const h = lerp(la.h, lb.h, e)
    const x = lerp(la.x, lb.x, e)
    const y = lerp(la.y, lb.y, e)
    const side = lerp(A.side, B.side, e)
    shared.uPlaneAspect.value = w / h

    const mesh = surface.current
    if (mesh) {
      mesh.scale.set(w, h, 1)
      mesh.position.set(x, y, 0)
      mesh.rotation.set(-s.py * 0.06, -side * 0.17 + s.px * 0.09, 0)
    }
    const echoPlane = echoMesh.current
    if (echoPlane) {
      echoPlane.scale.set(w * 2.3, h * 2.3, 1)
      echoPlane.position.set(x * 1.6, y * 1.4, -3.2)
      echoPlane.rotation.set(0, -side * 0.1, 0)
    }

    // --- Pointer on the surface ---------------------------------------------
    const pt = pointerTarget.current
    const force = reduced || arrive < 1 ? 0 : pt.over ? 1 : 0
    pigment.uPointerForce.value = damp(pigment.uPointerForce.value, force, 3, dt)
    pigment.uPointer.value.x = damp(pigment.uPointer.value.x, pt.uv.x, 6, dt)
    pigment.uPointer.value.y = damp(pigment.uPointer.value.y, pt.uv.y, 6, dt)

    dust.uPixelRatio.value = state.viewport.dpr
    dust.uPlaneCenter.value.set(x, y, 0)
    dust.uPlaneSize.value.set(w, h)
    dust.uVolume.value.set(vw * 0.62, vh * 0.62)
    dust.uPointerWorld.value.set((stage.pointer.x * vw) / 2, (stage.pointer.y * vh) / 2, 0)

    // --- Story camera rig ------------------------------------------------------
    const travel = reduced ? 0 : Math.sin(Math.PI * f)
    const yaw = lerp(A.shot.yaw, B.shot.yaw, e) + s.px * 0.05 + Math.sin(s.time * 0.13) * 0.012
    const pitch = lerp(A.shot.pitch, B.shot.pitch, e) + s.py * 0.035 + Math.cos(s.time * 0.11) * 0.008
    const dolly = lerp(A.shot.dolly, B.shot.dolly, e) * (1 - 0.11 * travel)
    const dist = BASE_DISTANCE * (reduced ? 1 : dolly)
    const camYaw = reduced ? 0 : yaw
    const camPitch = reduced ? 0 : pitch
    scratch.rigPos.set(
      Math.sin(camYaw) * Math.cos(camPitch) * dist,
      Math.sin(camPitch) * dist,
      Math.cos(camYaw) * Math.cos(camPitch) * dist,
    )

    // --- Prelude flight ------------------------------------------------------
    const group = prelude.current
    if (intro < 0.999 && !reduced) {
      // The camera flies down a corridor of works, leaning towards each one.
      const camZ = preludeCameraZ(intro)
      const spread = Math.min(1, aspect / 1.4)
      let cx = 0
      let cy = 0
      let roll = 0
      scratch.introLook.set(0, 0, camZ - 9)
      panels.forEach((p, k) => {
        const d = p.def
        const pz = preludePanelZ(d.at)
        const px = d.x * (0.55 + 0.45 * spread)
        const focus = Math.exp(-(((intro - d.at) / 0.085) ** 2))
        cx += -px * 0.28 * focus
        cy += d.y * 0.4 * focus
        roll += Math.sign(d.x) * 0.035 * focus
        scratch.look.set(px, d.y, pz)
        scratch.introLook.lerp(scratch.look, focus * 0.55)

        const dz = camZ - pz
        const presence = smoothstep(17, 8, dz) * smoothstep(0.2, 2.6, dz)
        p.uniforms.uPresence.value = presence
        const pm = panelMeshes.current[k]
        if (pm) {
          const ph = 1.75
          pm.scale.set(ph * cropAspect(d.art), ph, 1)
          pm.position.set(px, d.y, pz)
          pm.rotation.set(0, d.ry, d.roll)
          pm.visible = presence > 0.001
        }
      })
      scratch.introPos.set(cx + Math.sin(intro * 9) * 0.08, cy + Math.cos(intro * 7) * 0.05, camZ)

      // Hand over from the flight to the story rig without a cut.
      const handoff = ease(smoothstep(PRELUDE_ARRIVAL - 0.08, 1, intro))
      camera.position.lerpVectors(scratch.introPos, scratch.rigPos, handoff)
      scratch.look.set(0, 0, 0)
      scratch.introLook.lerp(scratch.look, handoff)
      camera.lookAt(scratch.introLook)
      camera.rotateZ(roll * (1 - handoff))
      if (group) group.visible = true
    } else {
      camera.position.copy(scratch.rigPos)
      camera.lookAt(0, 0, 0)
      if (!reduced) camera.rotateZ(lerp(A.shot.roll, B.shot.roll, e) + travel * 0.015)
      if (group) group.visible = false
    }

    if (import.meta.env.DEV) {
      ;(stage as unknown as { debug: unknown }).debug = { world: s.world, mix: e, intro, arrive, w, h, x, y }
    }
    if (!s.ready) {
      s.ready = true
      onReady()
    }
  })

  const onMove = (ev: ThreeEvent<PointerEvent>) => {
    if (ev.uv) pointerTarget.current.uv.copy(ev.uv)
    pointerTarget.current.over = true
  }
  const onOut = () => {
    pointerTarget.current.over = false
  }

  return (
    <>
      <mesh renderOrder={-10} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
        <primitive object={gpu.materials.atmosphere} attach="material" />
      </mesh>

      <mesh ref={echoMesh} renderOrder={-5}>
        <planeGeometry args={[1, 1]} />
        <primitive object={gpu.materials.echo} attach="material" />
      </mesh>

      <mesh ref={surface} onPointerMove={onMove} onPointerOut={onOut} onPointerLeave={onOut}>
        <planeGeometry key={q.segments} args={[1, 1, q.segments, q.segments]} />
        <primitive object={gpu.materials.pigment} attach="material" />
      </mesh>

      <group ref={prelude}>
        {gpu.panels.map((p, k) => (
          <mesh
            key={p.def.art}
            ref={(m) => {
              panelMeshes.current[k] = m
            }}
            visible={false}
          >
            <planeGeometry args={[1, 1, Math.round(q.segments * 0.6), Math.round(q.segments * 0.6)]} />
            <primitive object={p.material} attach="material" />
          </mesh>
        ))}
      </group>

      <points geometry={dustGeometry} frustumCulled={false} renderOrder={5}>
        <primitive object={gpu.materials.dust} attach="material" />
      </points>
    </>
  )
}

useTexture.preload(ART_URLS)
