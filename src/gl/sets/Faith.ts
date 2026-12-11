/**
 * IV — I believe: the world of light around the artist's faith works,
 * designed in code (the artist, 2026-12-11: "more visuals into the stories
 * … more emotion"). Symbolic, never a depiction of a real place. It is the
 * room for the chapter's title and for each section's card; the works then
 * cover it (scenes/Faith.tsx). Each scene moves on its own clock; reduced
 * motion holds it still. Light, always from above, into darkness:
 *
 *   0 I believe            a column of light descending into the dark, motes in it
 *   1 The Foundation       warm light, and six strings of light (guitar at six)
 *   2 Why I Believe        a cross of light, its arms reaching as the scene goes on
 *   3 Grace                light falling softly, like snow, rose and gold
 *   4 Heaven seems silent  a cold blue night, one faint ray that comes and goes
 *   5 Strength in weakness wings of light opening
 *   6 God sees the heart   a warm heart of light, beating slowly
 *   7 Forgiveness          embers released, rising and fading
 *   8 Worship              pigment turning into light
 *   9 Eternity             a horizon of endless dawn
 *  10 Nothing can separate unbroken rings of light
 *  11 The declaration      the sun rising, light everywhere
 */
import * as THREE from 'three'
import type { ToldWorld } from '../scenes/told'

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }
`

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime, uAspect, uA, uB, uMix, uAt, uSince, uLevel, uPortrait;
uniform vec2 uArt; // where the light gathers (screen uv), away from the words

float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }

// Rays from a source above the frame, fanning down.
float rays(vec2 q, vec2 src, float t, float spread, float count) {
  vec2 d = q - src;
  float a = atan(d.x, -d.y) / spread;
  float r = fbm(vec2(a * count, t * 0.05)) * 1.6 - 0.35;
  r *= smoothstep(1.0, 0.0, abs(a));
  return max(r, 0.0) * smoothstep(2.2, 0.1, length(d));
}
// Motes drifting in the light (dir: their slow fall or rise).
float motes(vec2 q, float t, vec2 dir, float density) {
  float m = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 p = q * (14.0 + fi * 9.0) + dir * t * (0.6 + fi * 0.3) + fi * 13.0;
    vec2 id = floor(p);
    vec2 f = fract(p) - 0.5;
    float h = h21(id);
    vec2 o = vec2(h21(id + 3.1), h21(id + 7.7)) - 0.5;
    m += step(1.0 - density, h) * smoothstep(0.08, 0.0, length(f - o * 0.6)) * (0.5 + 0.5 * sin(t * 1.3 + h * 40.0));
  }
  return m;
}

vec3 world(float id, vec2 uv, vec2 q, float t, float at) {
  vec3 c = vec3(0.006, 0.005, 0.004);
  vec2 src = vec2((uArt.x - 0.5) * uAspect, 0.75);
  float lv = uLevel;
  if (id < 0.5) {
    // 0 — a column of light descending into the dark.
    float col = exp(-pow((q.x - src.x) * 3.2, 2.0)) * smoothstep(-0.6, 0.5, q.y);
    c += vec3(1.0, 0.78, 0.45) * (rays(q, src, t, 0.5, 7.0) * 0.5 + col * 0.35) * (0.7 + 0.3 * smoothstep(0.0, 8.0, uSince));
    c += vec3(1.0, 0.85, 0.6) * motes(q, t, vec2(0.0, 0.08), 0.06) * (col + 0.15) * 0.8;
  } else if (id < 1.5) {
    // 1 — warm light, six strings of light in it, trembling with the music.
    c += vec3(1.0, 0.72, 0.4) * rays(q, src, t, 0.7, 5.0) * 0.4;
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float x = src.x - 0.25 + fi * 0.1;
      float w = sin(q.y * 9.0 - t * (2.0 + fi * 0.4)) * (0.002 + lv * 0.012) * (1.0 + fi * 0.2);
      float s = exp(-abs(q.x - x - w) * 900.0) * smoothstep(-0.5, 0.2, q.y) * smoothstep(0.5, 0.1, q.y);
      c += vec3(1.0, 0.84, 0.55) * s * (0.45 + 0.4 * at);
    }
    c += vec3(1.0, 0.85, 0.6) * motes(q, t, vec2(0.0, 0.05), 0.04) * 0.5;
  } else if (id < 2.5) {
    // 2 — a cross of light; its arms reach out as the scene goes on.
    vec2 p = q - vec2(src.x, 0.08);
    float v = exp(-abs(p.x) * 70.0) * smoothstep(-0.55, -0.1, p.y) * smoothstep(0.62, 0.25, p.y);
    float reach = 0.12 + 0.16 * at;
    float h = exp(-abs(p.y - 0.12) * 70.0) * smoothstep(reach, reach * 0.5, abs(p.x));
    float halo = exp(-length(p - vec2(0.0, 0.12)) * 5.0);
    c += vec3(1.0, 0.82, 0.5) * ((v + h) * 1.1 + halo * 0.25 + rays(q, src, t, 0.6, 6.0) * 0.2);
  } else if (id < 3.5) {
    // 3 — grace: light falling softly, like snow, rose and gold.
    c += mix(vec3(1.0, 0.62, 0.55), vec3(1.0, 0.8, 0.5), uv.x) * rays(q, src, t, 0.9, 4.0) * 0.3;
    c += vec3(1.0, 0.82, 0.7) * motes(q, t, vec2(0.02, 0.12), 0.12) * 0.9;
  } else if (id < 4.5) {
    // 4 — heaven seems silent: a cold blue night, one faint ray that comes and goes.
    c = mix(vec3(0.004, 0.006, 0.012), vec3(0.012, 0.02, 0.04), uv.y);
    float come = 0.4 + 0.6 * smoothstep(0.2, 0.9, vnoise(vec2(t * 0.12, 3.0)));
    c += vec3(0.55, 0.65, 0.9) * rays(q, src, t * 0.5, 0.18, 3.0) * 0.35 * come;
    // Fine rain, barely there.
    vec2 rp = vec2(q.x * 420.0, q.y * 14.0 + t * 5.0);
    float rain = step(0.985, h21(floor(rp))) * smoothstep(0.5, 0.0, abs(fract(rp.x) - 0.5)) * smoothstep(0.0, 0.6, fract(rp.y));
    c += vec3(0.5, 0.6, 0.8) * rain * 0.045;
  } else if (id < 5.5) {
    // 5 — strength within weakness: wings of light opening.
    vec2 p = q - vec2(src.x, -0.05);
    float open = 0.35 + 0.5 * at;
    float wing = 0.0;
    for (int i = 0; i < 14; i++) {
      float fi = float(i) / 13.0;
      float a = mix(0.25, 1.35, fi) * open + 0.1;
      for (int s = 0; s < 2; s++) {
        float sg = s == 0 ? -1.0 : 1.0;
        vec2 dir = vec2(sin(a) * sg, cos(a));
        float along = dot(p, dir);
        float off = abs(dot(p, vec2(dir.y, -dir.x)));
        wing += exp(-off * 260.0) * smoothstep(0.0, 0.05, along) * smoothstep(0.55 - fi * 0.15, 0.1, along) * (0.6 + 0.4 * sin(t * 0.8 + fi * 6.0));
      }
    }
    c += vec3(1.0, 0.86, 0.66) * wing * 0.55 + vec3(1.0, 0.8, 0.5) * exp(-length(p) * 6.0) * 0.25;
  } else if (id < 6.5) {
    // 6 — God sees the heart: a warm heart of light, beating slowly.
    vec2 p = (q - vec2(src.x, 0.02)) * 3.2;
    p.y += 0.12;
    float beat = 1.0 + 0.06 * pow(max(sin(t * 2.2), 0.0), 8.0) + 0.04 * pow(max(sin(t * 2.2 - 0.6), 0.0), 8.0);
    p /= beat;
    float a = atan(p.x, p.y) / 3.14159;
    float r = length(p);
    float hd = (13.0 * abs(a) - 22.0 * a * a + 10.0 * abs(a) * a * a) / (6.0 - 5.0 * abs(a));
    float edge = r - hd * 0.18;
    c += vec3(1.0, 0.35, 0.22) * exp(-abs(edge) * 40.0) * 0.9 + vec3(1.0, 0.6, 0.35) * exp(-max(edge, 0.0) * 6.0) * 0.18;
    c += vec3(1.0, 0.78, 0.5) * rays(q, src, t, 0.8, 5.0) * 0.15;
  } else if (id < 7.5) {
    // 7 — forgiveness: embers released, rising and fading.
    c += vec3(1.0, 0.6, 0.3) * rays(q, src, t, 0.7, 4.0) * 0.12;
    c += vec3(1.0, 0.55, 0.22) * motes(q, t, vec2(0.0, -0.1), 0.1) * smoothstep(0.6, -0.4, q.y) * 1.1;
  } else if (id < 8.5) {
    // 8 — worship: pigment turning into light.
    vec2 w = q * 1.4 + vec2(fbm(q * 1.2 + t * 0.04), fbm(q * 1.2 - t * 0.03 + 5.0)) * 1.5;
    float n = fbm(w + t * 0.02);
    vec3 pig = mix(vec3(0.6, 0.05, 0.25), vec3(1.0, 0.7, 0.3), smoothstep(0.35, 0.7, n));
    c += pig * smoothstep(0.45, 0.75, n) * 0.35 * (0.6 + 0.4 * at) + vec3(1.0, 0.85, 0.6) * rays(q, src, t, 0.6, 6.0) * 0.25;
  } else if (id < 9.5) {
    // 9 — eternity: a horizon of endless dawn.
    float hz = -0.18;
    float d = q.y - hz;
    c += mix(vec3(1.0, 0.55, 0.3), vec3(1.0, 0.85, 0.6), smoothstep(0.0, 0.3, d)) * exp(-abs(d) * (d > 0.0 ? 6.0 : 30.0)) * (0.35 + 0.25 * at);
    c += vec3(1.0, 0.9, 0.7) * exp(-abs(d) * 500.0) * 0.8;
    c += vec3(1.0, 0.8, 0.55) * rays(q, vec2(src.x, hz), t, 1.3, 8.0) * smoothstep(hz, hz + 0.1, q.y) * 0.25;
  } else if (id < 10.5) {
    // 10 — nothing can separate: unbroken rings of light.
    vec2 p = q - vec2(src.x, 0.0);
    float r = length(p);
    float rings = 0.0;
    for (int i = 1; i < 6; i++) {
      float fi = float(i);
      rings += exp(-abs(r - fi * 0.085 - fract(t * 0.02) * 0.085) * 300.0) * (1.0 - fi * 0.14);
    }
    c += vec3(1.0, 0.82, 0.5) * rings * 0.6 + vec3(1.0, 0.78, 0.45) * exp(-r * 7.0) * 0.3;
  } else {
    // 11 — the declaration: the sun rising, light everywhere.
    float rise = 0.3 + 0.7 * smoothstep(0.0, 1.0, at);
    vec2 s = vec2(src.x, -0.35 + 0.25 * rise);
    c += vec3(1.0, 0.8, 0.45) * rays(q, s, t, 1.4, 10.0) * 0.45 * rise;
    c += vec3(1.0, 0.88, 0.65) * exp(-length(q - s) * 3.5) * 0.6 * rise;
    c += vec3(1.0, 0.9, 0.7) * motes(q, t, vec2(0.0, -0.04), 0.06) * 0.6;
  }
  return c;
}

void main() {
  vec2 uv = vUv;
  vec2 q = (uv - 0.5) * vec2(uAspect, 1.0);
  float t = uTime;
  // Each scene builds over the card's own seconds (it is seen only while the card is up).
  vec3 col = world(uB, uv, q, t, smoothstep(0.0, 6.0, uSince));
  if (uMix < 0.999) {
    vec3 a = world(uA, uv, q, t, 1.0);
    // Light coming in from above between scenes.
    float n = fbm(q * 2.4 + 3.0) * 0.6 + uv.y * 0.3 + 0.1 * uv.x;
    float m = smoothstep(n - 0.08, n + 0.08, uMix * 1.3 - 0.1);
    col = mix(a, col, m);
  }
  // The words' side is kept quieter: the left on wide screens, the lower part on tall ones.
  float side = uPortrait > 0.5 ? smoothstep(0.62, 0.2, uv.y) : smoothstep(0.62, 0.0, uv.x);
  col *= 1.0 - side * 0.6;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

export function faithWorld(): ToldWorld {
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
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: u, depthTest: false, depthWrite: false }))
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  return { mesh, u }
}
