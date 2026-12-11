/**
 * Chapter III — Beyond the Interface: the seven environments of his life in
 * design, built in code (the artist's treatment, 2026-12-11). Conceptual
 * throughout: no employer's or government's design files, no screenshots,
 * no brand imagery. One shader draws the world; a new scene comes in through
 * an organic ink edge; every world moves on its own clock, and reduced motion
 * holds it still.
 *
 *   0 Three creative languages  strings (left), living pigment (middle),
 *                               architectural grid (right), drawing together
 *                               as the passages go on
 *   1 The automotive years      a dark studio floor, a horizon of light,
 *                               long precise light streaks and their reflections
 *   2 Culture and expression    bold fields of colour, diagonals, halftone,
 *                               the precision dissolving into expression
 *   3 Designing for humanity    quieter: soft light, a calm baseline grid,
 *                               a slow breathing focus ring
 *   4 The invisible architecture  a corridor of the grid travelled through;
 *                               tokens suspended in darkness settle into its cells
 *   5 The convergence           grid lines become strings, strings become a
 *                               waveform, the waveform becomes ink and pigment
 *   6 Beyond the interface      a dimensional floor of light under the gateway,
 *                               answering the pointer
 */
import * as THREE from 'three'

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }
`

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime, uAspect, uA, uB, uMix, uAt, uLevel, uPortrait, uOpen, uQuiet, uCalm;
uniform vec2 uPointer;

const float PI = 3.14159265;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
// A hairline of width w (in the units of d), anti-aliased.
float line(float d, float w) { return 1.0 - smoothstep(w * 0.5, w * 0.5 + fwidth(d) * 1.2, abs(d)); }
// Grid lines every s units.
float grid(vec2 p, float s, float w) { vec2 g = abs(fract(p / s + 0.5) - 0.5) * s; return max(line(g.x, w), line(g.y, w)); }

// Strings: six vibrating lines across the frame, answering the music.
float strings(vec2 q, float t, float amp) {
  float s = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float y = (fi - 2.5) * 0.085;
    float env = sin((q.x * 0.5 + 0.5) * PI);
    float v = sin(q.x * (9.0 + fi * 2.0) - t * (2.0 + fi * 0.6)) * amp * env * (0.6 + 0.4 * sin(t * 0.7 + fi));
    s += line(q.y - y - v, 0.0022 + fi * 0.0005);
  }
  return s;
}
// Living pigment: magenta, ink blue and gold, flowing.
vec3 pigment(vec2 q, float t) {
  vec2 w = q * 1.6 + vec2(fbm(q * 1.4 + t * 0.05), fbm(q * 1.4 - t * 0.04 + 7.0)) * 1.6;
  float n = fbm(w + t * 0.03);
  // Black and gold (the artist, 2026-12-11): the pigment drawn as its contours, fine gold lines.
  // Line width measured in pixels (fwidth), so every contour stays a fine line.
  float v = n * 9.0;
  float iso = 1.0 - smoothstep(0.6, 1.6, abs(fract(v) - 0.5) / max(fwidth(v), 1e-4));
  return vec3(0.95, 0.85, 0.65) * iso * (0.45 + 0.55 * smoothstep(0.3, 0.7, n));
}

vec3 world(float k, vec2 uv, vec2 q, float t, float at) {
  vec3 col = vec3(0.0);
  float lv = uLevel;
  if (k < 0.5) {
    // 0 Three creative languages: three bands that draw together.
    float join = smoothstep(0.1, 1.0, at);
    float x = uv.x;
    float soft = mix(0.015, 0.35, join);
    float wA = 1.0 - smoothstep(0.333 - soft, 0.333 + soft, x);
    float wC = smoothstep(0.667 - soft, 0.667 + soft, x);
    float wB = max(0.0, 1.0 - wA - wC);
    vec3 music = vec3(0.02, 0.025, 0.04) + vec3(0.95, 0.86, 0.7) * strings(q, t, 0.012 + lv * 0.05) * 0.9;
    vec3 art = pigment(q, t);
    vec3 design = vec3(0.015, 0.02, 0.035) + vec3(0.8, 0.7, 0.5) * (grid(q + vec2(0.0, t * 0.01), 0.08, 0.0) * 0.18 + grid(q, 0.4, 0.0) * 0.26);
    col = music * wA + art * wB + design * wC;
    // As they join, every language runs through the others.
    col += join * (vec3(0.95, 0.86, 0.7) * strings(q, t, 0.01 + lv * 0.04) * 0.25 * (1.0 - wA) + vec3(0.8, 0.7, 0.5) * grid(q, 0.4, 0.002) * 0.12 * (1.0 - wC));
    col *= 0.85;
  } else if (k < 1.5) {
    // 1 The automotive years: a studio floor, a horizon, light streaks.
    float hz = -0.08 + 0.02 * at;
    vec3 sky = vec3(0.0); // black ground: the horizon and the streaks are the light
    col = sky;
    float hl = exp(-abs(q.y - hz) * 60.0);
    col += vec3(0.75, 0.82, 0.95) * exp(-abs(q.y - hz) * 400.0) * 0.9;
    if (q.y < hz) {
      // The floor: perspective lines and a glossy reflection.
      float d = (hz - q.y);
      vec2 f = vec2(q.x / d, 1.0 / d);
      float lines = line(fract(f.x * 0.25) - 0.5, 0.02 * d * 6.0) * 0.25;
      float rows = line(fract(f.y * 0.25 - t * 0.6) - 0.5, 0.04) * 0.18 * smoothstep(0.0, 0.3, d);
      col += vec3(0.6, 0.66, 0.78) * (lines + rows) * smoothstep(0.6, 0.0, d);

    }
    // Streaks of light passing at speed, long and precise.
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      float y = hz + 0.03 + fi * 0.045 + 0.02 * sin(fi * 3.1);
      float x = fract(t * (0.08 + fi * 0.025) + fi * 0.37) * 3.0 - 1.5;
      float len = 0.5 + 0.2 * fi;
      float s = smoothstep(len, 0.0, x - q.x) * step(q.x, x) * exp(-abs(q.y - y) * 900.0);
      vec3 c = i == 2 ? vec3(1.0, 0.25, 0.2) : vec3(0.85, 0.9, 1.0);
      col += c * s * 0.9;
      // and its reflection in the floor
      col += c * smoothstep(len, 0.0, x - q.x) * step(q.x, x) * exp(-abs(q.y - (2.0 * hz - y)) * 900.0) * 0.4;
    }
  } else if (k < 2.5) {
    // 2 Culture, fashion and expression: bold fields, diagonals, halftone.
    vec2 r = mat2(0.866, -0.5, 0.5, 0.866) * q;
    float band = floor(r.x * 3.0 + t * 0.06 + fbm(r * 1.3 + t * 0.04) * 0.9);
    float hb = h21(vec2(band, 3.0));
    // Black and gold: the fields' edges as fine lines, their halftone as fine dots.
    float fx = r.x * 3.0 + t * 0.06 + fbm(r * 1.3 + t * 0.04) * 0.9;
    float e = abs(fract(fx) - 0.5);
    col = vec3(0.95, 0.85, 0.65) * line(e - 0.5, 0.012) * 1.2;
    vec2 cell = fract(r * 42.0) - 0.5;
    float dot1 = 1.0 - smoothstep(0.05, 0.08, length(cell));
    col += vec3(0.8, 0.68, 0.45) * dot1 * smoothstep(0.25, 0.5, e) * (hb < 0.5 ? 0.55 : 0.25);
    // The automotive precision dissolving: a few grid lines fading as the scene goes on.
    col += vec3(0.9) * grid(q, 0.25, 0.0018) * 0.25 * (1.0 - at);
    col *= 0.62 + 0.25 * lv;
  } else if (k < 3.5) {
    // 3 Designing for humanity: calm, clear, human.
    col = vec3(0.0);
    // A baseline grid, quiet.
    col += vec3(0.5, 0.75, 0.8) * line(fract(q.y / 0.04) - 0.5, 0.025) * 0.05;
    // A soft pool of light where the attention rests, breathing.
    vec2 c = vec2(uPortrait > 0.5 ? 0.0 : 0.28 * uAspect, uPortrait > 0.5 ? 0.22 : 0.02);
    float br = 0.5 + 0.5 * sin(t * 0.5);
    float d = length(q - c);

    // A focus ring: the accessible state, drawn as light.
    col += vec3(0.55, 0.85, 1.0) * line(d - (0.22 + 0.01 * br), 0.003) * 0.55;
    col += vec3(0.55, 0.85, 1.0) * line(d - (0.235 + 0.01 * br), 0.0015) * 0.25;
  } else if (k < 4.5) {
    // 4 The invisible architecture: a corridor of the grid, travelled through.
    // A square tunnel: each wall has its own coordinates (across it, and depth).
    vec2 a = abs(q) + 0.0001;
    float wide = 1.6;
    bool horiz = a.y * wide > a.x;
    float dd = horiz ? a.y : a.x / wide;
    float z = 0.22 / dd;
    vec2 wall = vec2((horiz ? q.x : q.y * wide) / dd * 0.22 + 0.25, z + t * 0.9);
    float g = grid(wall, 0.5, 0.0);
    float fade = smoothstep(9.0, 1.5, z);
    col = vec3(0.01, 0.012, 0.02) + vec3(0.8, 0.7, 0.5) * g * fade * 0.6;
    // The corners of the corridor, drawn as light.
    col += vec3(0.8, 0.7, 0.5) * line(a.y * wide - a.x, 0.004) * fade * 0.35;
    // Depth haze towards the vanishing point.
    col *= 1.0 - smoothstep(5.0, 16.0, z) * 0.9;
    // Tokens suspended in the dark: small squares, swatches and units that
    // settle into the grid's cells as the scene goes on.
    for (int i = 0; i < 18; i++) {
      float fi = float(i);
      // Away from the words: the right of a wide frame, the top of a tall one.
      vec2 hr = vec2(h21(vec2(fi, 1.0)), h21(vec2(fi, 2.0)));
      vec2 home = uPortrait > 0.5 ? vec2((hr.x - 0.5) * uAspect * 0.85, 0.08 + hr.y * 0.36) : vec2((0.02 + hr.x * 0.44) * uAspect, (hr.y - 0.5) * 0.8);
      vec2 snap = floor(home / 0.08 + 0.5) * 0.08;
      vec2 drift = vec2(sin(t * 0.3 + fi), cos(t * 0.27 + fi * 1.7)) * 0.03;
      vec2 c = mix(home + drift, snap, smoothstep(0.2, 0.9, at));
      float sz = 0.008 + 0.012 * h21(vec2(fi, 3.0));
      vec2 d = abs(q - c) - sz;
      float box = line(max(d.x, d.y), 0.0018); // outlined: fine gold lines
      float hue = h21(vec2(fi, 4.0));
      vec3 tc = hue < 0.33 ? vec3(0.8, 0.7, 0.5) : hue < 0.66 ? vec3(0.93, 0.08, 0.5) : vec3(0.92, 0.92, 0.95);
      col = mix(col, tc, box * 0.9 * (1.0 - uQuiet * 0.85));
    }
  } else if (k < 5.5) {
    // 5 The convergence: grid lines become strings become waveform become ink.
    float s1 = smoothstep(0.0, 0.3, at), s2 = smoothstep(0.3, 0.6, at), s3 = smoothstep(0.55, 0.9, at);
    // The grid, its horizontal lines beginning to vibrate.
    float wob = s1 * (0.01 + lv * 0.03);
    vec2 g = q;
    g.y += sin(q.x * 12.0 - t * 2.0) * wob * sin((q.x * 0.5 + 0.5) * PI);
    float gl = grid(g, 0.12, 0.0018);
    float vert = line(abs(fract(q.x / 0.12 + 0.5) - 0.5) * 0.12, 0.0018) * (1.0 - s1);
    vec3 c = vec3(0.01, 0.012, 0.02) + vec3(0.8, 0.7, 0.5) * mix(gl, max(gl - vert * 0.0, 0.0), s1) * (1.0 - s2) * 0.5;
    c += vec3(0.8, 0.7, 0.5) * vert * 0.3;
    // Strings.
    c += vec3(0.95, 0.86, 0.7) * strings(q, t, 0.015 + lv * 0.05) * s1 * (1.0 - s3) * 0.8;
    // One waveform, gathering the strings.
    float wv = 0.0;
    for (int i = 1; i < 5; i++) { float fi = float(i); wv += sin(q.x * (6.0 * fi) - t * (1.4 + fi * 0.3)) / fi; }
    wv *= 0.06 * (0.6 + lv);
    c += vec3(1.0, 0.35, 0.7) * line(q.y - wv, 0.004) * s2 * (1.0 - s3) * 1.1;
    // Ink and pigment, flowing out of the waveform.
    float spread = s3 * 0.9;
    float ink = smoothstep(spread, spread - 0.25, abs(q.y - wv) - fbm(q * 3.0 + t * 0.1) * 0.25 * s3);
    c = mix(c, pigment(q, t), ink * s3);
    col = c;
  } else {
    // 6 Beyond the interface: a floor of light under the gateway, answering the pointer.
    vec2 pp = uPointer * vec2(uAspect * 0.5, 0.5);
    col = vec3(0.0);
    float hz = uPortrait > 0.5 ? -0.34 : -0.18;
    if (q.y < hz) {
      float d = hz - q.y;
      vec2 f = vec2((q.x - pp.x * 0.3) / d, 1.0 / d + t * 0.15);
      float g = grid(f, 0.5, 0.03 / max(d, 0.05) * d);
      col += vec3(0.8, 0.7, 0.5) * g * smoothstep(0.55, 0.02, d) * smoothstep(0.0, 0.07, d) * 0.6; // no moiré at the horizon
    }
    col += vec3(0.8, 0.7, 0.5) * exp(-abs(q.y - hz) * 500.0) * 0.9;
  }
  return col;
}

void main() {
  vec2 uv = vUv;
  #ifdef MASK
  // Over the convergence's work: the world stays only where the work has not
  // yet gathered, fragment by fragment, each at its own moment.
  vec2 cell = floor(uv * vec2(7.0, 9.0) + vec2(fbm(uv * 3.0) * 1.5));
  float edge = h21(cell) * 0.85 + 0.1;
  if (smoothstep(edge - 0.06, edge + 0.06, uOpen * 1.25 - 0.1) > 0.5) discard;
  #endif
  vec2 q = (uv - 0.5) * vec2(uAspect, 1.0);
  float t = uTime;
  vec3 col = world(uB, uv, q, t, uAt);
  if (uMix < 0.999) {
    vec3 a = world(uA, uv, q, t, 1.0);
    float n = fbm(q * 2.4 + 3.0) * 0.6 + (1.0 - uv.y) * 0.25 + 0.15 * uv.x;
    float m = smoothstep(n - 0.08, n + 0.08, uMix * 1.25 - 0.1);
    col = mix(a, col, m);
  }
  // Black and gold, his identity, across every scene (the artist, 2026-12-11:
  // "I want it to be all black and gold across the scenes to match my
  // identity"): each world keeps its forms and motion; its colours become a
  // ramp from black through bronze and his gold (#cdb98a) to a pale gold
  // (linear values). The convergence's work is drawn apart and keeps its own colours.
  {
    float L = dot(col, vec3(0.2126, 0.7152, 0.0722));
    // A black ground; only the fine lines (and the light along them) are gold.
    // Bold (the artist: "very very bold"): every line at full gold, the brightest near white gold.
    vec3 g = vec3(0.78, 0.55, 0.2) * smoothstep(0.035, 0.2, L);
    g = mix(g, vec3(1.0, 0.86, 0.55), smoothstep(0.25, 0.7, L));
    col = g;
  }
  // The words' side is kept quieter: the left on wide screens, the lower part on tall ones.
  float side = uPortrait > 0.5 ? smoothstep(0.66, 0.15, uv.y) : smoothstep(0.66, 0.0, uv.x);
  col *= 1.0 - side * 0.5;
  // The opening (the artist's mock-up): black and still, a faint drawn grid
  // and one warm light, before the first world rises out of it.
  if (uCalm > 0.001) {
    // (linear values: #0b0b0a on screen)
    vec3 calm = vec3(0.0034, 0.0034, 0.003) + vec3(0.8, 0.7, 0.5) * exp(-length(q - vec2(0.45 * uAspect - 0.2, 0.05)) * 2.2) * 0.012;
    calm += vec3(0.95, 0.9, 0.8) * grid(q + vec2(t * 0.004, 0.0), 0.125, 0.0012) * 0.006;
    col = mix(col, calm, uCalm);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

export type DesignUniforms = ReturnType<typeof designWorld>['u']
export function designWorld() {
  const u = {
    uOpen: { value: 0 },
    uQuiet: { value: 0 },
    uCalm: { value: 1 },
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uA: { value: 0 },
    uB: { value: 0 },
    uMix: { value: 1 },
    uAt: { value: 0 },
    uLevel: { value: 0 },
    uPortrait: { value: 0 },
    uPointer: { value: new THREE.Vector2() },
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: u, depthTest: false, depthWrite: false }))
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  return { mesh, u }
}

/** The same world drawn over the convergence's work, where it has not yet gathered. */
export function designMask(u: DesignUniforms) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: u, defines: { MASK: 1 }, depthTest: false, depthWrite: false }))
  mesh.frustumCulled = false
  mesh.renderOrder = 40
  return mesh
}
