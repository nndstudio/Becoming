/**
 * Chapter V — The Breaking: the eight environments around the artist's
 * works, designed in code (the treatment, 2026-12-10). Symbolic, never
 * documentary: no real treatment room, no anatomy, no footage. One shader
 * draws the world behind the work hung in each scene; a new scene comes in
 * through an organic ink edge. Every environment moves on its own clock,
 * independent of scrolling; reduced motion holds it still.
 *
 *   0 The life before        nightfall over the desert: a storm moving in, the
 *                            last ember on the horizon, the mesas black against
 *                            it, light swelling softly in the cloud; it slows and
 *                            darkens as the passages go on
 *   1 The treatment          a quiet, cold room: overhead light, a translucent
 *                            line with liquid moving through it, reflections;
 *                            at the end the line becomes fine branching threads
 *   2 The body unfamiliar    black and crimson pigment; branching threads with
 *                            irregular pulses, separating into fragments and
 *                            only partly finding each other again
 *   3 The invisible battle   a large still hall: columns, long shadows moving,
 *                            silhouettes passing in the distance
 *   4 The weight             fragments descending, pigment gathering, the light
 *                            closing in; at the end almost nothing moves
 *   5 The quiet presence     warm light from above, slowly, motes in it
 *   6 Learning to stand      night going to dawn over the mesas; long shadows
 *                            retreating, darkness lingering at the edges
 *   7 What remains           warm dusk; shards that never quite settle, embers
 */
