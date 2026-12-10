/**
 * The bedroom (II — Six years old; VI — The boy within). A child's room in
 * the afternoon: sunlight through the window on the left crosses the room,
 * over the words, and lands on an acoustic guitar leaning against the bed.
 * The light moves as the afternoon passes. For "The boy within" it is dusk:
 * the lamp is on, and colour rises from the guitar like pigment and drifts to
 * the window — the musician becoming the painter. A designed set.
 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { beam, box, dust, guitar, instances, matte, patch, rng, sky, withNoise } from './kit'
import { aim, type SetContext, type WorldSet } from './types'

const WX = -2.4 // the window wall
const WIN = { z: -2.35, y0: 0.95, y1: 2.15, w: 1.25 }

const pigmentVert = /* glsl */ `
  uniform float uTime;
  uniform float uOn;
  uniform vec3 uFrom;
  uniform vec3 uTo;
  attribute float aSeed;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vA;
  void main() {
    float s = aSeed;
    float life = fract(uTime * (0.05 + 0.04 * fract(s * 7.13)) + s);
    // From the guitar, rising and turning, out through the window.
    vec3 p = mix(uFrom, uTo, smoothstep(0.0, 1.0, life));
    float r = 0.15 + 0.5 * sin(life * 3.1416);
    float a = s * 40.0 + life * 7.0;
    p += vec3(cos(a) * r * 0.6, sin(life * 3.1416) * 0.9 + sin(a * 0.7) * 0.15, sin(a) * r);
    vColor = aColor;
    vA = sin(life * 3.1416) * uOn;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (28.0 + 40.0 * fract(s * 3.7)) / -mv.z;
  }
`
const pigmentFrag = /* glsl */ `
  varying vec3 vColor;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.1, d) * vA;
    gl_FragColor = vec4(vColor * a, 1.0);
  }
`

const viewFrag = withNoise(/* glsl */ `
  uniform float uTime;
  uniform float uDusk;
  varying vec2 vUv;
  void main() {
    // A tree outside the window: leaves moving in front of the sky.
    vec2 p = vUv;
    float n = fbm2(vec3(p * vec2(5.0, 4.0) + vec2(sin(uTime * 0.4) * 0.08, 0.0), uTime * 0.05));
    float leaves = smoothstep(0.1, 0.35, n + (p.x - 0.55) * 0.8 - (1.0 - p.y) * 0.25);
    vec3 day = vec3(0.32, 0.42, 0.22);
    vec3 dusk = vec3(0.09, 0.06, 0.12);
    gl_FragColor = vec4(mix(day, dusk, uDusk), leaves * 0.95);
    #include <colorspace_fragment>
  }
`)

