/**
 * 00 — The opening. One continuous sequence of five movements (content/
 * manifest.ts OPENING, 44 s), timed by the film clock, pausable:
 *
 *   Silence     darkness; the desert waits before first light
 *   Landscape   the living Arizona desert at dawn: a designed 3D set
 *               (gl/sets/Desert.ts), built in code, never presented as footage
 *   Pigment     the living desert pours as pigment into the artist's three
 *               Arizona paintings, one after another, and the last gives way
 *               to the colour portrait as paint
 *   Emergence   the portrait, settled, alive in a light of its own colours
 *   Title       BECOMING (HTML), then the exhibition opens on the same work,
 *               hung where the Awakening hangs it
 *
 * A settled work is a mount, never beyond native pixels. Pigment motion
 * happens only on the passage plane, between two pictures. With the artist's
 * footage (FILM.sources) the footage plays in place of the designed desert.
 */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS, type ArtworkId } from '../../content/story'
import { PALETTES } from '../../content/palettes'
import { director, phaseOf } from '../../director/director'
import { film } from '../../film/film'
import { createMount, createWall, fitArt, placeCamera, pointInView, smooth, visibleHeight, type Mount } from '../kit'
import { shaders } from '../shaders'
import { stage } from '../store'
import type { SceneProps } from '../Stage'
import { frameOf, makeShot, restDepth, useArtTexture } from './common'
import { desert } from '../sets/Desert'

const shot = makeShot({ pos: [0, 0, 6], arrive: [0, 0, 0.6], depart: [0, 0, -0.9], parallax: 0 })

const PUSH = 0.35 // world units the camera travels in over the landscape
const BG = new THREE.Color('#0a0a09')
const WORKS = ['az01', 'az02', 'az03', 'color'] as const satisfies readonly ArtworkId[]
type Work = (typeof WORKS)[number]

/** The timeline: holds (a settled work) and passages (pigment between two pictures). */
type Source = Work | 'desert'
type Segment = { from: number; to: number } & ({ hold: Work } | { a: Source | null; b: Work; scale: number; drag?: number; sweep?: number })
const PAINTINGS: Segment[] = [
  { from: 14.6, to: 17.2, a: 'desert', b: 'az01', scale: 1.1, drag: 0.18, sweep: 0.5 },
  { from: 17.2, to: 19.0, hold: 'az01' },
  { from: 19.0, to: 20.2, a: 'az01', b: 'az02', scale: 1.8 },
  { from: 20.2, to: 22.0, hold: 'az02' },
  { from: 22.0, to: 23.2, a: 'az02', b: 'az03', scale: 1.8 },
  { from: 23.2, to: 24.4, hold: 'az03' },
  { from: 24.4, to: 30.5, a: 'az03', b: 'color', scale: 0.75, drag: 0.22, sweep: 0.5 },
  { from: 30.5, to: Infinity, hold: 'color' },
]
const FOOTAGE: Segment[] = [{ from: 14.6, to: 17.2, a: null, b: 'az01', scale: 1.4 }, ...PAINTINGS.slice(1)]
/** The living desert: first light, the glide, the pour into paint. */
const DESERT = { in: 2.5, full: 5.5, until: 17.2, travelFrom: 3, travelTo: 16 }

const color = (hex: string) => new THREE.Color(hex)
const hsl = { h: 0, s: 0, l: 0 }
const hsl2 = { h: 0, s: 0, l: 0 }
const LIGHT = Object.fromEntries(WORKS.map((w) => [w, PALETTES[w].colors.map(color)])) as Record<Work, THREE.Color[]>

