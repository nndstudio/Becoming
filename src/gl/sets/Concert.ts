/**
 * The first stage (V). A dark hall from inside the crowd: a stage waiting,
 * a microphone in a single white light, a guitar on its stand beside it, the
 * drum kit and amplifiers behind, coloured lights sweeping through haze and
 * answering the music. The performer is not shown — the visitor stands where
 * the audience stood. A designed set.
 */
import * as THREE from 'three'
import { beam, box, dust, guitar, instances, matte, patch, rng, type Beam } from './kit'
import { aim, type SetContext, type WorldSet } from './types'

const STAGE_Z = -11
const STAGE_H = 1.2

export function concert(): WorldSet {
  const group = new THREE.Group()
  const black = matte('#0b0a0c')
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), matte('#0d0c0e', { rough: 0.7 }))
  floor.rotation.x = -Math.PI / 2
  group.add(floor)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), black)
  back.position.set(0, 8, STAGE_Z - 4)
  group.add(back)
  const stageM = matte('#1c1a1e', { rough: 0.5 })
  group.add(box(16, STAGE_H, 7, stageM, 0, STAGE_H / 2, STAGE_Z))
  group.add(box(16, 0.08, 0.1, matte('#2a2830'), 0, STAGE_H, STAGE_Z + 3.5))
  const top = STAGE_H

  // Amplifiers, left and right, with their power lights.
  const cab = matte('#141316', { rough: 0.8 })
  const grille = matte('#24222a', { rough: 1 })
  const led = matte('#ff2a2a', { emissive: '#ff2a2a', glow: 3 })
  for (const x of [-4.6, 4.6]) {
    for (let k = 0; k < 2; k++) {
      group.add(box(1.5, 1.0, 0.8, cab, x, top + 0.5 + k * 1.02, STAGE_Z - 1.6))
      group.add(box(1.32, 0.86, 0.02, grille, x, top + 0.5 + k * 1.02, STAGE_Z - 1.19))
    }
    group.add(box(1.5, 0.5, 0.8, cab, x, top + 2.3, STAGE_Z - 1.6))
    group.add(box(0.06, 0.06, 0.02, led, x + 0.6, top + 2.4, STAGE_Z - 1.19))
  }

  // The drum kit.
  const shell = matte('#5a1220', { rough: 0.35, metal: 0.2 })
  const skin = matte('#d9d2c4')
  const brass = matte('#c9a24a', { rough: 0.3, metal: 0.8 })
  const kick = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.45, 28), [shell, skin, skin])
  kick.rotation.x = Math.PI / 2
  kick.position.set(0, top + 0.5, STAGE_Z - 2.2)
  group.add(kick)
  for (const [x, y, rr] of [[-0.45, 1.15, 0.22], [0.45, 1.15, 0.24], [0.9, 0.7, 0.3]] as const) {
    const tom = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.3, 24), [shell, skin, skin])
    tom.position.set(x, top + y, STAGE_Z - 2.3)
    tom.rotation.x = 0.4
    group.add(tom)
  }
  for (const [x, y] of [[-1.1, 1.6], [1.2, 1.75], [-0.9, 1.05]] as const) {
    const cym = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.015, 32), brass)
    cym.position.set(x, top + y, STAGE_Z - 2.4)
    cym.rotation.x = 0.25
    group.add(cym)
    group.add(box(0.02, y, 0.02, matte('#333'), x, top + y / 2, STAGE_Z - 2.4))
  }

  // Front of stage: the microphone in its light, the guitar beside it.
  const steel = matte('#202020', { metal: 0.7, rough: 0.35 })
  const MIC = new THREE.Vector3(0.6, top, STAGE_Z + 1.8)
  group.add(box(0.025, 1.55, 0.025, steel, MIC.x, top + 0.78, MIC.z))
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), matte('#8a8a8a', { metal: 0.9, rough: 0.3 }))
  micHead.position.set(MIC.x, top + 1.6, MIC.z + 0.05)
  group.add(micHead)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.03, 24), steel)
  base.position.set(MIC.x, top + 0.02, MIC.z)
  group.add(base)
  const gtr = guitar({ top: '#1b1b1e', side: '#0f0f10' })
  gtr.position.set(MIC.x + 1.3, top + 0.55, MIC.z - 0.4)
  gtr.rotation.set(-0.18, -0.35, 0, 'YXZ')
  group.add(gtr)
  // Monitors (wedges) at the lip of the stage.
  for (const x of [-1.6, 2.4]) {
    const w = box(0.9, 0.35, 0.5, cab, x, top + 0.18, STAGE_Z + 3.0)
    w.rotation.x = -0.4
    group.add(w)
  }

  // The rig: a truss of lights above the stage.
  const truss = matte('#2b2b30', { metal: 0.6, rough: 0.5 })
  group.add(box(15, 0.3, 0.3, truss, 0, 7.4, STAGE_Z + 1))
  group.add(box(15, 0.3, 0.3, truss, 0, 7.4, STAGE_Z - 2))
  const COLORS = ['#ff7a2a', '#e0207a', '#3a5bff', '#ffb43a', '#e0207a', '#ff7a2a']
  const cans: { beam: Beam; lens: THREE.MeshStandardMaterial; x: number; color: THREE.Color; phase: number }[] = []
  COLORS.forEach((c, i) => {
    const x = -6 + i * 2.4
    const lens = matte('#000', { emissive: c, glow: 2 })
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.45, 16), truss)
    can.position.set(x, 7.1, STAGE_Z + 1)
    group.add(can)
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.19, 16), lens)
    l.rotation.x = Math.PI / 2
    l.position.set(x, 6.87, STAGE_Z + 1)
    group.add(l)
    const b = beam(new THREE.Vector3(x, 6.85, STAGE_Z + 1), new THREE.Vector3(x * 0.6, 0.2, STAGE_Z + 8), 0.3, 3.2, c, 0.28)
    group.add(b.mesh)
    cans.push({ beam: b, lens, x, color: new THREE.Color(c), phase: i * 1.3 })
  })
  // The white light on the microphone.
  const spotFrom = new THREE.Vector3(MIC.x, 7.2, MIC.z - 0.4)
  const spotBeam = beam(spotFrom, new THREE.Vector3(MIC.x, top + 0.02, MIC.z), 0.25, 2.0, '#fff4e2', 0.35)
  group.add(spotBeam.mesh)
  const pool = patch(
    [-1, 1].flatMap((dz) => [-1, 1].map((dx) => new THREE.Vector3(MIC.x + dx * 1.1, top + 0.01, MIC.z + dz * 1.1))),
    '#fff1dc',
    0.4,
  )
  group.add(pool.mesh)
  const spot = new THREE.SpotLight('#fff3e0', 120, 14, 0.25, 0.5, 1.2)
  spot.position.copy(spotFrom)
  spot.target.position.copy(MIC)
  group.add(spot, spot.target)
  const wash = new THREE.SpotLight('#ff5a8a', 60, 20, 0.7, 0.8, 1.2)
  wash.position.set(0, 7, STAGE_Z + 6)
  wash.target.position.set(0, top, STAGE_Z - 1)
  group.add(wash, wash.target)
  group.add(new THREE.HemisphereLight('#3a2a48', '#050406', 0.3))

  // Haze, lit by the beams.
  const haze = dust(1600, new THREE.Vector3(18, 8, 14), new THREE.Vector3(0, 4, STAGE_Z + 4), '#ffe8f0', 33, 120)
  haze.u.uAmbient.value = 0.02
  group.add(haze.points)

  // The crowd, between the visitor and the stage: silhouettes, some hands up.
  const cr = rng(77)
  const people: { x: number; z: number; h: number; seed: number; hands: boolean }[] = []
  for (let z = STAGE_Z + 4.6; z < STAGE_Z + 15; z += 0.75) {
    for (let x = -8; x <= 8; x += 0.7) {
      if (Math.abs(x + 0.4) < 0.6 && z > STAGE_Z + 11) continue // a gap the camera looks through
      people.push({ x: x + (cr() - 0.5) * 0.4, z: z + (cr() - 0.5) * 0.3, h: 1.6 + cr() * 0.25, seed: cr() * 10, hands: cr() < 0.18 })
    }
  }
  const sil = matte('#060507', { rough: 1 })
  const bodies = instances(new THREE.CapsuleGeometry(0.22, 0.9, 4, 8), sil, people.map(() => new THREE.Matrix4()))
  const heads = instances(new THREE.SphereGeometry(0.13, 10, 8), sil, people.map(() => new THREE.Matrix4()))
  const handsUp = people.filter((p) => p.hands)
  const arms = instances(new THREE.CapsuleGeometry(0.032, 0.56, 4, 6), sil, handsUp.map(() => new THREE.Matrix4()))
  group.add(bodies, heads, arms)
  const m4 = new THREE.Matrix4()

  const fog = new THREE.Color('#0a080c')
  return {
    group,
    fog,
    fogNear: 12,
    fogFar: 42,
    view(_env, n, aspect, portrait) {
      // Through the crowd towards the light, a passage at a time.
      const pos = new THREE.Vector3(-0.5 + n * 0.1, 1.95, STAGE_Z + 15.5 - n * 1.3)
      return { pos, target: aim(pos, MIC.clone().add(new THREE.Vector3(0, 1.4, 0)), portrait ? 0 : 0.3, aspect, 0.1) }
    },
    mood() {},
    update(c: SetContext) {
      const t = c.reduced ? 4 : c.time
      const energy = 0.55 + c.rms * 1.4 + c.low * 0.6
      cans.forEach((k) => {
        const sweep = Math.sin(t * 0.45 + k.phase) * 4
        k.beam.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(k.x - (k.x * 0.6 + sweep), 6.65, -7 - Math.cos(t * 0.3 + k.phase) * 2).normalize())
        k.beam.mesh.position.set(k.x * 0.6 + sweep, 0.2, STAGE_Z + 8 + Math.cos(t * 0.3 + k.phase) * 2)
        k.beam.u.uTime.value = t
        k.beam.u.uOpacity.value = 0.16 * energy * (0.7 + 0.3 * Math.sin(t * 2 + k.phase))
        k.lens.emissiveIntensity = 1.5 + energy * 2
      })
      spotBeam.u.uTime.value = t
      haze.u.uTime.value = t
      wash.intensity = 40 + energy * 40
      // Haze lit by four of the beams.
      for (let i = 0; i < 4; i++) {
        const b = cans[i + 1].beam.mesh
        const from = new THREE.Vector3(0, 6.65, 0).applyQuaternion(b.quaternion).add(b.position)
        haze.light(i, from, b.position, 1.6, 0.8)
      }
      // The crowd sways; raised hands move with the music.
      let a = 0
      people.forEach((p, i) => {
        const sway = c.reduced ? 0 : Math.sin(t * 1.6 + p.seed) * 0.06 * (0.6 + energy * 0.6)
        const bob = c.reduced ? 0 : Math.abs(Math.sin(t * 2.2 + p.seed)) * 0.04 * energy
        m4.compose(new THREE.Vector3(p.x + sway, p.h - 0.85 + bob, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, sway)), new THREE.Vector3(1, (p.h - 0.1) / 1.6, 1))
        bodies.setMatrixAt(i, m4)
        m4.compose(new THREE.Vector3(p.x + sway * 1.6, p.h + 0.08 + bob, p.z), new THREE.Quaternion(), new THREE.Vector3(1, 1.15, 1))
        heads.setMatrixAt(i, m4)
        if (p.hands) {
          const lift = c.reduced ? 0 : Math.sin(t * 1.1 + p.seed) * 0.25
          m4.compose(new THREE.Vector3(p.x + 0.22 + sway * 2, p.h + 0.4 + bob, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.25 + lift)), new THREE.Vector3(1, 1, 1))
          arms.setMatrixAt(a++, m4)
        }
      })
      bodies.instanceMatrix.needsUpdate = true
      heads.instanceMatrix.needsUpdate = true
      arms.instanceMatrix.needsUpdate = true
    },
  }
}
