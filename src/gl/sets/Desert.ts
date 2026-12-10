/**
 * The living Arizona landscape (the opening, movement 2). Dawn over the
 * desert: red-rock buttes and mesas in strata, saguaros and brush on the
 * desert floor, a hawk turning, dust in the first sun, cloud moving. The
 * camera glides low towards the rock as the sun comes up. A designed set,
 * built in code (the artist's choice, 2026-12-09) — not footage, and never
 * presented as footage; the artist's own footage, when supplied, takes its
 * place (FILM.sources).
 *
 * It has its own scene and camera, rendered to a texture: the opening shows
 * it full-frame, then pours it as pigment into the first desert painting.
 */
import * as THREE from 'three'
import { dust, matte, rng, sky } from './kit'

// Value noise for the land.
function noise2(seed: number) {
  const h = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
    return s - Math.floor(s)
  }
  const sm = (t: number) => t * t * (3 - 2 * t)
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y)
    const xf = sm(x - xi), yf = sm(y - yi)
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1)
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf
  }
}

const STRATA = ['#9a3f25', '#b9562f', '#d07444', '#a84a2b', '#c8683a', '#e09460', '#8e3a24'].map((c) => new THREE.Color(c))

/** A butte or mesa: a craggy column with a flat top and banded rock. */
function butte(seed: number, radius: number, height: number, topRatio: number) {
  const r = rng(seed)
  const n = noise2(seed)
  const geo = new THREE.CylinderGeometry(radius * topRatio, radius, height, 14, 10, false)
  const p = geo.attributes.position as THREE.BufferAttribute
  const colors: number[] = []
  const tmp = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const a = Math.atan2(z, x)
    const rr = Math.hypot(x, z)
    const v = (y + height / 2) / height
    if (rr > 0.01) {
      // Cliffs: notched by ledges, eroded by noise; a talus apron at the foot.
      const ledge = 1 + 0.06 * Math.sin(v * 30 + seed)
      const erode = 0.82 + 0.36 * n(a * 2.2 + 10, v * 3.5)
      const apron = 1 + Math.pow(1 - v, 5) * 0.9
      const k = ledge * erode * apron
      p.setX(i, x * k)
      p.setZ(i, z * k)
    }
    p.setY(i, y + (v > 0.98 ? (r() - 0.5) * height * 0.02 : 0))
    tmp.copy(STRATA[Math.floor((v * 9 + seed) % STRATA.length)]).lerp(STRATA[(Math.floor(v * 9 + seed) + 1) % STRATA.length], (v * 9) % 1)
    tmp.multiplyScalar(0.85 + n(a * 4, v * 20) * 0.3)
    colors.push(tmp.r, tmp.g, tmp.b)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const m = new THREE.Mesh(geo.toNonIndexed(), matte('#ffffff', { vertexColors: true, flat: true, rough: 0.95 }))
  m.geometry.computeVertexNormals()
  m.position.y = height / 2 - 1
  return m
}

/** A saguaro: a trunk and arms. */
function saguaro(seed: number, h: number, mat: THREE.Material) {
  const r = rng(seed)
  const g = new THREE.Group()
  const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, h, 4, 10), mat)
  trunk.position.y = h / 2 + 0.2
  g.add(trunk)
  const arms = 1 + Math.floor(r() * 3)
  for (let k = 0; k < arms; k++) {
    const side = k % 2 ? 1 : -1
    const y0 = h * (0.35 + r() * 0.3)
    const out = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.55, 4, 8), mat)
    out.rotation.z = (side * Math.PI) / 2
    out.position.set(side * 0.5, y0, 0)
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, h * (0.25 + r() * 0.25), 4, 8), mat)
    up.position.set(side * 0.85, y0 + h * 0.18, 0)
    g.add(out, up)
  }
  g.rotation.y = r() * Math.PI
  return g
}

