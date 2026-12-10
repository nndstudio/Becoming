import * as THREE from 'three'

export interface SetContext {
  time: number
  dt: number
  reduced: boolean
  /** Seconds since this environment began. */
  since: number
  /** Audio levels 0..1. */
  rms: number
  low: number
}

/** A designed set: one world of a chapter, staged and lit in code. */
export interface WorldSet {
  group: THREE.Group
  /** Fog and the colour behind everything. */
  fog: THREE.Color
  fogNear: number
  fogFar: number
  /** The camera for passage `n` (from 0) of an environment staged in this set. */
  view(env: number, n: number, aspect: number, portrait: boolean): { pos: THREE.Vector3; target: THREE.Vector3 }
  /** Bring the set into the state an environment asks (moods share a set). */
  mood(env: number): void
  update(c: SetContext): void
  /** Hold something to the camera after it is placed (footage that fills the frame). */
  follow?(camera: THREE.PerspectiveCamera, aspect: number): void
  /** How far the pointer sways the camera (world units); close-ups sway less. */
  parallax?: number
  /** Strings the visitor can play: swipe across them. */
  strings?: {
    count: number
    end(i: number, a: THREE.Vector3, b: THREE.Vector3): void
    pluck(i: number, at: number, velocity: number): void
  }
  /** The world is no longer shown (stop decoding video). */
  pause?(): void
}

const TAN = Math.tan(THREE.MathUtils.degToRad(16))
const UP = new THREE.Vector3(0, 1, 0)
/**
 * Aim so that `subject` sits at `ndcX` (-1 left, 1 right) on screen: the
 * words of a passage live on the left, so a set's subject sits right.
 */
export function aim(pos: THREE.Vector3, subject: THREE.Vector3, ndcX: number, aspect: number, lift = 0) {
  const dir = subject.clone().sub(pos)
  const dist = dir.length()
  const right = dir.clone().normalize().cross(UP).normalize()
  return subject.clone().addScaledVector(right, -ndcX * dist * TAN * aspect).add(new THREE.Vector3(0, lift * dist * TAN, 0))
}