export function Film({ index, camera, reduced }: SceneProps) {
  const footage = film.hasFootage()
  const timeline = footage ? FOOTAGE : PAINTINGS
  const textures = WORKS.map((id) => useArtTexture(id)) // constant list

  const set = useMemo(() => {
    const wall = createWall(CHAPTERS[index].palette, { span: 4, light: 0 })
    wall.u.uShadow.value = 0.8
    const mounts = Object.fromEntries(WORKS.map((id, i) => [id, createMount(id, textures[i], id === 'color' ? 'film-color' : 'film-az')])) as Record<Work, Mount>
    const pu = {
      uA: { value: textures[0] },
      uB: { value: textures[0] },
      uRectA: { value: new THREE.Vector4() },
      uRectB: { value: new THREE.Vector4() },
      uHasA: { value: 1 },
      uSize: { value: new THREE.Vector2(1, 1) },
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uFlow: { value: 1 },
      uScale: { value: 1 },
      uDrag: { value: 0.06 },
      uSweep: { value: 0 },
    }
    const passage = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({ vertexShader: shaders.pigment.vertex, fragmentShader: shaders.pigment.fragment, uniforms: pu, transparent: true, depthWrite: false }),
    )
    const group = new THREE.Group()
    group.add(wall.mesh, ...Object.values(mounts).map((m) => m.group), passage)
    return { wall, mounts, passage, pu, group, tint: new THREE.Color(), wallTint: new THREE.Color(), glow: new THREE.Color(), top: new THREE.Color(), bottom: new THREE.Color() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, textures)

  const video = useMemo(() => {
    const u = { uMap: { value: null as THREE.Texture | null }, uScale: { value: new THREE.Vector2(1, 1) }, uOpacity: { value: 0 } }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: shaders.video.vertex, fragmentShader: shaders.video.fragment, uniforms: u }))
    mesh.visible = false
    return { u, mesh }
  }, [])

  useEffect(() => {
    const el = film.element()
    if (!el) return
    const tex = new THREE.VideoTexture(el)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = false
    video.u.uMap.value = tex
    video.mesh.visible = true
    return () => tex.dispose()
  }, [video])

  const land = useMemo(() => {
    const d = desert()
    const rt = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: true })
    const u = { uMap: { value: rt.texture }, uOpacity: { value: 0 } }
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform sampler2D uMap; uniform float uOpacity; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(uMap, vUv).rgb * uOpacity, 1.0);\n#include <colorspace_fragment>\n}`,
        uniforms: u,
        depthWrite: false,
      }),
    )
    plane.visible = false
    return { d, rt, u, plane }
  }, [])
  useEffect(() => () => land.rt.dispose(), [land])

  const place = useMemo(() => ({ az: new THREE.Vector3(), color: new THREE.Vector3(), c: new THREE.Vector3(), full: new THREE.Vector3() }), [])

  useFrame((state) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    const f = frameOf(state)
    const s = film.seconds()
    if (reduced && director.to === index && !director.paused) stage.awakeUntil = performance.now() + 250

    // Camera: in towards the paintings, back to rest
    // before the portrait arrives (so it is never seen beyond native pixels).
    const push = reduced ? 0 : PUSH * smooth(THREE.MathUtils.clamp((s - 16.5) / 6.5, 0, 1)) * (1 - smooth(THREE.MathUtils.clamp((s - 23.2) / 1.2, 0, 1)))
    const cam = { ...shot, pos: shot.pos.clone().setZ(shot.pos.z - push) }
    placeCamera(camera, cam, ph.enter, ph.exit, { x: 0, y: 0 }, reduced)

    // Where each work hangs. The portrait takes the Awakening's place, so the
    // exhibition opens on the same work in the same position.
    const D = restDepth(shot)
    const vh = visibleHeight(D)
    const size = {} as Record<Work, { w: number; h: number }>
    for (const w of WORKS) {
      size[w] =
        w === 'color'
          ? f.portrait
            ? fitArt(w, D, vh * f.aspect * 0.84, vh * 0.4, f.pxH)
            : fitArt(w, D, vh * f.aspect * 0.36, vh * 0.66, f.pxH)
          : fitArt(w, D - PUSH, vh * f.aspect * (f.portrait ? 0.86 : 0.5), vh * (f.portrait ? 0.46 : 0.66), f.pxH)
    }
    pointInView(shot, f.aspect, f.portrait ? 0 : 0.17, f.portrait ? 0.1 : 0, D, place.az)
    pointInView(shot, f.aspect, f.portrait ? 0 : 0.205, f.portrait ? 0.2 : 0.01, D, place.color)
    const at = (w: Work) => (w === 'color' ? place.color : place.az)
    pointInView(shot, f.aspect, 0, 0, D, place.full)

    // The living desert: rendered to a texture, shown full-frame, then poured.
    const desertOn = !footage && s < DESERT.until
    if (desertOn) {
      const gl = state.gl
      const w = Math.max(16, Math.round(f.width * Math.min(f.dpr, 1.5)))
      const h = Math.max(16, Math.round(f.height * Math.min(f.dpr, 1.5)))
      if (land.rt.width !== w || land.rt.height !== h) land.rt.setSize(w, h)
      const dawn = smooth(THREE.MathUtils.clamp((s - 1.5) / 12, 0, 1))
      const travel = THREE.MathUtils.clamp((s - DESERT.travelFrom) / (DESERT.travelTo - DESERT.travelFrom), 0, 1)
      land.d.update(state.clock.elapsedTime, dawn, travel, f.aspect, reduced)
      const prev = gl.getRenderTarget()
      gl.setRenderTarget(land.rt)
      gl.render(land.d.scene, land.d.camera)
      gl.setRenderTarget(prev)
    }
    land.u.uOpacity.value = smooth(THREE.MathUtils.clamp((s - DESERT.in) / (DESERT.full - DESERT.in), 0, 1))
    land.plane.visible = desertOn && s < PAINTINGS[0].from
    const fvh = visibleHeight(D + 0.05) * 1.02
    land.plane.position.set(0, 0, -0.05)
    land.plane.quaternion.copy(camera.quaternion)
    land.plane.scale.set(fvh * f.aspect, fvh, 1)

    const seg = timeline.find((g) => s < g.to) ?? timeline[timeline.length - 1]
    const live = s >= timeline[0].from ? seg : null
    let shown: Work | null = null
    for (const w of WORKS) set.mounts[w].group.visible = false
    set.passage.visible = false
    if (live && 'hold' in live) {
      shown = live.hold
      const m = set.mounts[shown]
      m.group.visible = true
      m.update(camera, at(shown), size[shown].w, size[shown].h)
      m.publish(camera, f.width, f.height, f.dpr)
      set.wall.setArts([m])
    } else if (live && 'b' in live) {
      // The passage plane spans both works; each is sampled in its own rectangle.
      const local = THREE.MathUtils.clamp((s - live.from) / (live.to - live.from), 0, 1)
      const fromLand = live.a === 'desert'
      const fullSize = { w: visibleHeight(D) * f.aspect, h: visibleHeight(D) }
      const pa = fromLand ? place.full : live.a ? at(live.a as Work) : at(live.b)
      const pb = at(live.b)
      const sa = fromLand ? fullSize : live.a ? size[live.a as Work] : size[live.b]
      const sb = size[live.b]
      const minX = Math.min(pa.x - sa.w / 2, pb.x - sb.w / 2) - 0.2
      const maxX = Math.max(pa.x + sa.w / 2, pb.x + sb.w / 2) + 0.2
      const minY = Math.min(pa.y - sa.h / 2, pb.y - sb.h / 2) - 0.2
      const maxY = Math.max(pa.y + sa.h / 2, pb.y + sb.h / 2) + 0.2
      place.c.set((minX + maxX) / 2, (minY + maxY) / 2, pb.z)
      const pu = set.pu
      pu.uA.value = fromLand ? land.rt.texture : textures[WORKS.indexOf((live.a as Work | null) ?? live.b)]
      pu.uB.value = textures[WORKS.indexOf(live.b)]
      pu.uHasA.value = live.a ? 1 : 0
      pu.uRectA.value.set(pa.x - place.c.x, pa.y - place.c.y, sa.w / 2, sa.h / 2)
      pu.uRectB.value.set(pb.x - place.c.x, pb.y - place.c.y, sb.w / 2, sb.h / 2)
      pu.uSize.value.set(maxX - minX, maxY - minY)
      pu.uTime.value = state.clock.elapsedTime
      pu.uFlow.value = reduced ? 0 : 1
      pu.uScale.value = live.scale
      pu.uDrag.value = live.drag ?? 0.06
      pu.uSweep.value = live.sweep ?? 0
      pu.uProgress.value = live.sweep ? local : smooth(local)
      set.passage.position.copy(place.c)
      set.passage.quaternion.copy(camera.quaternion)
      set.passage.scale.set(maxX - minX, maxY - minY, 1)
      set.passage.visible = true
      shown = local < 0.5 && live.a && !fromLand ? (live.a as Work) : live.b
      set.wall.setArts([])
    } else set.wall.setArts([])

    // The room: dark, then a dawn light read from the work on the wall. The
    // portrait's light turns slowly between its own two colours.
    const dawn = smooth(THREE.MathUtils.clamp((s - 2.5) / 4, 0, 1))
    if (shown) {
      // The wall takes the deeper of the work's two colours (a pale colour
      // dimmed reads as mud); the pool of light turns between both.
      const [c0, c1] = LIGHT[shown]
      set.wallTint.copy(c0.getHSL(hsl).l < c1.getHSL(hsl2).l ? c0 : c1)
      const turn = shown === 'color' && !reduced ? 0.5 + 0.5 * Math.sin((s - 30.5) * ((2 * Math.PI) / 9)) : 0.25
      set.tint.copy(c0).lerp(c1, turn)
    }
    set.top.copy(BG).lerp(set.wallTint, 0.1 * dawn)
    set.bottom.copy(BG).lerp(set.wallTint, 0.03 * dawn)
    // The title: the room steps back so the word stands in it.
    const title = smooth(THREE.MathUtils.clamp((s - 38) / 2, 0, 1))
    set.top.lerp(BG, title * 0.4)
    const u = set.wall.u
    u.uTop.value.copy(set.top)
    u.uBottom.value.copy(set.bottom)
    u.uTime.value = state.clock.elapsedTime
    const p = shown ? at(shown) : place.az
    const r = shown ? Math.max(size[shown].w, size[shown].h) : 1
    set.glow.copy(set.tint).multiplyScalar(1 / Math.max(0.05, set.tint.r, set.tint.g, set.tint.b))
    u.uPoolColor.value.copy(set.glow)
    u.uPool.value.set(p.x, p.y + r * 0.1, r * 1.25, 2.2 * dawn)

    // The artist's footage, when supplied: through the first two movements.
    const el = film.element()
    if (!el || !video.u.uMap.value) return
    const depth = 6.05
    const vvh = visibleHeight(depth) * 1.02
    video.mesh.position.set(0, 0, -0.05)
    video.mesh.scale.set(vvh * f.aspect, vvh, 1)
    const va = (el.videoWidth || 16) / (el.videoHeight || 9)
    if (va > f.aspect) video.u.uScale.value.set(f.aspect / va, 1)
    else video.u.uScale.value.set(1, va / f.aspect)
    video.u.uOpacity.value = Math.min(1, ph.enter * 1.4) * (1 - smooth(THREE.MathUtils.clamp((s - 14.2) / 1.6, 0, 1)))
    video.mesh.visible = video.u.uOpacity.value > 0.001
  })

  return (
    <>
      <primitive object={land.plane} />
      <primitive object={video.mesh} />
      <primitive object={set.group} />
    </>
  )
}
