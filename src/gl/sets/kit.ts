/**
 * Building blocks for the designed sets (the artist's choice, 2026-12-09:
 * the worlds of Chapter II and the opening's desert are built in code as
 * real-time 3D sets — staged, never presented as photographs or footage of
 * the artist's life). Light does the work: beams through windows, dust that
 * shows only where light falls, glass that glows, fog that gives depth.
 */
import * as THREE from 'three'
import noise from '../shaders/noise.glsl?raw'

export const withNoise = (src: string) => `${noise}\n${src}`

/** A matte surface (fog, scene lights). */
export function matte(color: THREE.ColorRepresentation, o: { rough?: number; metal?: number; flat?: boolean; emissive?: THREE.ColorRepresentation; glow?: number; side?: THREE.Side; vertexColors?: boolean } = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.88,
    metalness: o.metal ?? 0,
    flatShading: o.flat ?? false,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.glow ?? 1,
    side: o.side ?? THREE.FrontSide,
    vertexColors: o.vertexColors ?? false,
  })
}

export function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
  mesh.position.set(x, y, z)
  return mesh
}

/** Many copies of one geometry (pews, people, books). */
export function instances(geo: THREE.BufferGeometry, m: THREE.Material, mats: THREE.Matrix4[]) {
  const im = new THREE.InstancedMesh(geo, m, mats.length)
  mats.forEach((x, i) => im.setMatrixAt(i, x))
  im.instanceMatrix.needsUpdate = true
  return im
}
export const at = (x: number, y: number, z: number, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s))

/** Deterministic random numbers, so a set is the same at every visit. */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------------------------------------------------------------------------
// Light beams: a soft, slowly moving volume of light from a source to where
// it falls. Two crossed tapered quads; additive.

const beamFrag = withNoise(/* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
    float along = smoothstep(0.0, 0.25, vUv.y) * mix(0.35, 1.0, vUv.y);
    float n = snoise(vec3(vUv.x * 2.5 + uTime * 0.03, vUv.y * 1.2 - uTime * 0.04, uTime * 0.05)) * 0.5 + 0.5;
    float a = edge * along * (0.55 + 0.45 * n) * uOpacity;
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`)
const plainVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`

export interface Beam {
  mesh: THREE.Group
  u: { uColor: { value: THREE.Color }; uOpacity: { value: number }; uTime: { value: number } }
}
/** A beam from `from` (width wFrom) to `to` (width wTo). */
export function beam(from: THREE.Vector3, to: THREE.Vector3, wFrom: number, wTo: number, color: THREE.ColorRepresentation, opacity = 0.35): Beam {
  const u = { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uTime: { value: 0 } }
  const mat = new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: beamFrag, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  const axis = to.clone().sub(from)
  const len = axis.length()
  const g = new THREE.Group()
  for (let k = 0; k < 2; k++) {
    // Local quad: y along the beam (1 at the source), x across.
    const geo = new THREE.BufferGeometry()
    const p = new Float32Array([-wTo / 2, 0, 0, wTo / 2, 0, 0, -wFrom / 2, len, 0, wFrom / 2, len, 0])
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3))
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2))
    geo.setIndex([0, 1, 2, 2, 1, 3])
    const m = new THREE.Mesh(geo, mat)
    m.rotation.y = k * Math.PI * 0.5
    m.frustumCulled = false
    g.add(m)
  }
  // Point the group's +y from `to` towards `from`.
  g.position.copy(to)
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.clone().negate().normalize())
  return { mesh: g, u }
}

// ---------------------------------------------------------------------------
// Dust: motes drifting in a box, bright only inside the light (up to four
// beams, each a segment with a radius).

