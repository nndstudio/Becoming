/**
 * The ocean (IV — Somewhere by the ocean). Late sun over open water: swell
 * rolling in and breaking white on the sand, a surfer far out on a wave,
 * boards standing in the sand, gulls, and along the coast road a bus coming
 * home with its windows lit. Childhood freedom, staged: a designed set, not
 * a real place or a photograph.
 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { box, dust, matte, rng, sky, water } from './kit'
import { aim, type SetContext, type WorldSet } from './types'

const SUN = new THREE.Vector3(0.62, 0.075, -1).normalize()

function hills(seed: number, color: string, x0: number, x1: number, z: number, h: number) {
  const r = rng(seed)
  const shape = new THREE.Shape()
  shape.moveTo(x0, -2)
  const n = 14
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    const edge = Math.sin((i / n) * Math.PI)
    shape.lineTo(x, (0.35 + 0.65 * edge) * h * (0.75 + r() * 0.35))
  }
  shape.lineTo(x1, -2)
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), matte(color, { flat: true }))
  m.position.z = z
  return m
}

export function shore(): WorldSet {
  const group = new THREE.Group()
  const sk = sky(400)
  sk.u.uSun.value.copy(SUN)
  sk.u.uZenith.value.set('#2b3c74')
  sk.u.uHorizon.value.set('#f2a170')
  sk.u.uGlow.value.set('#ffb067')
  sk.u.uSunColor.value.set('#fff0c8')
  sk.u.uCloud.value.set('#8a6a86')
  sk.u.uSunSize.value = 0.0012
  group.add(sk.mesh)

  const sea = water(420, 260, 200)
  sea.mesh.position.set(0, 0, -128)
  sea.u.uSun.value.copy(SUN)
  sea.u.uShore.value = 1.5
  group.add(sea.mesh)

  // Sand: rising gently from the water to the camera.
  const sandGeo = new THREE.PlaneGeometry(260, 40, 120, 30)
  sandGeo.rotateX(-Math.PI / 2)
  const pa = sandGeo.attributes.position as THREE.BufferAttribute
  const r = rng(12)
  for (let i = 0; i < pa.count; i++) {
    const z = pa.getZ(i) + 18 // 0 at the far edge
    pa.setY(i, -0.35 + z * 0.045 + Math.sin(pa.getX(i) * 0.3) * 0.04 + r() * 0.015)
  }
  sandGeo.computeVertexNormals()
  const sand = new THREE.Mesh(sandGeo, matte('#c79b72', { rough: 1 }))
  sand.position.z = 18
  group.add(sand)
  // Wet sand where the water reaches.
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(260, 3), matte('#7d5d46', { rough: 0.3, metal: 0.2 }))
  wet.rotation.x = -Math.PI / 2 + 0.045
  wet.position.set(0, -0.2 + 0.02, 1.5)
  group.add(wet)

  // The coast: headlands to the left, a low bluff with the road to the right.
  group.add(hills(3, '#3d2a45', -190, -30, -150, 22), hills(5, '#5a3b4e', -120, -10, -110, 12))
  group.add(hills(8, '#4a3040', 30, 210, -170, 16))
  const bluff = new THREE.Mesh(new THREE.CylinderGeometry(14, 24, 3, 5, 1).scale(1, 1, 3.4), matte('#4a3236', { flat: true }))
  bluff.position.set(44, 0.8, -40)
  bluff.rotation.y = -0.32
  group.add(bluff)
  const road = new THREE.Mesh(new THREE.BoxGeometry(6, 0.1, 124), matte('#2e2a2c'))
  road.position.set(30, 2.34, -38)
  road.rotation.y = -0.32
  group.add(road)

  // The bus, coming home along the coast road, its windows lit.
  const bus = new THREE.Group()
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.5, 2.7, 10, 3, 0.25), matte('#e8dcc4', { rough: 0.5 }))
  body.position.y = 1.75
  const stripe = box(2.52, 0.35, 10.02, matte('#2f6f7a', { rough: 0.5 }), 0, 1.0, 0)
  const windows = box(2.54, 0.9, 9.2, matte('#1a1410', { emissive: '#ffbf6e', glow: 0.9 }), 0, 2.25, -0.2)
  const lights = matte('#fff6dc', { emissive: '#fff1c8', glow: 3 })
  bus.add(body, stripe, windows, box(0.4, 0.2, 0.05, lights, -0.8, 0.9, -5.02), box(0.4, 0.2, 0.05, lights, 0.8, 0.9, -5.02))
  for (const z of [-3.3, 3.3]) for (const x of [-1.2, 1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 16), matte('#111'))
    w.rotation.z = Math.PI / 2
    w.position.set(x, 0.5, z)
    bus.add(w)
  }
  const route = new THREE.CatmullRomCurve3([new THREE.Vector3(48, 2.4, -95), new THREE.Vector3(35, 2.4, -55), new THREE.Vector3(24, 2.4, -20), new THREE.Vector3(16, 2.4, 12), new THREE.Vector3(10, 2.4, 40)])
  group.add(bus)

  // Boards standing in the sand.
  const boardGeo = new RoundedBoxGeometry(0.55, 2.2, 0.07, 4, 0.03)
  boardGeo.scale(1, 1, 1)
  const boards = [
    { x: 4.6, z: 7.4, ry: -0.4, rz: 0.12, c: '#f0e6d2', s: '#d1492e' },
    { x: 5.3, z: 7.9, ry: -0.2, rz: -0.06, c: '#2f7f9a', s: '#f2d36b' },
  ]
  for (const b of boards) {
    const m = new THREE.Mesh(boardGeo, matte(b.c, { rough: 0.35 }))
    m.position.set(b.x, 0.25 + 1.0, b.z)
    m.rotation.set(0, b.ry, b.rz)
    const s = box(0.08, 2.15, 0.075, matte(b.s, { rough: 0.35 }), 0, 0, 0)
    m.add(s)
    group.add(m)
  }

  // A surfer far out, riding a wave across the light.
  const surfer = new THREE.Group()
  const sil = matte('#1d1420', { rough: 1 })
  const board = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.7, 4, 8), sil)
  board.rotation.z = Math.PI / 2
  board.scale.set(1, 1, 0.25)
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.55, 4, 8), sil)
  legs.position.set(0, 0.45, 0)
  legs.rotation.z = 0.3
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.45, 4, 8), sil)
  torso.position.set(0.1, 1.0, 0)
  torso.rotation.z = -0.5
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), sil)
  head.position.set(0.32, 1.38, 0)
  const arms = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 1.3, 4, 6), sil)
  arms.position.set(0.12, 1.1, 0)
  arms.rotation.z = Math.PI / 2 - 0.25
  surfer.add(board, legs, torso, head, arms)
  group.add(surfer)

  // Gulls.
  const gullGeo = new THREE.BufferGeometry()
  gullGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.6, 0.15, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.15, 0], 3))
  const gullM = new THREE.LineBasicMaterial({ color: '#2a1e28' })
  const gulls = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.LineSegments(gullGeo, gullM)
    group.add(g)
    return { g, seed: i * 1.7 }
  })

  // Spray and haze in the low sun.
  const spray = dust(600, new THREE.Vector3(60, 4, 30), new THREE.Vector3(10, 1.5, -12), '#ffe1b8', 21, 90)
  spray.u.uAmbient.value = 0.12
  group.add(spray.points)

  group.add(new THREE.HemisphereLight('#ffc89a', '#3a2a40', 0.9))
  const sun = new THREE.DirectionalLight('#ffcf9a', 2.4)
  sun.position.copy(SUN).multiplyScalar(100)
  group.add(sun)

  const fog = new THREE.Color('#e49a77')
  sea.u.uFog.value.copy(fog)
  const tmp = new THREE.Vector3()
  return {
    group,
    fog,
    fogNear: 60,
    fogFar: 260,
    view(_env, n, aspect, portrait) {
      // From the dunes down to the water's edge, a passage at a time.
      const pos = new THREE.Vector3(-1.5 + n * 0.6, 1.7 - n * 0.2, 14 - n * 3.2)
      return { pos, target: aim(pos, new THREE.Vector3(18, 2.5, -120), portrait ? 0.1 : 0.32, aspect, 0.05) }
    },
    mood() {},
    update(c: SetContext) {
      const t = c.reduced ? 12 : c.time
      sk.u.uTime.value = t
      sea.u.uTime.value = t
      spray.u.uTime.value = t
      // The bus: once along the coast every 28 s.
      const s = (t / 28) % 1
      route.getPointAt(s, bus.position)
      route.getTangentAt(s, tmp)
      bus.lookAt(bus.position.clone().sub(tmp))
      bus.visible = s < 0.92
      // The surfer rides across the swell.
      const k = (t / 16) % 1
      surfer.position.set(-12 + k * 40, 0.25 + Math.sin(t * 1.3) * 0.12, -34 + Math.sin(k * Math.PI) * 3)
      surfer.rotation.set(0, -0.2, Math.sin(t * 0.9) * 0.08)
      surfer.visible = k > 0.03 && k < 0.97
      gulls.forEach(({ g, seed }, i) => {
        const a = t * 0.08 + seed
        g.position.set(Math.sin(a) * 18 + 6 + i * 2, 9 + i * 0.8 + Math.sin(t * 0.7 + seed) * 0.5, -26 - i * 5 + Math.cos(a) * 6)
        g.scale.setScalar(0.8 + (i % 3) * 0.25)
        g.scale.y = 0.6 + Math.sin(t * 6 + seed * 3) * 0.5
        g.rotation.y = -a
      })
    },
  }
}