export function bedroom(): WorldSet {
  const group = new THREE.Group()
  const wallM = matte('#c9b08a')
  const floorM = matte('#6b4a30', { rough: 0.55 })

  // Room: 4.8 × 4.2 × 2.7, open towards the camera.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 5.4), floorM)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, 0, -1.3)
  group.add(floor)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.7), wallM)
  back.position.set(0, 1.35, -4)
  group.add(back)
  const right = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.7), wallM)
  right.rotation.y = -Math.PI / 2
  right.position.set(2.4, 1.35, -1.3)
  group.add(right)
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 5.4), matte('#d8c7a8'))
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.set(0, 2.7, -1.3)
  group.add(ceiling)
  // The window wall, built round its opening.
  const zA = WIN.z - WIN.w / 2, zB = WIN.z + WIN.w / 2
  const wallBox = (z0: number, z1: number, y0: number, y1: number) => box(0.16, y1 - y0, z1 - z0, wallM, WX - 0.08, (y0 + y1) / 2, (z0 + z1) / 2)
  group.add(wallBox(-4, zA, 0, 2.7), wallBox(zB, 1.4, 0, 2.7), wallBox(zA, zB, 0, WIN.y0), wallBox(zA, zB, WIN.y1, 2.7))
  const frameM = matte('#efe6d4', { rough: 0.6 })
  const fx = WX + 0.02
  group.add(box(0.1, 0.06, WIN.w + 0.1, frameM, fx, WIN.y0, WIN.z), box(0.1, 0.06, WIN.w + 0.1, frameM, fx, WIN.y1, WIN.z))
  group.add(box(0.1, WIN.y1 - WIN.y0, 0.06, frameM, fx, (WIN.y0 + WIN.y1) / 2, zA), box(0.1, WIN.y1 - WIN.y0, 0.06, frameM, fx, (WIN.y0 + WIN.y1) / 2, zB))
  group.add(box(0.06, WIN.y1 - WIN.y0, 0.04, frameM, fx, (WIN.y0 + WIN.y1) / 2, WIN.z), box(0.06, 0.04, WIN.w, frameM, fx, (WIN.y0 + WIN.y1) / 2, WIN.z))
  group.add(box(0.24, 0.04, WIN.w + 0.2, frameM, WX + 0.1, WIN.y0 - 0.03, WIN.z)) // sill
  // Outside: the sky, and a tree's leaves moving in front of it.
  const outside = sky(80)
  outside.mesh.position.set(-6, 0, -2)
  group.add(outside.mesh)
  const viewU = { uTime: { value: 0 }, uDusk: { value: 0 } }
  const view = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.6),
    new THREE.ShaderMaterial({ vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`, fragmentShader: viewFrag, uniforms: viewU, transparent: true, depthWrite: false }),
  )
  view.rotation.y = Math.PI / 2
  view.position.set(WX - 2.2, 1.7, WIN.z)
  group.add(view)

  // Curtains either side of the window, stirring.
  const curtainM = matte('#a85a3e', { side: THREE.DoubleSide, rough: 0.95 })
  const curtains = [zA - 0.22, zB + 0.22].map((z) => {
    const geo = new THREE.PlaneGeometry(0.42, 2.0, 8, 12)
    const c = new THREE.Mesh(geo, curtainM)
    c.rotation.y = Math.PI / 2
    c.position.set(WX + 0.12, 1.55, z)
    group.add(c)
    return { geo, base: Float32Array.from(geo.attributes.position.array as Float32Array) }
  })

  // The bed, against the right wall; a small cross above it; a bedside lamp.
  const r = (w: number, h: number, d: number, rad: number) => new RoundedBoxGeometry(w, h, d, 3, rad)
  const wood = matte('#5a3a22', { rough: 0.6 })
  group.add(box(1.1, 0.3, 2.1, wood, 1.82, 0.15, -2.9))
  group.add(box(1.1, 0.75, 0.08, wood, 1.82, 0.38, -3.96))
  const mattress = new THREE.Mesh(r(1.02, 0.2, 2.0, 0.06), matte('#efe7d8'))
  mattress.position.set(1.82, 0.4, -2.9)
  const blanket = new THREE.Mesh(r(1.08, 0.1, 1.45, 0.05), matte('#4f6587', { rough: 0.95 }))
  blanket.position.set(1.8, 0.52, -2.55)
  blanket.rotation.y = 0.03
  const pillow = new THREE.Mesh(r(0.6, 0.12, 0.36, 0.06), matte('#f3ede2'))
  pillow.position.set(1.82, 0.56, -3.65)
  group.add(mattress, blanket, pillow)
  group.add(box(0.06, 0.42, 0.03, wood, 1.82, 1.6, -3.97), box(0.26, 0.06, 0.03, wood, 1.82, 1.68, -3.97))
  group.add(box(0.45, 0.5, 0.4, wood, 0.98, 0.25, -3.72))
  const lampGlow = matte('#fff0d0', { emissive: '#ffcf8a', glow: 0 })
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.2, 20, 1, true), lampGlow)
  shade.position.set(0.98, 0.78, -3.72)
  group.add(shade, box(0.03, 0.2, 0.03, matte('#2a2a2a'), 0.98, 0.6, -3.72))
  const lamp = new THREE.PointLight('#ffc27a', 0, 6, 1.5)
  lamp.position.set(0.98, 0.8, -3.6)
  group.add(lamp)

  // A bookshelf on the back wall, a rug.
  group.add(box(1.3, 1.05, 0.3, wood, -0.05, 0.525, -3.84))
  const rr = rng(4)
  const books: THREE.Matrix4[] = []
  const bookColors: THREE.Color[] = []
  for (const shelfY of [0.08, 0.56]) {
    let x = -0.63
    while (x < 0.49) {
      const w = 0.04 + rr() * 0.05
      const h = 0.26 + rr() * 0.12
      books.push(new THREE.Matrix4().compose(new THREE.Vector3(x + w / 2, shelfY + h / 2, -3.78), new THREE.Quaternion(), new THREE.Vector3(w, h, 0.2)))
      bookColors.push(new THREE.Color().setHSL(rr(), 0.35, 0.3 + rr() * 0.2))
      x += w + 0.006
    }
  }
  const bookMesh = instances(new THREE.BoxGeometry(1, 1, 1), matte('#ffffff'), books)
  bookColors.forEach((c, i) => bookMesh.setColorAt(i, c))
  group.add(bookMesh)
  for (const y of [0.06, 0.54, 1.03]) group.add(box(1.24, 0.03, 0.28, wood, -0.05, y, -3.82))
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.95, 48), matte('#8a3f2e', { rough: 1 }))
  rug.rotation.x = -Math.PI / 2
  rug.position.set(0.1, 0.006, -2.1)
  group.add(rug)

  // The guitar, leaning on the bed, in the light.
  const gtr = guitar()
  const G = new THREE.Vector3(1.1, 0.27, -2.3)
  gtr.position.copy(G)
  gtr.rotation.set(-0.1, -0.57, -0.2, 'YXZ')
  group.add(gtr)

  // Light: the sun through the window, a soft room light.
  const hemi = new THREE.HemisphereLight('#ffeacc', '#3a2618', 0.7)
  group.add(hemi)
  const sun = new THREE.DirectionalLight('#ffe0b0', 2.2)
  group.add(sun, sun.target)
  const sunPatch = patch([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], '#ffe2b4', 0.55, new THREE.Vector2(2, 2))
  group.add(sunPatch.mesh)
  const winCenter = new THREE.Vector3(WX, (WIN.y0 + WIN.y1) / 2, WIN.z)
  const shaft = beam(winCenter, new THREE.Vector3(0.6, 0.02, -2.5), 1.1, 1.6, '#ffe0b0', 0.22)
  group.add(shaft.mesh)
  const motes = dust(700, new THREE.Vector3(4.4, 2.5, 4.4), new THREE.Vector3(0, 1.3, -1.9), '#fff0d0', 3, 40)
  group.add(motes.points)

  // Pigment for "The boy within".
  const N = 520
  const pr = rng(9)
  const seeds = new Float32Array(N)
  const cols = new Float32Array(N * 3)
  const palette = ['#f31183', '#ffd400', '#22c3e6', '#ff6a2b', '#8b3dff'].map((c) => new THREE.Color(c))
  for (let i = 0; i < N; i++) {
    seeds[i] = pr()
    const c = palette[Math.floor(pr() * palette.length)]
    cols.set([c.r, c.g, c.b], i * 3)
  }
  const pg = new THREE.BufferGeometry()
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
  pg.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
  pg.setAttribute('aColor', new THREE.BufferAttribute(cols, 3))
  const pu = { uTime: { value: 0 }, uOn: { value: 0 }, uFrom: { value: G.clone().add(new THREE.Vector3(0, 0.1, 0)) }, uTo: { value: winCenter.clone().add(new THREE.Vector3(-1.2, 0.4, 0)) } }
  const pigment = new THREE.Points(pg, new THREE.ShaderMaterial({ vertexShader: pigmentVert, fragmentShader: pigmentFrag, uniforms: pu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  pigment.frustumCulled = false
  group.add(pigment)

  const dayDir = new THREE.Vector3()
  const st = { dusk: 0, goal: 0, afternoon: 0 }
  const hit = (p: THREE.Vector3, d: THREE.Vector3) => p.clone().addScaledVector(d, -p.y / d.y)
  const fog = new THREE.Color('#2c2018')
  return {
    group,
    fog,
    fogNear: 30,
    fogFar: 60,
    view(env, n, aspect, portrait) {
      const pos = new THREE.Vector3(-1.05 + n * 0.12, env === 5 ? 1.05 : 1.0, 1.15 - n * 0.2)
      const subject = env === 5 ? new THREE.Vector3(0.8, 0.9, -2.6) : G.clone().add(new THREE.Vector3(0, 0.25, 0))
      return { pos, target: aim(pos, subject, portrait ? 0 : 0.36, aspect, env === 5 ? 0.15 : 0.12) }
    },
    mood(env) {
      st.goal = env === 5 ? 1 : 0
    },
    update(c: SetContext) {
      const k = c.reduced ? 1 : Math.min(1, c.dt * 0.8)
      st.dusk += (st.goal - st.dusk) * k
      const D = st.dusk
      // The afternoon passes: the sun lowers and swings while the visitor reads.
      st.afternoon = c.reduced ? 0 : Math.min(1, c.since / 90)
      const lift = THREE.MathUtils.lerp(0.5 - st.afternoon * 0.08, 0.2, D)
      dayDir.set(1, -lift, -0.18 + st.afternoon * 0.16).normalize()
      sun.position.copy(winCenter).addScaledVector(dayDir, -6)
      sun.target.position.copy(winCenter).addScaledVector(dayDir, 4)
      sun.intensity = THREE.MathUtils.lerp(2.2, 0.6, D)
      sun.color.set('#ffe0b0').lerp(new THREE.Color('#ff8a5a'), D)
      hemi.intensity = THREE.MathUtils.lerp(0.7, 0.22, D)
      hemi.color.set('#ffeacc').lerp(new THREE.Color('#5a6aa8'), D)
      lamp.intensity = D * 1.8
      lampGlow.emissiveIntensity = D * 0.7
      // The sunlit patch on the floor, and the beam that makes it.
      const corners = [
        new THREE.Vector3(WX, WIN.y0, zA), new THREE.Vector3(WX, WIN.y0, zB),
        new THREE.Vector3(WX, WIN.y1, zA), new THREE.Vector3(WX, WIN.y1, zB),
      ].map((p) => hit(p, dayDir))
      sunPatch.set(corners)
      sunPatch.u.uOpacity.value = THREE.MathUtils.lerp(0.55, 0.3, D)
      sunPatch.u.uColor.value.copy(sun.color)
      shaft.u.uColor.value.copy(sun.color)
      shaft.u.uOpacity.value = THREE.MathUtils.lerp(0.22, 0.12, D)
      shaft.u.uTime.value = c.time
      const mid = corners[0].clone().add(corners[3]).multiplyScalar(0.5)
      motes.light(0, winCenter, mid, 0.9, 1.2)
      motes.u.uTime.value = c.reduced ? 0 : c.time
      motes.u.uColor.value.copy(sun.color)
      // The sky outside.
      const s = outside.u
      s.uZenith.value.set('#6f9fd8').lerp(new THREE.Color('#1d1f4a'), D)
      s.uHorizon.value.set('#f4e3c4').lerp(new THREE.Color('#ff7a4a'), D)
      s.uGlow.value.set('#fff1d2').lerp(new THREE.Color('#ff5a3a'), D)
      s.uSun.value.copy(dayDir).negate()
      s.uTime.value = c.time
      viewU.uTime.value = c.reduced ? 0 : c.time
      viewU.uDusk.value = D
      // Curtains stir.
      curtains.forEach((cu, i) => {
        const a = cu.geo.attributes.position as THREE.BufferAttribute
        for (let v = 0; v < a.count; v++) {
          const x = cu.base[v * 3], y = cu.base[v * 3 + 1]
          const low = (1 - (y + 1) / 2) // more at the hem
          const wv = c.reduced ? 0 : Math.sin(c.time * 0.9 + x * 9 + i * 2) * 0.03 * low + Math.sin(c.time * 0.5 + y * 2 + i) * 0.015 * low
          a.setZ(v, cu.base[v * 3 + 2] + wv + Math.sin(x * 26) * 0.02)
        }
        a.needsUpdate = true
        cu.geo.computeVertexNormals()
      })
      pu.uTime.value = c.reduced ? 3 : c.time
      pu.uOn.value = D
    },
  }
}