const dustVert = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform vec3 uBox;
  uniform vec4 uA[4];   // beam start xyz, radius
  uniform vec4 uB[4];   // beam end xyz, gain
  uniform float uAmbient;
  attribute float aSeed;
  varying float vLight;
  float lit(vec3 p, vec4 a, vec4 b) {
    vec3 ab = b.xyz - a.xyz;
    float t = clamp(dot(p - a.xyz, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
    float d = length(p - (a.xyz + ab * t));
    float r = mix(a.w * 0.6, a.w, t);
    return (1.0 - smoothstep(r * 0.4, r, d)) * b.w;
  }
  void main() {
    vec3 p = position;
    float s = aSeed * 6.2831;
    p += vec3(sin(uTime * 0.11 + s) * 0.35, sin(uTime * 0.07 + s * 1.7) * 0.25 + uTime * 0.012 * (0.5 + aSeed), cos(uTime * 0.09 + s * 1.3) * 0.35);
    p = mod(p + uBox * 0.5, uBox) - uBox * 0.5;
    vec4 w = modelMatrix * vec4(p, 1.0);
    float l = uAmbient;
    for (int i = 0; i < 4; i++) l += lit(w.xyz, uA[i], uB[i]);
    vLight = l * (0.55 + 0.45 * sin(uTime * (0.6 + aSeed) + s));
    vec4 mv = viewMatrix * w;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.6 + aSeed * 0.8) / -mv.z;
  }
`
const dustFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vLight;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a = smoothstep(0.5, 0.0, length(c));
    gl_FragColor = vec4(uColor * a * vLight * uOpacity, 1.0);
  }
`
export interface Dust {
  points: THREE.Points
  u: { uTime: { value: number }; uOpacity: { value: number }; uColor: { value: THREE.Color }; uA: { value: THREE.Vector4[] }; uB: { value: THREE.Vector4[] }; uAmbient: { value: number }; uSize: { value: number } }
  /** Light the dust along a beam (index 0–3). */
  light(i: number, from: THREE.Vector3, to: THREE.Vector3, radius: number, gain?: number): void
}
export function dust(count: number, size: THREE.Vector3, center: THREE.Vector3, color: THREE.ColorRepresentation, seed = 1, pointSize = 60): Dust {
  const r = rng(seed)
  const pos = new Float32Array(count * 3)
  const sd = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (r() - 0.5) * size.x
    pos[i * 3 + 1] = (r() - 0.5) * size.y
    pos[i * 3 + 2] = (r() - 0.5) * size.z
    sd[i] = r()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1))
  const u = {
    uTime: { value: 0 },
    uSize: { value: pointSize },
    uBox: { value: size.clone() },
    uA: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
    uB: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
    uAmbient: { value: 0.04 },
    uColor: { value: new THREE.Color(color) },
    uOpacity: { value: 1 },
  }
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: dustVert, fragmentShader: dustFrag, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  points.position.copy(center)
  points.frustumCulled = false
  return {
    points,
    u,
    light(i, from, to, radius, gain = 1) {
      u.uA.value[i].set(from.x, from.y, from.z, radius)
      u.uB.value[i].set(to.x, to.y, to.z, gain)
    },
  }
}

// ---------------------------------------------------------------------------
// Glass that glows: a lancet (pointed arch) or a plain pane, in leaded
// pieces of coloured light. Abstract — no figures or symbols are invented.

