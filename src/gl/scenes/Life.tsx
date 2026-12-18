/**
 * Chapter VI — The Life I Am Still Becoming (the artist's story, 2026-12-18; built from his approved
 * mockups: "I reviewed it and it looks good"). His Sedona films (Bell Rock, the red rock cliffs), the
 * golden-hour panorama and the four pictures he sent for his sections (the studio, the white boxer, the
 * woven lamps' film, the open Bible; the mockup approved: "Yes I approve") fill the frame behind his words,
 * never boxed: each section stands on its own frame of them (content/chapter-06.ts FRAMES: which picture,
 * where it is held, as CSS object-position reads it, on wide and tall screens, and the dusk on its card),
 * under the told chapters' shade on the words' side (scenes/told.tsx: the left on wide screens, the foot on
 * tall ones), and goes to the next through the same ink veil. On a wide screen the boxer and the Bible stand
 * at the right, as tall as the frame, their left edges dissolving into the dark under the words; the new
 * pictures also shade the frame's top and foot, where the top bar, the credit and the progress line are.
 * The films are silent loops that play only while the chapter is on screen; with reduced motion their first
 * frames stand still. Stock footage, with its licence record and an on-screen credit, never presented as
 * his own place; the photographs are his to use.
 */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../../content/story'
import { LIFE_DIR, LIFE_STEPS, MEDIA, frameOfStep, lifeFrame, type LifeFrameKey, type LifeMedia } from '../../content/chapter-06'
import { director, on, phaseOf } from '../../director/director'
import { damp, look, visibleHeight } from '../kit'
import type { SceneProps } from '../Stage'
import { frameOf } from './common'
import { stage } from '../store'
import { workVeil } from '../sets/Breaking'

const D = 6
const BASE = import.meta.env.BASE_URL
/** The shade under the words, as deep as on The Breaking's brightest works (told.tsx FOCUS shade). */
const SHADE = 1.6
/** Seconds for the panorama's slow pass (then back); the films carry their own motion. */
const DRIFT = 48
/** Seconds the veil waits for a film to reach its section's moment before it opens on what it has. */
const CUE_WAIT = 1.6
/** The dark a picture at the side dissolves into beside the words (the mockups' ground). */
const GROUND = new THREE.Color('#050506')

/**
 * The picture: covering the frame at its focus (uRepeat, uOffset: CSS object-fit cover and object-position), or,
 * side by side (uSide), standing in uRect (its place in the frame: left, bottom, width, height), its left edge
 * dissolving into the ground over uFade of its width, mixed as a browser mixes (in sRGB), as in the mockups.
 * A film's frames reach the shader still in sRGB (three uploads video without the GPU's decode), so uVideo
 * decodes them here, as MeshBasicMaterial does for a video map; a still is decoded by the GPU.
 */
const PICTURE_FRAG = `uniform sampler2D uMap; uniform float uSide, uFade, uVideo; uniform vec2 uRepeat, uOffset; uniform vec4 uRect; uniform vec3 uGround;
varying vec2 vUv;
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
vec3 dec(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
void main(){
  vec2 p = (vUv - uRect.xy) / uRect.zw;
  vec3 c = texture2D(uMap, uSide < 0.5 ? uOffset + vUv * uRepeat : clamp(p, 0.0, 1.0)).rgb;
  if (uVideo > 0.5) c = dec(c);
  if (uSide > 0.5) {
    float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
    c = dec(mix(enc(uGround), enc(c), inside * clamp(p.x / uFade, 0.0, 1.0)));
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`
const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

type Net = { saveData?: boolean }

interface Source {
  media: LifeMedia
  poster: THREE.Texture
  ready: boolean
  aspect: number
  video: HTMLVideoElement | null
  tex: THREE.VideoTexture | null
  playing: boolean
  /** A moment of the film to go to (seconds of the loop), until it is asked of the video. */
  cue: number | null
  /** The film is at its section's moment. */
  cued: boolean
}

