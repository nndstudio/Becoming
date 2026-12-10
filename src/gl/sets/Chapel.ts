/**
 * The church (I — The pastor's son; III — Music and faith). A long nave
 * seen from where a child would sit: pews, pilasters, a plain wooden cross,
 * tall lancet windows whose coloured light falls across the aisle, dust in
 * the beams. For "Music and faith" the camera stands at the front, where an
 * acoustic guitar waits on its stand by a microphone. A designed set: no
 * real church is depicted.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { at, beam, box, dust, glass, guitar, instances, matte, type Beam } from './kit'
import { aim, type SetContext, type WorldSet } from './types'

const GLASS = ['#d98a2b', '#8e1f35', '#2b4596', '#e8b75a']
const L = 28 // nave length
const W = 10
const H = 9
const ALTAR_Z = -22

export function chapel(): WorldSet {
  const group = new THREE.Group()
  const stone = matte('#7b6650')
  const wood = matte('#3b2416', { rough: 0.7 })
  const dark = matte('#1d140e')

  // Floor, walls, ceiling.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), matte('#4a3626', { rough: 0.6 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.z = ALTAR_Z + L / 2
  group.add(floor)
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(L, H), stone)
    wall.rotation.y = -side * Math.PI / 2
    wall.position.set(side * W / 2, H / 2, ALTAR_Z + L / 2)
    group.add(wall)
  }
  const end = new THREE.Mesh(new THREE.PlaneGeometry(W, H), matte('#6d5a46'))
  end.position.set(0, H / 2, ALTAR_Z)
  group.add(end)
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, L), dark)
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.set(0, H, ALTAR_Z + L / 2)
  group.add(ceiling)

  // Pilasters and beams, a bay every 3.2 m.
  const bays: number[] = []
  for (let z = ALTAR_Z + 2.4; z < ALTAR_Z + L; z += 3.2) bays.push(z)
  const pil: THREE.Matrix4[] = []
  bays.forEach((z) => [-1, 1].forEach((s) => pil.push(at(s * (W / 2 - 0.25), H / 2, z))))
  group.add(instances(new THREE.BoxGeometry(0.5, H, 0.6), matte('#8c7660'), pil))
  group.add(instances(new THREE.BoxGeometry(W, 0.35, 0.3), wood, bays.map((z) => at(0, H - 0.2, z))))

  // Chancel: a step, the altar, a plain cross, candles.
  group.add(box(W, 0.36, 5, matte('#5b4330'), 0, 0.18, ALTAR_Z + 2.5))
  group.add(box(2.6, 1.0, 0.9, wood, 0, 0.86, ALTAR_Z + 1.4))
  group.add(box(2.75, 0.04, 1.0, matte('#e9dfcb'), 0, 1.38, ALTAR_Z + 1.4))
  group.add(box(0.2, 2.6, 0.14, wood, 0, 3.6, ALTAR_Z + 0.08))
  group.add(box(1.4, 0.2, 0.14, wood, 0, 4.25, ALTAR_Z + 0.08))
  const flame = matte('#ffcf7a', { emissive: '#ffb347', glow: 2.5 })
  for (const x of [-0.9, 0.9]) {
    group.add(box(0.07, 0.45, 0.07, matte('#efe6d2'), x, 1.62, ALTAR_Z + 1.4))
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), flame)
    f.scale.y = 1.8
    f.position.set(x, 1.9, ALTAR_Z + 1.4)
    group.add(f)
  }
  const candle = new THREE.PointLight('#ffb36b', 6, 9, 1.6)
  candle.position.set(0, 2.2, ALTAR_Z + 1.6)
  group.add(candle)
  // Pulpit, right of the chancel.
  group.add(box(1.1, 1.3, 0.9, wood, 3.1, 1.0, ALTAR_Z + 5.3))
  group.add(box(1.25, 0.06, 1.05, wood, 3.1, 1.68, ALTAR_Z + 5.3))

  // Pews: two banks either side of the aisle.
  const seat = new THREE.BoxGeometry(3.3, 0.07, 0.42).translate(0, 0.45, 0)
  const back = new THREE.BoxGeometry(3.3, 0.55, 0.06).translate(0, 0.78, 0.2)
  const endL = new THREE.BoxGeometry(0.07, 0.95, 0.5).translate(-1.65, 0.48, 0.02)
  const endR = endL.clone().translate(3.3, 0, 0)
  const pew = mergeGeometries([seat, back, endL, endR])
  const pews: THREE.Matrix4[] = []
  for (let z = ALTAR_Z + 6.2; z < ALTAR_Z + L - 1.5; z += 1.15) for (const x of [-2.55, 2.55]) pews.push(at(x, 0, z))
  group.add(instances(pew, wood, pews))

  // Windows: three lancets above the altar, tall lancets along each side.
  const glassU: { value: number }[] = []
  for (const x of [-2.4, 0, 2.4]) {
    const g = glass(1.15, 3.8, true, GLASS, 1.2)
    g.mesh.position.set(x, 6.6, ALTAR_Z + 0.02)
    group.add(g.mesh)
    glassU.push(g.u.uTime)
  }
  const side: THREE.Vector3[] = []
  bays.slice(0, -1).forEach((z, i) => {
    for (const s of [-1, 1]) {
      const g = glass(1.0, 3.4, true, i % 2 ? [GLASS[2], GLASS[0], GLASS[3], GLASS[1]] : GLASS, s > 0 ? 1.25 : 0.5)
      g.mesh.position.set(s * (W / 2 - 0.02), 5.2, z + 1.6)
      g.mesh.rotation.y = -s * Math.PI / 2
      group.add(g.mesh)
      glassU.push(g.u.uTime)
      if (s > 0) side.push(new THREE.Vector3(W / 2 - 0.05, 5.2, z + 1.6))
    }
  })

  // Light: warm daylight through the right-hand windows, across the aisle.
  group.add(new THREE.HemisphereLight('#ffe7c4', '#24170e', 0.55))
  const sun = new THREE.DirectionalLight('#ffd8a0', 1.3)
  sun.position.set(8, 9, 2)
  group.add(sun)
  group.add(sun.target)
  const fill = new THREE.PointLight('#c9a07a', 8, 26, 1.4)
  fill.position.set(0, 6, ALTAR_Z + 8)
  group.add(fill)

  const beams: Beam[] = []
  const motes = dust(1400, new THREE.Vector3(W - 0.6, H - 1, L - 4), new THREE.Vector3(0, H / 2 - 0.3, ALTAR_Z + L / 2 - 1), '#ffe2b0', 7, 70)
  side.forEach((w, i) => {
    const to = new THREE.Vector3(-1.6, 0.05, w.z - 1.6)
    const b = beam(w, to, 1.0, 2.2, i % 2 ? '#ffc27a' : '#ffd9a8', 0.16)
    beams.push(b)
    group.add(b.mesh)
    if (i < 4) motes.light(i, w, to, 1.3, 1.1)
  })
  // The altar windows' light falls on the chancel.
  const altarBeam = beam(new THREE.Vector3(0, 6.4, ALTAR_Z + 0.2), new THREE.Vector3(0, 0.4, ALTAR_Z + 4.5), 4.6, 5.5, '#ffcf96', 0.1)
  beams.push(altarBeam)
  group.add(altarBeam.mesh, motes.points)

  // For "Music and faith": an acoustic guitar on its stand, a microphone.
  const music = new THREE.Group()
  const gtr = guitar()
  gtr.rotation.set(-0.16, -0.55, 0, 'YXZ')
  gtr.position.set(-1.7, 0.36 + 0.27, ALTAR_Z + 4.6)
  music.add(gtr)
  // Its stand: a cradle at the foot, a yoke at the neck.
  const standM = matte('#151515', { metal: 0.5, rough: 0.4 })
  const cradle = box(0.36, 0.03, 0.18, standM, 0, -0.24, 0.06)
  const post = box(0.025, 0.75, 0.025, standM, 0, 0.12, -0.12)
  post.rotation.x = 0.16
  gtr.add(cradle, post)
  const steel = matte('#1a1a1a', { metal: 0.6, rough: 0.4 })
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.55, 8), steel)
  stand.position.set(-0.9, 0.36 + 0.78, ALTAR_Z + 4.9)
  music.add(stand)
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 8), steel)
  boom.rotation.z = Math.PI / 2.6
  boom.position.set(-1.0, 0.36 + 1.6, ALTAR_Z + 4.9)
  music.add(boom)
  const mic = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.09, 4, 8), steel)
  mic.rotation.z = Math.PI / 2.6
  mic.position.set(-1.22, 0.36 + 1.7, ALTAR_Z + 4.9)
  music.add(mic)
  for (let k = 0; k < 3; k++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 6), steel)
    leg.position.set(-0.9 + Math.cos(k * 2.1) * 0.15, 0.36 + 0.08, ALTAR_Z + 4.9 + Math.sin(k * 2.1) * 0.15)
    leg.rotation.set(Math.sin(k * 2.1) * 1.1, 0, -Math.cos(k * 2.1) * 1.1)
    music.add(leg)
  }
  // A music stand with a page of music on it.
  const ms = box(0.5, 0.36, 0.02, matte('#141414'), 0.4, 0.36 + 1.1, ALTAR_Z + 5.4)
  ms.rotation.set(-0.5, -0.4, 0)
  music.add(ms)
  const page = box(0.42, 0.3, 0.005, matte('#efe7d6'), 0.4, 0.36 + 1.11, ALTAR_Z + 5.42)
  page.rotation.copy(ms.rotation)
  music.add(page)
  music.visible = false
  group.add(music)
  const guitarLight = new THREE.SpotLight('#ffd6a0', 18, 12, 0.45, 0.6, 1.2)
  guitarLight.position.set(-2, 6, ALTAR_Z + 7)
  guitarLight.target = gtr
  music.add(guitarLight)

  const fog = new THREE.Color('#2a1c13')
  return {
    group,
    fog,
    fogNear: 8,
    fogFar: 40,
    view(env, n, aspect, portrait) {
      if (env === 2) {
        // At the front, by the guitar; the windows above.
        const pos = new THREE.Vector3(-3.4 + n * 0.2, 1.3, ALTAR_Z + 8.0 - n * 0.45)
        return { pos, target: aim(pos, new THREE.Vector3(-1.55, 1.15, ALTAR_Z + 4.6), portrait ? 0 : 0.34, aspect, -0.05) }
      }
      // From the pews, at a child's height, looking up the aisle to the light.
      const pos = new THREE.Vector3(-0.5, 1.25, ALTAR_Z + L - 3 - n * 1.6)
      return { pos, target: aim(pos, new THREE.Vector3(0, 3.6, ALTAR_Z), portrait ? 0 : 0.3, aspect, 0.3) }
    },
    mood(env) {
      music.visible = env === 2
    },
    update(c: SetContext) {
      for (const u of glassU) u.value = c.time
      for (const b of beams) b.u.uTime.value = c.time
      motes.u.uTime.value = c.reduced ? 0 : c.time
      // Candles breathe; at "Music and faith" the light gathers with the sound.
      candle.intensity = 6 + Math.sin(c.time * 7.3) * 0.4 + Math.sin(c.time * 11.1) * 0.3
      guitarLight.intensity = 18 + c.rms * 20
    },
  }
}