const glassFrag = withNoise(/* glsl */ `
  uniform vec2 uSize;
  uniform float uArch;      // 1: pointed arch top
  uniform float uTime;
  uniform float uGain;
  uniform vec3 uC0, uC1, uC2, uC3;
  varying vec2 vUv;
  vec2 hash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  void main() {
    vec2 q = vUv * uSize;
    float w = uSize.x, h = uSize.y;
    float ys = h - w * 0.866;
    float inside = 1.0;
    if (uArch > 0.5 && q.y > ys) inside = step(length(q - vec2(w, ys)), w) * step(length(q - vec2(0.0, ys)), w);
    if (inside < 0.5) discard;
    // Leaded pieces: a Voronoi pattern.
    vec2 g = q / (w * 0.34);
    vec2 cell = floor(g);
    float d1 = 9.0, d2 = 9.0; vec2 id = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 pt = o + hash2(cell + o) * 0.8 + 0.1;
      float d = length(pt - fract(g));
      if (d < d1) { d2 = d1; d1 = d; id = cell + o; } else if (d < d2) d2 = d;
    }
    float lead = smoothstep(0.03, 0.08, d2 - d1);
    float k = hash2(id).x;
    vec3 c = k < 0.3 ? uC0 : k < 0.55 ? uC1 : k < 0.8 ? uC2 : uC3;
    // Frame and a mullion.
    float frame = smoothstep(0.0, 0.035 * w, min(q.x, w - q.x)) * smoothstep(0.0, 0.035 * w, q.y);
    float flick = 0.85 + 0.15 * snoise(vec3(id * 0.7, uTime * 0.15));
    float glow = mix(0.55, 1.0, smoothstep(0.0, h, q.y)); // brighter towards the sky
    gl_FragColor = vec4(c * lead * frame * flick * glow * uGain, 1.0);
    #include <colorspace_fragment>
  }
`)
export function glass(w: number, h: number, arch: boolean, colors: THREE.ColorRepresentation[], gain = 1.4) {
  const u = {
    uSize: { value: new THREE.Vector2(w, h) },
    uArch: { value: arch ? 1 : 0 },
    uTime: { value: 0 },
    uGain: { value: gain },
    uC0: { value: new THREE.Color(colors[0]) },
    uC1: { value: new THREE.Color(colors[1]) },
    uC2: { value: new THREE.Color(colors[2]) },
    uC3: { value: new THREE.Color(colors[3]) },
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: glassFrag, uniforms: u }))
  return { mesh, u }
}

// ---------------------------------------------------------------------------
// A soft additive glow on a surface (a sun patch on the floor, a pool of
// stage light): a quad between four points.

const patchFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform vec2 uGrid;       // window panes across, up (0: none)
  varying vec2 vUv;
  void main() {
    vec2 e = smoothstep(vec2(0.0), vec2(0.08), vUv) * smoothstep(vec2(1.0), vec2(0.92), vUv);
    float a = e.x * e.y;
    if (uGrid.x > 0.0) {
      vec2 g = fract(vUv * uGrid);
      vec2 bar = smoothstep(vec2(0.0), vec2(0.06), g) * smoothstep(vec2(1.0), vec2(0.94), g);
      a *= mix(0.25, 1.0, bar.x * bar.y);
    }
    gl_FragColor = vec4(uColor * a * uOpacity, 1.0);
  }
`
export function patch(corners: THREE.Vector3[], color: THREE.ColorRepresentation, opacity = 0.5, grid = new THREE.Vector2()) {
  const u = { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uGrid: { value: grid } }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners.flatMap((c) => [c.x, c.y, c.z])), 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2))
  geo.setIndex([0, 1, 2, 2, 1, 3])
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: patchFrag, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }))
  mesh.frustumCulled = false
  return {
    mesh,
    u,
    set(c: THREE.Vector3[]) {
      const a = geo.attributes.position as THREE.BufferAttribute
      c.forEach((v, i) => a.setXYZ(i, v.x, v.y, v.z))
      a.needsUpdate = true
    },
  }
}

// ---------------------------------------------------------------------------
// Sky: a dome with a gradient, a sun and drifting cloud.

const skyVert = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww;
  }
`
const skyFrag = withNoise(/* glsl */ `
  uniform vec3 uZenith, uHorizon, uGlow, uSunColor, uCloud;
  uniform vec3 uSun;
  uniform float uTime, uClouds, uSunSize;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float e = clamp(d.y, -0.2, 1.0);
    vec3 c = mix(uHorizon, uZenith, pow(smoothstep(-0.02, 0.6, e), 0.7));
    float s = max(dot(d, normalize(uSun)), 0.0);
    c += uGlow * pow(s, 6.0) * 0.8 + uGlow * pow(s, 60.0) * 0.6;
    c = mix(c, uSunColor, smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.7, s));
    // Cloud, drifting: fbm on the dome, banded towards the horizon.
    vec2 q = d.xz / max(d.y + 0.12, 0.05);
    float n = fbm2(vec3(q * 0.35 + vec2(uTime * 0.008, 0.0), uTime * 0.01));
    float cl = smoothstep(0.05, 0.6, n) * smoothstep(0.0, 0.12, e) * smoothstep(0.75, 0.2, e) * uClouds;
    vec3 lit = mix(uCloud, uGlow * 1.2, pow(s, 3.0));
    c = mix(c, lit, cl * 0.75);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`)