export function Life({ index, camera, reduced }: SceneProps) {
  const set = useMemo(() => {
    const group = new THREE.Group()
    const pic = {
      uMap: { value: null as THREE.Texture | null },
      uSide: { value: 0 },
      uFade: { value: 0.34 },
      uVideo: { value: 0 },
      uRepeat: { value: new THREE.Vector2(1, 1) },
      uOffset: { value: new THREE.Vector2(0, 0) },
      uRect: { value: new THREE.Vector4(0, 0, 1, 1) },
      uGround: { value: GROUND.clone() },
    }
    const mat = new THREE.ShaderMaterial({ uniforms: pic, vertexShader: VERT, fragmentShader: PICTURE_FRAG, depthTest: false, depthWrite: false })
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat)
    plane.renderOrder = 20
    plane.frustumCulled = false
    plane.visible = false
    const veil = workVeil()
    veil.u.uColor.value.set(CHAPTERS[index].palette.bg)
    const shadeU = { uPortrait: { value: 0 }, uAmount: { value: 0 }, uReach: { value: 0.82 }, uDusk: { value: 0 }, uEdge: { value: 0 }, uPx: { value: 900 }, uPad: { value: 0 } }
    const shade = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: shadeU,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader: VERT,
        // The told chapters' shade (scenes/told.tsx), unchanged; over the new pictures (uEdge), as in their mockup, a
        // card's dusk lies over the shade (each darkening what the other leaves, where told.tsx takes the deeper of
        // the two), and the frame's top and foot are shaded too (in CSS pixels from the frame's edge, uPx the plane's
        // height, uPad its overhang), so the top bar, the credit and the progress line read over a bright photograph.
        fragmentShader: `uniform float uPortrait, uAmount, uReach, uDusk, uEdge, uPx, uPad; varying vec2 vUv;
float topShade(float d){ return d < 64.0 ? mix(0.62, 0.36, d / 64.0) : d < 120.0 ? mix(0.36, 0.12, (d - 64.0) / 56.0) : mix(0.12, 0.0, clamp((d - 120.0) / 50.0, 0.0, 1.0)); }
float footShade(float d){ return d < 100.0 ? mix(0.8, 0.62, d / 100.0) : d < 175.0 ? mix(0.62, 0.3, (d - 100.0) / 75.0) : mix(0.3, 0.0, clamp((d - 175.0) / 75.0, 0.0, 1.0)); }
void main(){
  float side = mix(1.0 - smoothstep(0.0, uReach, vUv.x), 1.0 - smoothstep(0.0, uReach, vUv.y), uPortrait);
  float a = min(0.94, (0.8 * side * side * (3.0 - 2.0 * side) + 0.12) * uAmount);
  float vig = smoothstep(0.25, 0.85, length(vUv - 0.5) * 1.4);
  float d = min(0.9, uDusk * (0.62 + 0.35 * vig));
  a = mix(max(a, d), 1.0 - (1.0 - a) * (1.0 - d), uEdge);
  float e = 1.0 - (1.0 - topShade(max(0.0, (1.0 - vUv.y) * uPx - uPad))) * (1.0 - footShade(max(0.0, vUv.y * uPx - uPad)));
  a = 1.0 - (1.0 - a) * (1.0 - e * uEdge);
  gl_FragColor = vec4(0.02, 0.02, 0.024, a);
}`,
      }),
    )
    shade.renderOrder = 30
    shade.frustumCulled = false
    group.add(plane, shade, veil.mesh)
    const sources: Partial<Record<LifeMedia, Source>> = {}
    return { group, plane, mat, pic, veil, shade, shadeU, sources }
  }, [index])

  // woke: when reduced motion last woke the stage for this chapter (mount, or a new passage).
  const st = useMemo(() => ({ shown: null as LifeFrameKey | null, open: 0, since: 0, at: 0, woke: performance.now() }), [])
  const fwd = useMemo(() => new THREE.Vector3(), [])
  const c = useMemo(() => new THREE.Vector3(), [])

  // With reduced motion the stage draws only when woken (Stage.tsx): this wakes it for this chapter, and useFrame then
  // draws on until the section's picture stands (for 12 s from here at most).
  const wake = () => {
    if (director.to !== index) return
    st.woke = performance.now()
    stage.awakeUntil = Math.max(stage.awakeUntil, st.woke + 400)
  }

  // A picture of each film or still, loaded once it is first wanted.
  const source = (media: LifeMedia): Source => {
    const had = set.sources[media]
    if (had) return had
    const m = MEDIA[media]
    // A film's poster (its loop's first frame); a still at its full width (the largest made).
    const url = BASE + LIFE_DIR + (m.kind === 'film' ? `${m.stem}-poster-1920.webp` : `${m.stem}-${m.w}.webp`)
    const s: Source = { media, poster: new THREE.Texture(), ready: false, aspect: 16 / 9, video: null, tex: null, playing: false, cue: null, cued: true }
    s.poster = new THREE.TextureLoader().load(url, (t) => {
      const img = t.image as { width: number; height: number }
      s.aspect = img.width / img.height
      s.ready = true
      // Drawn as soon as it is here, however long it took (reduced motion draws only when woken).
      if (reduced) wake()
    })
    s.poster.colorSpace = THREE.SRGBColorSpace
    s.poster.anisotropy = 4
    set.sources[media] = s
    return s
  }
  // The film itself, the file to suit the frame: 1080p where the frame needs it, 720p on small
  // screens or when the visitor saves data (as on the story's own page).
  const film = (s: Source, f: { width: number; height: number; dpr: number }) => {
    if (s.video || MEDIA[s.media].kind !== 'film' || typeof document === 'undefined') return
    const need = Math.max(f.width * 0.5625, f.height) * Math.min(f.dpr || 1, 2)
    const save = (navigator as Navigator & { connection?: Net }).connection?.saveData
    const v = document.createElement('video')
    v.muted = true
    v.defaultMuted = true
    v.loop = true
    v.playsInline = true
    v.setAttribute('playsinline', '')
    v.setAttribute('muted', '')
    v.disablePictureInPicture = true
    v.preload = 'auto'
    v.crossOrigin = 'anonymous'
    v.src = BASE + LIFE_DIR + MEDIA[s.media].stem + (!save && need > 900 ? '-1080.mp4' : '-720.mp4')
    const tex = new THREE.VideoTexture(v)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = false
    v.addEventListener('playing', () => (s.playing = true))
    v.addEventListener('seeked', () => (s.cued = true))
    s.video = v
    s.tex = tex
  }
  // Sends the film to its section's moment once it knows its length.
  const cue = (s: Source) => {
    const v = s.video
    if (!v || s.cue === null || v.readyState < 1) return
    const t = Math.min(s.cue, Math.max(0, (v.duration || 0) - 1.3))
    s.cue = null
    if (Math.abs(v.currentTime - t) < 0.04) s.cued = true
    else {
      s.cued = false
      v.currentTime = t
    }
  }
  const pauseAll = () => {
    for (const s of Object.values(set.sources)) if (s?.video && !s.video.paused) s.video.pause()
  }
  // A picture let go: its film unloaded, its textures freed (made again if it is wanted once more).
  const drop = (k: LifeMedia) => {
    const s = set.sources[k]
    if (!s) return
    if (s.video) {
      s.video.pause()
      s.video.removeAttribute('src')
      s.video.load()
    }
    s.tex?.dispose()
    s.poster.dispose()
    delete set.sources[k]
  }

  // A hidden tab rests the films; they go on when the chapter is drawn again. Leaving, the films are let
  // go and forgotten, so the scene makes them again if it is drawn once more (in development React runs
  // this cleanup once while the scene stays, which had left Bell Rock without its file).
  useEffect(() => {
    const hide = () => document.hidden && pauseAll()
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      for (const k of Object.keys(set.sources) as LifeMedia[]) drop(k)
      set.pic.uMap.value = null
      st.shown = null
      st.open = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // With reduced motion a new passage wakes the stage, so its section's picture, which the credit names, is drawn at
  // once; so does the chapter's mount, should the visitor already be here (a link into it: the arrival can come before
  // this listens, and then nothing drew it).
  useEffect(() => {
    if (!reduced) return
    const offs = [on('beat', wake), on('arrive', wake)]
    wake()
    return () => offs.forEach((off) => off())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, index, st])

  useFrame((state, dt) => {
    const ph = phaseOf(index)
    if (!ph.live) {
      pauseAll()
      return
    }
    const f = frameOf(state)
    const time = state.clock.elapsedTime
    const step = LIFE_STEPS[ph.beat] ?? LIFE_STEPS[0]
    const key = frameOfStep(step)
    const want = source(lifeFrame(key).media)
    // The next step's picture (and film) is made ready while this one is read.
    const next = LIFE_STEPS[ph.beat + 1]
    const nextMedia = next ? lifeFrame(frameOfStep(next)).media : null
    if (nextMedia) {
      const s = source(nextMedia)
      if (!reduced) film(s, f)
    }

    // A new section: the ink veil closes over the frame, then opens on its own frame. Under the veil
    // the film goes to the section's moment (the approved mockups' frames), and the veil waits for it
    // (at most CUE_WAIT), so nothing is seen to jump.
    const speed = reduced ? 30 : 1 / 1.1
    const isFilm = MEDIA[want.media].kind === 'film'
    if (st.shown !== key) {
      st.open = Math.max(0, st.open - dt * speed * 1.4)
      if (st.open <= 0 && want.ready) {
        st.shown = key
        st.since = 0
        st.at = lifeFrame(key).at ?? 0
        if (!reduced && isFilm && (st.at > 0 || want.video)) {
          want.cue = st.at
          want.cued = false
        }
      }
    } else if (want.ready) {
      // The poster is the loop's first frame, so a film to be seen from its start may open on it.
      const atMoment = reduced || !isFilm || (want.video ? want.cue === null && want.cued && (st.at === 0 || want.playing) : st.at === 0)
      if (atMoment || st.since > CUE_WAIT) st.open = Math.min(1, st.open + dt * speed)
    }
    st.since += dt
    // Reduced motion draws on demand: ask for the next frame until the section's own picture stands
    // (for 12 s at most, should a picture never load).
    if (reduced && (st.shown !== key || st.open < 1 || !want.ready) && performance.now() - st.woke < 12000) state.invalidate()

    camera.position.set(0, 0, D)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    camera.getWorldDirection(fwd)
    const vh = visibleHeight(D)
    const vw = vh * f.aspect

    // Only the film in view plays.
    const shown = st.shown ? lifeFrame(st.shown) : null
    const s = shown ? set.sources[shown.media] : undefined
    // The device holds only the pictures it needs: the one shown, the one wanted, the next step's. Seven
    // pictures and three films held at once were too much for a phone.
    for (const k of Object.keys(set.sources) as LifeMedia[]) if (k !== want.media && k !== shown?.media && k !== nextMedia) drop(k)
    for (const o of Object.values(set.sources)) {
      if (!o?.video) continue
      if (o === s && !reduced) {
        if (o.video.paused) void o.video.play().catch(() => undefined)
      } else if (!o.video.paused) o.video.pause()
    }
    if (shown && s && !reduced) {
      film(s, f)
      cue(s)
    }

    set.plane.visible = false
    if (shown && s?.ready) {
      const u = set.pic
      const playing = !reduced && s.playing && s.tex ? s.tex : null
      u.uMap.value = playing ?? s.poster
      u.uVideo.value = playing ? 1 : 0
      // Breathing slowly; arriving, it settles from a little closer.
      const breathe = reduced ? 1 : 1.03 + 0.03 * (0.5 - 0.5 * Math.cos((time / 23) * Math.PI))
      const zoom = breathe * (1 + (reduced ? 0 : (1 - st.open) * 0.05))
      const side = f.portrait ? undefined : shown.side
      if (side) {
        // A picture at the side of a wide screen: as tall as the frame (and its breath), at the right, moved out past
        // the edge by `right` of its width, its left edge dissolving into the dark under the words.
        const w = (zoom * s.aspect) / f.aspect
        const x1 = 1 - (side.right ?? 0) * w + (reduced ? 0 : look.x * 0.006)
        u.uRect.value.set(x1 - w, 0.5 - zoom / 2 - (reduced ? 0 : look.y * 0.006), w, zoom)
        u.uFade.value = side.fade
        u.uSide.value = 1
      } else {
        // Cover the frame, held where its frame says (CSS object-position: the free part of the width or
        // height divided as x : 1 − x; a tall screen has its own point where the mockups gave one). The
        // panorama also passes slowly across its frame.
        const at = f.portrait && shown.tall ? shown.tall : shown
        let su = 1
        let sv = 1
        if (s.aspect > f.aspect) su = f.aspect / s.aspect
        else sv = s.aspect / f.aspect
        su /= zoom
        sv /= zoom
        const pass = reduced || !MEDIA[shown.media].drift ? 0 : (0.5 - 0.5 * Math.cos((time / DRIFT) * Math.PI) - 0.5) * 0.1
        const x = THREE.MathUtils.clamp(at.x + pass + (reduced ? 0 : look.x * 0.006), 0, 1)
        const y = THREE.MathUtils.clamp(at.y - (reduced ? 0 : look.y * 0.006), 0, 1)
        const u0 = x * (1 - su)
        const v0 = y * (1 - sv)
        u.uRepeat.value.set(su, sv)
        u.uOffset.value.set(u0, 1 - v0 - sv)
        u.uSide.value = 0
      }
      c.copy(camera.position).addScaledVector(fwd, D)
      set.plane.position.copy(c)
      set.plane.quaternion.copy(camera.quaternion)
      set.plane.scale.set(vw * 1.002, vh * 1.002, 1)
      set.plane.visible = true
    }

    // The veil covers the whole frame while it is not open.
    c.copy(camera.position).addScaledVector(fwd, D - 0.02)
    set.veil.mesh.position.copy(c)
    set.veil.mesh.quaternion.copy(camera.quaternion)
    set.veil.mesh.scale.set(vw * 1.01, vh * 1.01, 1)
    set.veil.mesh.visible = st.open < 0.999
    set.veil.u.uOpen.value = st.open
    set.veil.u.uShards.value = 0
    // The shade under the words, over the picture; on a section's card the whole frame stands in a dusk.
    c.copy(camera.position).addScaledVector(fwd, D - 0.01)
    set.shade.position.copy(c)
    set.shade.quaternion.copy(camera.quaternion)
    set.shade.scale.set(vw * 1.01, vh * 1.01, 1)
    set.shadeU.uPortrait.value = f.portrait ? 1 : 0
    set.shadeU.uReach.value = f.portrait ? 0.98 : 0.82
    set.shadeU.uPx.value = f.height * 1.01
    set.shadeU.uPad.value = f.height * 0.005
    const amount = shown ? SHADE : 0
    const dusk = shown && step.kind === 'card' && st.shown === key ? shown.dusk : 0
    const edge = shown?.edges ? 1 : 0
    set.shadeU.uAmount.value = reduced ? amount : damp(set.shadeU.uAmount.value, amount, 1.2, dt)
    set.shadeU.uDusk.value = reduced ? dusk : damp(set.shadeU.uDusk.value, dusk, 1.2, dt)
    set.shadeU.uEdge.value = reduced ? edge : damp(set.shadeU.uEdge.value, edge, 1.2, dt)
    set.shade.visible = set.shadeU.uAmount.value > 0.002 || set.shadeU.uDusk.value > 0.002 || set.shadeU.uEdge.value > 0.002
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__life = { set, st }
  })

  return <primitive object={set.group} />
}