import * as THREE from 'three'

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }
`

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime, uAspect, uA, uB, uMix, uAt, uSince, uLevel, uPortrait;
uniform vec2 uArt; // where the work hangs (screen uv): the light gathers there
uniform vec2 uPointer;

float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
// Branching threads: where the warped noise crosses one half.
float threads(vec2 p, float t, float w) {
  vec2 q = p + vec2(fbm(p * 1.3 + t * 0.05), fbm(p * 1.3 - t * 0.04 + 9.0)) * 1.4;
  float n = fbm(q * 2.2);
  return 1.0 - smoothstep(0.0, w, abs(n - 0.5));
}
float sdFigure(vec2 p) {
  // A standing silhouette (head, shoulders, body), about 1 unit tall, feet at 0.
  float head = length(p - vec2(0.0, 0.88)) - 0.075;
  vec2 b = p - vec2(0.0, 0.45); b.x /= mix(1.0, 0.55, clamp((0.75 - p.y) / 0.75, 0.0, 1.0));
  float body = length(max(abs(b) - vec2(0.13, 0.33), 0.0)) - 0.04;
  return min(head, body);
}
float mesas(float x, float seed) { return 0.18 + 0.12 * smoothstep(0.35, 0.65, vnoise(vec2(x * 2.0 + seed, seed))) + 0.03 * fbm(vec2(x * 9.0, seed)); }

vec3 world(float id, vec2 uv, vec2 q, float t, float at) {
  vec3 c = vec3(0.0);
  float sky = uv.y;
  if (id < 0.5) {
    // 0 — the life before, as it ends (the artist, 2026-12-11: "dark / black with some imagery
    // behind it that reflects the emotion"): nightfall over the desert, a storm moving in, the
    // last ember of the day on the horizon, the mesas black against it, and light swelling
    // softly inside the cloud far away (slow swells, never a flash). Slows and darkens as it goes.
    float pace = mix(1.0, 0.35, at);
    c = mix(vec3(0.035, 0.018, 0.016), vec3(0.004, 0.004, 0.007), smoothstep(0.1, 0.6, sky));
    c += vec3(0.6, 0.15, 0.05) * exp(-abs(sky - 0.2) * 34.0) * (0.36 - at * 0.24);
    float cl = fbm(vec2(q.x * 1.1 - t * 0.011 * pace, q.y * 2.2 + t * 0.003) + 3.0);
    float body = smoothstep(0.4, 0.74, cl) * smoothstep(0.24, 0.66, sky);
    c = mix(c, vec3(0.018, 0.018, 0.024), body * 0.92);
    // Cloud edges catch the ember from below.
    float edge = smoothstep(0.52, 0.6, cl) * (1.0 - smoothstep(0.6, 0.72, cl));
    c += vec3(0.42, 0.12, 0.05) * edge * smoothstep(0.5, 0.24, sky) * 0.16 * (1.0 - at * 0.6);
    float swell = pow(max(0.0, sin(t * 0.19) * sin(t * 0.11 + 1.7)), 6.0);
    vec2 lp = vec2(0.45 * uAspect * sin(floor(t * 0.19 / 3.14159) * 2.4), 0.14);
    c += vec3(0.42, 0.48, 0.62) * 0.2 * swell * exp(-length((q - lp) * vec2(0.8, 1.6)) * 2.5) * (0.3 + body);
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float x = q.x + t * 0.004 * pace * (fk + 1.0) + fk * 3.7;
      float hgt = mesas(x * (1.0 + fk * 0.6), fk * 7.0) * (1.0 - fk * 0.25);
      vec3 rock = vec3(0.01, 0.009, 0.011) + vec3(0.05, 0.016, 0.008) * (1.0 - fk / 2.0) * (1.0 - at * 0.7);
      float rim = smoothstep(0.012, 0.0, abs(sky - hgt * (0.9 - fk * 0.1))) * (1.0 - fk * 0.4);
      c = mix(c, rock, smoothstep(0.004, 0.0, sky - hgt * (0.9 - fk * 0.1)));
      c += vec3(0.5, 0.16, 0.06) * rim * 0.12 * (1.0 - at * 0.6);
    }
  } else if (id < 1.5) {
    // 1 — the treatment: a quiet cold room, an overhead light, a translucent line with liquid moving through it.
    c = mix(vec3(0.02, 0.035, 0.045), vec3(0.09, 0.12, 0.14), smoothstep(0.0, 1.0, sky));
    vec2 lp = vec2(0.1 * sin(t * 0.03), 0.62);
    c += vec3(0.55, 0.7, 0.75) * 0.22 * exp(-pow(length((q - lp) * vec2(0.6, 2.4)), 2.0) * 3.0);
    // Reflections on a polished floor.
    float fl = smoothstep(0.32, 0.0, sky);
    c += fl * vec3(0.3, 0.4, 0.45) * 0.08 * (0.5 + 0.5 * sin(q.x * 14.0 + fbm(q * 3.0 + t * 0.05) * 6.0));
    // The line, hanging from above, gently curved.
    float lx = -0.25 * uAspect + 0.04 * sin(q.y * 2.6 + t * 0.15);
    float d = abs(q.x - lx);
    float tube = smoothstep(0.012, 0.0, d) * smoothstep(-0.4, 0.4, q.y);
    float drops = smoothstep(0.75, 1.0, sin((q.y * 9.0 + t * 0.35) * 6.2831 * 0.25)) * smoothstep(0.006, 0.0, d);
    c += vec3(0.6, 0.78, 0.82) * (tube * 0.18 + drops * 0.55) * smoothstep(-0.5, 0.2, q.y);
    // Near the end the line becomes fine threads: the nerves.
    c += vec3(0.75, 0.25, 0.22) * threads(q * 1.6, t, 0.02) * smoothstep(0.55, 1.0, at) * 0.35;
  } else if (id < 2.5) {
    // 2 — the body unfamiliar: crimson pigment, branching threads with irregular pulses, separating.
    float sep = sin(3.14159 * clamp(at, 0.0, 1.0)) * 0.05 + 0.015 * at;
    vec2 cell = floor(q * 4.0 + vec2(fbm(q * 1.7), fbm(q * 1.7 + 5.2)) * 1.6);
    vec2 off = (vec2(h21(cell), h21(cell + 3.1)) - 0.5) * sep;
    vec2 p = q + off;
    float pig = fbm(p * 1.6 + vec2(t * 0.02, -t * 0.015));
    c = mix(vec3(0.0), vec3(0.32, 0.02, 0.03), smoothstep(0.45, 0.85, pig));
    float th = threads(p * 1.2, t, 0.03);
    float pulse = pow(0.5 + 0.5 * sin(length(p) * 18.0 - t * 2.4 + fbm(p * 4.0) * 9.0), 6.0);
    c += vec3(0.85, 0.2, 0.15) * th * (0.12 + 0.6 * pulse);
  } else if (id < 3.5) {
    // 3 — the invisible battle: a large still hall; long shadows travel; the world passes in the distance.
    c = mix(vec3(0.05, 0.055, 0.065), vec3(0.17, 0.17, 0.18), smoothstep(0.0, 0.9, sky));
    float floorY = 0.3;
    float col = smoothstep(0.42, 0.5, abs(fract(q.x * 1.6 + 0.25) - 0.5) * 2.0);
    c = mix(c, c * 0.45, col * step(floorY, sky));
    float shadow = smoothstep(0.45, 0.55, fract(q.x * 0.8 + q.y * 1.2 - t * 0.01));
    c *= mix(1.0, 0.6, shadow * (1.0 - step(floorY, sky)) );
    c *= mix(1.0, 0.78, shadow * step(floorY, sky) * 0.6);
    // Passers-by, small and far, each at their own pace.
    for (int k = 0; k < 6; k++) {
      float fk = float(k);
      float sp = 0.02 + 0.02 * h21(vec2(fk, 1.0));
      float dir = h21(vec2(fk, 2.0)) > 0.5 ? 1.0 : -1.0;
      float x = mod(dir * t * sp + h21(vec2(fk, 3.0)) * 4.0, 4.0) - 2.0;
      float s = 0.2 + 0.12 * h21(vec2(fk, 4.0));
      vec2 fp = (q - vec2(x * uAspect * 0.5, floorY - 0.5)) / s;
      fp.x += 0.02 * sin(t * 6.0 + fk);
      c = mix(c, vec3(0.02), smoothstep(0.02, 0.0, sdFigure(fp)) * 0.65);
    }
  } else if (id < 4.5) {
    // 4 — the weight: fragments descending, pigment gathering below, the light closing in.
    float slow = 1.0 - smoothstep(0.7, 1.0, at) * 0.9;
    c = vec3(0.025, 0.02, 0.02);
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      vec2 p = q * (2.0 + fk * 1.5);
      p.y += t * (0.03 + fk * 0.02) * slow;
      vec2 id2 = floor(p);
      vec2 f = fract(p) - 0.5;
      float r = h21(id2 + fk * 11.0);
      vec2 size = vec2(0.12 + 0.25 * r, 0.05 + 0.18 * h21(id2 + 5.0));
      float shard = step(0.55, r) * smoothstep(0.02, 0.0, max(abs(f.x) - size.x, abs(f.y) - size.y));
      c = mix(c, mix(vec3(0.3, 0.06, 0.05), vec3(0.35, 0.25, 0.15), h21(id2 + 2.0)) * (0.5 - fk * 0.12), shard * 0.8);
    }
    float pile = fbm(vec2(q.x * 2.0, t * 0.02 * slow)) * 0.3 + at * 0.35;
    c = mix(c, vec3(0.16, 0.03, 0.03), smoothstep(pile, pile - 0.15, sky) * 0.7);
    c *= mix(1.0, 0.25, at) + 0.0;
  } else if (id < 5.5) {
    // 5 — the quiet presence: warm light from above, coming slowly out of the dark.
    float come = smoothstep(0.0, 9.0, uSince) * 0.75 + 0.25 * at;
    vec2 src = vec2(uArt.x * uAspect - 0.5 * uAspect, 0.9);
    vec2 d = q - (src - vec2(0.0, 0.5));
    float ang = atan(d.x, -d.y);
    float rays = pow(fbm(vec2(ang * 6.0, t * 0.03)), 2.0) * smoothstep(1.6, 0.0, length(d));
    c = vec3(0.012, 0.009, 0.006) + vec3(1.0, 0.78, 0.45) * rays * 0.55 * come;
    c += vec3(1.0, 0.7, 0.35) * 0.12 * exp(-length(d * vec2(0.8, 1.2)) * 1.6) * come;
    float motes = step(0.996, h21(floor((q + vec2(0.0, t * 0.01)) * 160.0))) * smoothstep(1.4, 0.0, length(d));
    c += vec3(1.0, 0.85, 0.6) * motes * come * 0.8;
  } else if (id < 6.5) {
    // 6 — learning to stand: night going to dawn; shadows retreat, darkness lingers at the edges.
    float dawn = 0.15 + 0.85 * at;
    vec3 top = mix(vec3(0.02, 0.04, 0.1), vec3(0.2, 0.28, 0.45), dawn);
    vec3 low = mix(vec3(0.05, 0.06, 0.12), vec3(0.95, 0.6, 0.45), dawn);
    c = mix(low, top, smoothstep(0.15, 0.9, sky));
    float stars = step(0.997, h21(floor(q * 220.0))) * (1.0 - dawn) * smoothstep(0.4, 0.9, sky);
    c += stars * 0.7;
    float cl = fbm(vec2(q.x * 1.2 - t * 0.008, q.y * 3.0) + 7.0);
    c = mix(c, mix(vec3(0.3, 0.3, 0.4), vec3(1.0, 0.75, 0.65), dawn), smoothstep(0.55, 0.8, cl) * 0.45 * smoothstep(0.3, 0.8, sky));
    for (int k = 0; k < 2; k++) {
      float fk = float(k);
      float x = q.x + t * 0.003 * (fk + 1.0) + fk * 5.0;
      float hgt = mesas(x * (1.2 + fk * 0.5), 20.0 + fk * 7.0) * (1.0 - fk * 0.3);
      vec3 rock = mix(vec3(0.03, 0.03, 0.06), vec3(0.4, 0.18, 0.14) * (1.0 - fk * 0.3), dawn * 0.8);
      c = mix(c, rock, smoothstep(0.004, 0.0, sky - hgt * 0.95));
    }
    // Long shadows across the ground, retreating as the light comes.
    float sh = smoothstep(0.5, 0.55, fract(q.x * 1.3 - q.y * 3.0 + at * 0.8));
    c *= 1.0 - sh * smoothstep(0.18, 0.0, sky) * (1.0 - at) * 0.6;
    // Darkness lingers at the edges.
    c *= mix(0.5, 1.0, smoothstep(1.2, 0.3, length(q * vec2(0.7, 1.0))));
  } else {
    // 7 — what remains: warm dusk; shards that never quite settle; embers rising.
    c = mix(vec3(0.06, 0.03, 0.03), vec3(0.22, 0.12, 0.08), smoothstep(0.0, 1.0, sky));
    c += vec3(0.9, 0.55, 0.3) * 0.2 * exp(-length((uv - uArt) * vec2(uAspect, 1.0)) * 2.2);
    for (int k = 0; k < 2; k++) {
      float fk = float(k);
      vec2 p = q * (3.0 + fk * 2.0) + vec2(sin(t * 0.05 + fk) * 0.3, t * 0.015);
      vec2 id2 = floor(p);
      vec2 f = fract(p) - 0.5;
      float r = h21(id2 + fk * 7.0);
      f = mat2(cos(r * 6.0 + t * 0.02), -sin(r * 6.0 + t * 0.02), sin(r * 6.0 + t * 0.02), cos(r * 6.0 + t * 0.02)) * f;
      float shard = step(0.8, r) * smoothstep(0.02, 0.0, max(abs(f.x) - 0.12 * r, abs(f.y) - 0.05));
      c = mix(c, vec3(0.5, 0.32, 0.2) * (0.7 - fk * 0.25), shard * 0.6);
    }
    float emb = step(0.994, h21(floor((q + vec2(0.0, -t * 0.03)) * 120.0)));
    c += vec3(1.0, 0.55, 0.2) * emb * 0.9;
  }
  return c;
}

void main() {
  vec2 uv = vUv;
  vec2 q = (uv - 0.5) * vec2(uAspect, 1.0);
  float t = uTime;
  vec3 b = world(uB, uv, q, t, uAt);
  vec3 col = b;
  if (uMix < 0.999) {
    vec3 a = world(uA, uv, q, t, 1.0);
    // An organic ink edge between scenes.
    float n = fbm(q * 2.4 + 3.0) * 0.6 + (1.0 - uv.y) * 0.25 + 0.15 * uv.x;
    float m = smoothstep(n - 0.08, n + 0.08, uMix * 1.25 - 0.1);
    col = mix(a, b, m);
  }
  // The words' side is kept quieter: the left on wide screens, the lower part on tall ones.
  float side = uPortrait > 0.5 ? smoothstep(0.62, 0.2, uv.y) : smoothstep(0.62, 0.0, uv.x);
  col *= 1.0 - side * 0.55;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

export function breakingWorld() {
  const u = {
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uA: { value: 0 },
    uB: { value: 0 },
    uMix: { value: 1 },
    uAt: { value: 0 },
    uSince: { value: 0 },
    uLevel: { value: 0 },
    uPortrait: { value: 0 },
    uArt: { value: new THREE.Vector2(0.7, 0.5) },
    uPointer: { value: new THREE.Vector2() },
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: u, depthTest: false, depthWrite: false }))
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  return { mesh, u }
}

/** An ink veil over a work while it comes and goes: it opens from the work's own dark edges, or in fragments. */
const veilFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uOpen, uShards, uTime;
uniform vec3 uColor;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
void main() {
  // Ink: opens from the centre outwards along a pigment edge.
  float n = fbm(vUv * 4.0 + 2.0) * 0.55 + length(vUv - 0.5) * 0.8;
  // Fragments: irregular cells, each finding its place at its own moment.
  vec2 cell = floor(vUv * vec2(6.0, 8.0) + vec2(fbm(vUv * 3.0) * 1.5));
  float f = h21(cell) * 0.85 + 0.1;
  float edge = mix(n, f, uShards);
  float shown = smoothstep(edge - 0.06, edge + 0.06, uOpen * 1.25 - 0.1);
  gl_FragColor = vec4(uColor, 1.0 - shown);
  #include <colorspace_fragment>
}
`
export function workVeil() {
  const u = { uOpen: { value: 0 }, uShards: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color('#050506') } }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({ vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: veilFragment, uniforms: u, transparent: true, depthTest: false, depthWrite: false }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 40
  return { mesh, u }
}