export function sky(radius = 300) {
  const u = {
    uZenith: { value: new THREE.Color('#2a3a6b') },
    uHorizon: { value: new THREE.Color('#f0a46a') },
    uGlow: { value: new THREE.Color('#ffb36b') },
    uSunColor: { value: new THREE.Color('#fff1d0') },
    uCloud: { value: new THREE.Color('#7a6a80') },
    uSun: { value: new THREE.Vector3(0.6, 0.08, -1) },
    uTime: { value: 0 },
    uClouds: { value: 0.8 },
    uSunSize: { value: 0.0015 },
  }
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), new THREE.ShaderMaterial({ vertexShader: skyVert, fragmentShader: skyFrag, uniforms: u, side: THREE.BackSide, depthWrite: false }))
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  return { mesh, u }
}

// ---------------------------------------------------------------------------
// Water: moving swell (summed waves), the sky in it, the sun's path, foam
// where it breaks on the sand (z > uShore), fog by distance.

const waterVert = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vCrest;
  vec3 wave(vec2 p, vec2 dir, float len, float amp, float speed, inout vec3 n) {
    float k = 6.2831 / len;
    float f = k * dot(dir, p) - uTime * speed;
    n.x -= dir.x * k * amp * cos(f);
    n.z -= dir.y * k * amp * cos(f);
    return vec3(0.0, amp * sin(f), 0.0);
  }
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vec3 n = vec3(0.0, 1.0, 0.0);
    vec3 o = vec3(0.0);
    o += wave(w.xz, normalize(vec2(0.1, 1.0)), 9.0, 0.16, 1.3, n);
    o += wave(w.xz, normalize(vec2(-0.3, 1.0)), 5.3, 0.08, 1.7, n);
    o += wave(w.xz, normalize(vec2(0.5, 0.8)), 3.1, 0.04, 2.2, n);
    o += wave(w.xz, normalize(vec2(-0.7, 0.6)), 1.7, 0.02, 2.9, n);
    w.xyz += o;
    vCrest = o.y;
    vWorld = w.xyz;
    vNormal = normalize(n);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const waterFrag = withNoise(/* glsl */ `
  uniform vec3 uDeep, uShallow, uSky, uSunColor, uFog, uSun;
  uniform float uTime, uShore, uFogNear, uFogFar;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vCrest;
  void main() {
    vec3 v = normalize(cameraPosition - vWorld);
    vec3 n = normalize(vNormal + vec3(snoise(vec3(vWorld.xz * 0.9, uTime * 0.4)), 0.0, snoise(vec3(vWorld.zx * 0.9 + 4.0, uTime * 0.4))) * 0.08);
    float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0);
    vec3 c = mix(uDeep, uShallow, clamp(vCrest * 3.0 + 0.4, 0.0, 1.0));
    c = mix(c, uSky, 0.2 + 0.7 * fres);
    vec3 r = reflect(-v, n);
    float sp = pow(max(dot(r, normalize(uSun)), 0.0), 220.0);
    c += uSunColor * sp * 3.0;
    c += uSunColor * pow(max(dot(r, normalize(uSun)), 0.0), 18.0) * 0.18;
    // Foam: wave crests, and where the water meets the sand.
    float shore = smoothstep(uShore - 5.0, uShore, vWorld.z);
    float foamN = snoise(vec3(vWorld.xz * vec2(1.4, 3.2), uTime * 0.6)) * 0.5 + 0.5;
    float foam = smoothstep(0.62, 0.9, foamN + shore * 0.55 + vCrest * 1.6) * (0.25 + shore);
    c = mix(c, vec3(0.95, 0.93, 0.88) * (0.6 + 0.4 * uSunColor), clamp(foam, 0.0, 0.9));
    float fog = smoothstep(uFogNear, uFogFar, length(vWorld - cameraPosition));
    c = mix(c, uFog, fog);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`)
