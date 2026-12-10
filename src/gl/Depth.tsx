/**
 * Depth for the gallery chapters: a foreground of large, out-of-focus motes
 * drifting near the lens, a middle ground of fine dust in the room's light,
 * the lit wall and the work behind. The layers live in the world around the
 * camera, so they move with parallax as the camera and the visitor's gaze
 * move. They never pass in front of a work: every hung work's rectangle on
 * screen is cut out of them (the artwork stays one untouched sample).
 */
import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../content/story'
import { phaseOf } from '../director/director'
import type { Mount } from './kit'
import { rng } from './sets/kit'

const MAX_KEEP = 12

const vert = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCenter;
  uniform vec3 uBox;
  uniform float uSize;
  uniform float uDrift;
  attribute float aSeed;
  varying float vSeed;
  varying vec2 vNdc;
  varying float vNear;
  void main() {
    float s = aSeed * 6.2831;
    vec3 p = position + vec3(sin(uTime * 0.07 + s) * 0.4, uTime * uDrift * (0.4 + aSeed), cos(uTime * 0.05 + s * 1.3) * 0.3);
    p = mod(p - uCenter + uBox * 0.5, uBox) + uCenter - uBox * 0.5;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vNdc = gl_Position.xy / gl_Position.w;
    vSeed = aSeed;
    vNear = smoothstep(0.25, 0.9, -mv.z);
    gl_PointSize = uSize * (0.55 + aSeed * 0.9) / -mv.z;
  }
`
const frag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uRim;
  uniform float uTime;
  uniform vec4 uKeep[${MAX_KEEP}];
  uniform int uKeepN;
  varying float vSeed;
  varying vec2 vNdc;
  varying float vNear;
  void main() {
    for (int i = 0; i < ${MAX_KEEP}; i++) {
      if (i >= uKeepN) break;
      vec4 r = uKeep[i];
      if (vNdc.x > r.x && vNdc.x < r.z && vNdc.y > r.y && vNdc.y < r.w) discard;
    }
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    // A lens disc: soft body, a faint brighter rim.
    float body = smoothstep(1.0, 0.75, d);
    float rim = smoothstep(0.7, 0.92, d) * smoothstep(1.0, 0.92, d) * uRim;
    float tw = 0.75 + 0.25 * sin(uTime * (0.4 + vSeed) + vSeed * 40.0);
    float a = (body * 0.55 + rim) * tw * uOpacity * vNear;
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`

function layer(count: number, box: THREE.Vector3, size: number, opacity: number, rim: number, drift: number, seed: number) {
  const r = rng(seed)
  const pos = new Float32Array(count * 3)
  const sd = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    pos.set([(r() - 0.5) * box.x, (r() - 0.5) * box.y, (r() - 0.5) * box.z], i * 3)
    sd[i] = r()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1))
  const u = {
    uTime: { value: 0 },
    uCenter: { value: new THREE.Vector3() },
    uBox: { value: box },
    uSize: { value: size },
    uDrift: { value: drift },
    uColor: { value: new THREE.Color() },
    uOpacity: { value: opacity },
    uRim: { value: rim },
    uKeep: { value: Array.from({ length: MAX_KEEP }, () => new THREE.Vector4()) },
    uKeepN: { value: 0 },
  }
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }))
  points.frustumCulled = false
  points.renderOrder = 40
  return { points, u, opacity }
}

const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
const right = new THREE.Vector3()
const up = new THREE.Vector3()
const fwd = new THREE.Vector3()

export function Depth({ index, camera, reduced }: { index: number; camera: THREE.PerspectiveCamera; reduced: boolean }) {
  const scene = useThree((s) => s.scene)
  const P = CHAPTERS[index].palette
  const set = useMemo(() => {
    const near = layer(30, new THREE.Vector3(5, 3.4, 1.6), 520, 0.16, 0.18, 0.006, 11 + index)
    const mid = layer(300, new THREE.Vector3(9, 6, 5), 40, 0.7, 0, 0.012, 31 + index)
    const tint = new THREE.Color(P.wallTop).lerp(new THREE.Color('#fff4e0'), 0.5)
    near.u.uColor.value.copy(tint)
    mid.u.uColor.value.copy(tint).lerp(new THREE.Color(P.accent), 0.15)
    const group = new THREE.Group()
    group.add(near.points, mid.points)
    return { near, mid, group, mounts: [] as Mount[], found: -1 }
  }, [index, P])

  useFrame((state) => {
    const ph = phaseOf(index)
    if (!ph.live) return
    // The works hung in this scene (found once, then every few seconds).
    const t = state.clock.elapsedTime
    if (set.found < 0 || t - set.found > 3) {
      set.mounts = []
      scene.traverse((o) => {
        if (o.userData.mount) set.mounts.push(o.userData.mount as Mount)
      })
      set.found = t
    }
    camera.getWorldDirection(fwd)
    right.setFromMatrixColumn(camera.matrixWorld, 0)
    up.setFromMatrixColumn(camera.matrixWorld, 1)
    let n = 0
    for (const m of set.mounts) {
      if (!m.group.visible || n >= MAX_KEEP) continue
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      corners.forEach((c, i) => {
        c.copy(m.center).addScaledVector(right, (i % 2 ? 0.5 : -0.5) * m.w).addScaledVector(up, (i < 2 ? 0.5 : -0.5) * m.h).project(camera)
        x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y)
      })
      if (x1 < -1.2 || x0 > 1.2 || y1 < -1.2 || y0 > 1.2) continue
      const pad = 0.02
      for (const l of [set.near, set.mid]) l.u.uKeep.value[n].set(x0 - pad, y0 - pad, x1 + pad, y1 + pad)
      n++
    }
    const time = reduced ? 0 : t
    const fade = Math.min(ph.enter, 1 - ph.exit)
    for (const [l, depth] of [[set.near, 1.4], [set.mid, 3.6]] as const) {
      l.u.uKeepN.value = n
      l.u.uTime.value = time
      l.u.uCenter.value.copy(camera.position).addScaledVector(fwd, depth)
      l.u.uOpacity.value = l.opacity * fade
    }
  })

  return <primitive object={set.group} />
}