export function desert() {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.5, 2000)
  const sk = sky(1200)
  scene.add(sk.mesh)

  // The desert floor.
  const n = noise2(3)
  const ground = new THREE.PlaneGeometry(1600, 1600, 220, 220)
  ground.rotateX(-Math.PI / 2)
  const gp = ground.attributes.position as THREE.BufferAttribute
  const gc: number[] = []
  const sandA = new THREE.Color('#c27a4a'), sandB = new THREE.Color('#9c5532'), sandC = new THREE.Color('#d9a06a')
  const tmp = new THREE.Color()
  const groundY = (x: number, z: number) => {
    const far = Math.min(1, Math.hypot(x, z - 40) / 300)
    return (n(x * 0.012, z * 0.012) - 0.5) * 6 * (0.3 + far) + (n(x * 0.05, z * 0.05) - 0.5) * 1.2
  }
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i)
    gp.setY(i, groundY(x, z))
    tmp.copy(sandA).lerp(sandB, n(x * 0.03 + 5, z * 0.03)).lerp(sandC, Math.max(0, n(x * 0.008, z * 0.008) - 0.45))
    gc.push(tmp.r, tmp.g, tmp.b)
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3))
  ground.computeVertexNormals()
  scene.add(new THREE.Mesh(ground, matte('#ffffff', { vertexColors: true, flat: true, rough: 1 })))

  // The rock: a great pair of buttes ahead, mesas along the horizon.
  const rocks: [number, number, number, number, number, number][] = [
    // x, z, radius, height, top ratio, seed
    [60, -380, 30, 72, 0.4, 1],
    [118, -410, 22, 88, 0.28, 2],
    [-140, -470, 60, 42, 0.85, 3],
    [-320, -600, 90, 55, 0.9, 4],
    [260, -560, 70, 48, 0.88, 5],
    [420, -720, 110, 70, 0.9, 6],
    [-40, -700, 80, 36, 0.92, 7],
    [175, -300, 10, 30, 0.5, 8],
  ]
  for (const [x, z, rad, h, top, seed] of rocks) {
    const b = butte(seed, rad, h, top)
    b.position.x = x
    b.position.z = z
    scene.add(b)
  }

  // Saguaros and brush.
  const cactusM = matte('#3c5232', { rough: 0.9 })
  const r = rng(21)
  for (let i = 0; i < 46; i++) {
    const x = (r() - 0.5) * 220
    const z = 20 - r() * 180
    if (Math.abs(x) < 6 && z > -40) continue // the camera's path
    const c = saguaro(100 + i, 3 + r() * 5, cactusM)
    c.position.set(x, groundY(x, z) - 0.4, z)
    scene.add(c)
  }
  const brushGeo = new THREE.IcosahedronGeometry(1, 0)
  brushGeo.scale(1, 0.55, 1)
  const brush = new THREE.InstancedMesh(brushGeo, matte('#ffffff', { flat: true }), 520)
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < 520; i++) {
    const x = (r() - 0.5) * 300
    const z = 40 - r() * 260
    const s = 0.25 + r() * 0.6
    m4.compose(new THREE.Vector3(x, groundY(x, z) - 0.1, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6, 0)), new THREE.Vector3(s, s, s))
    brush.setMatrixAt(i, m4)
    brush.setColorAt(i, new THREE.Color('#7d7a45').lerp(new THREE.Color('#b0a066'), r()))
  }
  scene.add(brush)

  // A hawk, turning high over the floor.
  const hawk = new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.2, 0.2, 0), new THREE.Vector3(0, 0, 0.3), new THREE.Vector3(0, 0, -0.4), new THREE.Vector3(1.2, 0.2, 0)]).setIndex([0, 1, 2, 2, 1, 3]),
    new THREE.MeshBasicMaterial({ color: '#1c1210', side: THREE.DoubleSide }),
  )
  scene.add(hawk)

  // Dust in the first sun.
  const motes = dust(900, new THREE.Vector3(80, 18, 120), new THREE.Vector3(0, 6, -30), '#ffd9a8', 41, 160)
  motes.u.uAmbient.value = 0.1
  scene.add(motes.points)

  const hemi = new THREE.HemisphereLight('#8aa4d8', '#4a2a1c', 0.6)
  const sun = new THREE.DirectionalLight('#ffb070', 2)
  scene.add(hemi, sun, sun.target)
  scene.fog = new THREE.Fog('#d99a72', 220, 1500)
  const fog = scene.fog as THREE.Fog

  const C = {
    zenith: [new THREE.Color('#05070f'), new THREE.Color('#1c2a5a'), new THREE.Color('#4a78b8')],
    horizon: [new THREE.Color('#120c14'), new THREE.Color('#c4604a'), new THREE.Color('#f2b27c')],
    glow: [new THREE.Color('#3a1a20'), new THREE.Color('#ff7a3a'), new THREE.Color('#ffc58a')],
    fog: [new THREE.Color('#0d0a0e'), new THREE.Color('#8a4a46'), new THREE.Color('#e3a77c')],
  }
  const pick = (cs: THREE.Color[], t: number, out: THREE.Color) => (t < 0.5 ? out.copy(cs[0]).lerp(cs[1], t * 2) : out.copy(cs[1]).lerp(cs[2], t * 2 - 1))
  const sunDir = new THREE.Vector3()

  return {
    scene,
    camera,
    /** `dawn` 0 (before light) .. 1 (sun up); `travel` 0..1 along the glide. */
    update(time: number, dawn: number, travel: number, aspect: number, reduced: boolean) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      const g = reduced ? 0.6 : travel
      camera.position.set(-2 + g * 6, 2.6 + g * 2.2, 46 - g * 46)
      camera.lookAt(30 + g * 6, 9 + g * 3, -320)
      // The sun rises to the right of the great butte.
      const elev = THREE.MathUtils.lerp(-0.06, 0.11, dawn)
      sunDir.set(0.95, elev, -0.55).normalize()
      sk.u.uSun.value.copy(sunDir)
      pick(C.zenith, dawn, sk.u.uZenith.value)
      pick(C.horizon, dawn, sk.u.uHorizon.value)
      pick(C.glow, dawn, sk.u.uGlow.value)
      sk.u.uSunColor.value.set('#fff0cc')
      sk.u.uSunSize.value = 0.0016
      sk.u.uCloud.value.copy(sk.u.uZenith.value).lerp(sk.u.uHorizon.value, 0.5)
      sk.u.uTime.value = reduced ? 30 : time
      pick(C.fog, dawn, fog.color)
      sun.position.copy(sunDir).multiplyScalar(400)
      sun.target.position.set(0, 0, 0)
      sun.intensity = Math.max(0, dawn - 0.15) * 5
      sun.color.set('#ff9a5a').lerp(new THREE.Color('#ffd2a0'), dawn)
      hemi.intensity = 0.06 + dawn * 0.42
      hemi.color.copy(sk.u.uZenith.value).lerp(new THREE.Color('#ffffff'), 0.3)
      motes.u.uTime.value = reduced ? 0 : time
      motes.u.uOpacity.value = dawn
      const a = time * 0.12
      hawk.position.set(20 + Math.cos(a) * 30, 34 + Math.sin(time * 0.3) * 2, -60 + Math.sin(a) * 22)
      hawk.rotation.set(0, -a, Math.sin(a) * 0.3)
      hawk.scale.y = 1 + Math.sin(time * 2.5) * 0.1
    },
  }
}