export function water(w: number, d: number, segs = 160) {
  const u = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color('#123848') },
    uShallow: { value: new THREE.Color('#2e7183') },
    uSky: { value: new THREE.Color('#f2a36f') },
    uSunColor: { value: new THREE.Color('#ffd9a0') },
    uFog: { value: new THREE.Color('#e9a27a') },
    uSun: { value: new THREE.Vector3(0.6, 0.08, -1) },
    uShore: { value: 0 },
    uFogNear: { value: 30 },
    uFogFar: { value: 180 },
  }
  const geo = new THREE.PlaneGeometry(w, d, segs, segs)
  geo.rotateX(-Math.PI / 2)
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: waterVert, fragmentShader: waterFrag, uniforms: u }))
  mesh.frustumCulled = false
  return { mesh, u }
}

// ---------------------------------------------------------------------------
// A full-frame veil in front of the camera: the dip between two worlds.

export function veil() {
  const u = { uColor: { value: new THREE.Color('#000000') }, uOpacity: { value: 0 } }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      vertexShader: `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uOpacity; void main() { gl_FragColor = vec4(uColor, uOpacity); \n#include <colorspace_fragment>\n }`,
      uniforms: u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 100
  return { mesh, u }
}

// ---------------------------------------------------------------------------
// The acoustic guitar: the instrument at the heart of Chapter II.

export function guitar(o: { top?: THREE.ColorRepresentation; side?: THREE.ColorRepresentation } = {}) {
  const g = new THREE.Group()
  // Body outline: lower bout, waist, upper bout (metres; ~1 m guitar).
  const s = new THREE.Shape()
  // Width: the union of the lower and upper bouts (two ellipses) makes the waist.
  const half = (t: number) => {
    const lo = Math.abs(t + 0.42) < 0.58 ? 0.19 * Math.sqrt(1 - Math.pow((t + 0.42) / 0.58, 2)) : 0
    const up = Math.abs(t - 0.53) < 0.47 ? 0.145 * Math.sqrt(1 - Math.pow((t - 0.53) / 0.47, 2)) : 0
    return Math.max(lo, up, 0.001)
  }
  const pts: [number, number][] = []
  const N = 60
  for (let i = 0; i <= N; i++) {
    const t = -1 + (2 * i) / N
    pts.push([half(t), t * 0.245])
  }
  for (let i = N; i >= 0; i--) {
    const t = -1 + (2 * i) / N
    pts.push([-half(t), t * 0.245])
  }
  pts.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)))
  const hole = new THREE.Path()
  hole.absarc(0, 0.06, 0.045, 0, Math.PI * 2, true)
  s.holes.push(hole)
  const top = matte(o.top ?? '#c98a43', { rough: 0.55 })
  const side = matte(o.side ?? '#5a3018', { rough: 0.5 })
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 24 }), [top, side])
  body.position.z = -0.1
  g.add(body)
  const inside = new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), matte('#120a05'))
  inside.position.set(0, 0.06, -0.06)
  g.add(inside)
  const rosette = new THREE.Mesh(new THREE.RingGeometry(0.048, 0.056, 32), matte('#2b1a0e'))
  rosette.position.set(0, 0.06, 0.009)
  g.add(rosette)
  const dark = matte('#2a1a10', { rough: 0.45 })
  g.add(box(0.05, 0.47, 0.025, dark, 0, 0.47, 0.0)) // neck
  const head = box(0.075, 0.17, 0.02, dark, 0, 0.78, -0.012)
  head.rotation.x = -0.25
  g.add(head)
  g.add(box(0.1, 0.018, 0.012, matte('#1b120b'), 0, -0.12, 0.012)) // bridge
  const strings = new THREE.BufferGeometry()
  const sp: number[] = []
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.0075
    sp.push(x * 1.5, -0.12, 0.022, x, 0.7, 0.016)
  }
  strings.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3))
  g.add(new THREE.LineSegments(strings, new THREE.LineBasicMaterial({ color: '#d8cbb4', transparent: true, opacity: 0.7 })))
  return g
}
