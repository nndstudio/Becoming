/**
 * The guitars (II — Six years old, The first stage, The boy within).
 * Redesigned 2026-12-10 at the artist's request: the bedroom read as a toy
 * room, so the story is now shot like a music film, in close-up.
 *
 *   Six years old    the artist's first guitar was a Martin acoustic (the
 *                    artist, 2026-12-10). A Martin-style dreadnought, no logo:
 *                    afternoon sun through a window crosses the spruce top,
 *                    the strings throw their shadows on the wood, dust turns
 *                    in the light.
 *   The first stage  then electric: a classic Stratocaster-style guitar in
 *                    deep-red curly (flamed) maple, as the artist described
 *                    it. Stage light sweeps over the top and the flame rolls
 *                    in it, as figured maple does.
 *   The boy within   the acoustic again at dusk, a lamp on, and colour rising
 *                    from the sound hole: the musician becoming the painter.
 *
 * Every string is the guitar's own and can be played: swipe across it.
 * A designed set built in code; never presented as a photograph.
 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { dust, matte, rng, withNoise } from './kit'
import { aim, type SetContext, type WorldSet } from './types'

/** World units per metre: the guitars are built in metres and drawn large. */
const S = 12

// ---------------------------------------------------------------------------
// Shared GLSL: the light that falls on wood and strings.
// ---------------------------------------------------------------------------
const lightChunk = /* glsl */ `
  uniform vec3 uCam;      // camera, in the instrument's space (metres)
  uniform vec3 uL;        // towards the key light
  uniform vec3 uLC;       // key light colour (linear)
  uniform vec3 uAmb;      // fill
  uniform vec3 uL2;       // second light (lamp at dusk, stage wash)
  uniform vec3 uLC2;
  uniform float uTime;
  uniform float uMode;    // 0 window, 1 stage
  uniform vec2 uWinC;     // where the window's light falls (on the top)
  uniform vec2 uSpot;     // where the stage spot falls
  uniform float uSpotR;
  uniform float uSX0[6];
  uniform float uSX1[6];
  uniform float uOff[6];
  uniform float uY0;
  uniform float uY1;
  uniform float uH;

  // The window: six panes and their bars, the leaves of a tree outside.
  float windowLight(vec3 p) {
    vec3 L = normalize(uL);
    vec2 q = p.xy + L.xy * (0.45 / max(L.z, 0.08)) - uWinC;
    float s = 0.007;
    vec2 cell = vec2(0.115, 0.13);
    vec2 g = abs(fract(q / cell + 0.5) - 0.5) * cell;   // distance to a bar
    float bars = smoothstep(0.006 - s, 0.006 + s, min(g.x, g.y));
    vec2 o = abs(q) - vec2(0.17, 0.2);                   // the opening
    float open = 1.0 - smoothstep(-s, s * 2.5, max(o.x, o.y));
    float leaves = fbm2(vec3(q * 5.5 + vec2(uTime * 0.025, 0.0), uTime * 0.04));
    float leaf = mix(1.0, 0.35, smoothstep(0.32, 0.62, leaves));
    return open * bars * leaf;
  }
  float stageLight(vec3 p) {
    float r = length(p.xy - uSpot);
    return smoothstep(uSpotR, uSpotR * 0.35, r);
  }
  float keyMask(vec3 p) { return uMode < 0.5 ? windowLight(p) : stageLight(p); }

  // The strings' shadows on the top, cast towards the key light.
  float stringShadow(vec3 p) {
    vec3 L = normalize(uL);
    float h = uH - p.z;
    if (h <= 0.0) return 1.0;
    vec3 q = p + L * (h / max(L.z, 0.08));
    float sh = 1.0;
    if (q.y < uY0 || q.y > uY1) return 1.0;
    float s = (q.y - uY0) / (uY1 - uY0);
    for (int i = 0; i < 6; i++) {
      float x = mix(uSX0[i], uSX1[i], s) + uOff[i] * sin(3.14159 * s);
      float w = 0.00045 + 0.00035 * float(5 - i) + h * 0.02;
      sh *= 1.0 - 0.72 * (1.0 - smoothstep(w * 0.5, w * 1.8, abs(q.x - x)));
    }
    return sh;
  }
  vec3 toLin(vec3 c) { return pow(c, vec3(2.2)); }
`

const vert = /* glsl */ `
  uniform mat4 uInv;  // world → instrument space
  varying vec3 vP;
  varying vec3 vN;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vP = (uInv * w).xyz;
    vN = normalize((uInv * vec4(mat3(modelMatrix) * normal, 0.0)).xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

// The acoustic's top: Sitka-style spruce, a ringed rosette, a tortoise guard,
// ivory binding; lacquered.
const spruceFrag = withNoise(/* glsl */ `
  ${lightChunk}
  varying vec3 vP;
  varying vec3 vN;
  float halfW(float t) {
    float lo = abs(t + 0.42) < 0.58 ? 0.198 * sqrt(1.0 - pow((t + 0.42) / 0.58, 2.0)) : 0.0;
    float up = abs(t - 0.53) < 0.47 ? 0.151 * sqrt(1.0 - pow((t - 0.53) / 0.47, 2.0)) : 0.0;
    return max(max(lo, up), 0.001);
  }
  void main() {
    vec2 p = vP.xy;
    // Grain: straight, close, a little wandering; dark latewood lines.
    float warp = fbm2(vec3(p * vec2(2.5, 0.5), 2.0)) * 0.0035 + sin(p.y * 7.0 + p.x * 2.0) * 0.0005;
    float gx = (p.x + warp) / 0.0013;
    float ring = fract(gx + 0.25 * fbm2(vec3(p.x * 30.0, 0.0, 1.0)));
    float late = smoothstep(0.62, 0.8, ring) * smoothstep(1.0, 0.86, ring);
    float aa = clamp(fwidth(gx) * 0.6, 0.0, 1.0); // far away the lines melt into their average
    late = mix(late, 0.14, aa);
    vec3 alb = mix(toLin(vec3(0.90, 0.71, 0.45)), toLin(vec3(0.66, 0.43, 0.22)), late * 0.8);
    alb *= 0.92 + 0.08 * fbm2(vec3(p * vec2(4.0, 60.0), 7.0));
    float silk = smoothstep(0.55, 0.95, fbm2(vec3(p.x * 25.0, p.y * 320.0, 3.0))) * (1.0 - aa);

    // Binding and purfling round the edge.
    float t = (p.y + 0.075) / 0.255;
    float d = halfW(t) - abs(p.x);
    float fw = fwidth(d) + 1e-5;
    vec3 ivory = toLin(vec3(0.88, 0.82, 0.68));
    alb = mix(alb, toLin(vec3(0.06, 0.04, 0.03)), smoothstep(0.0062 + fw, 0.0062 - fw, d));
    alb = mix(alb, ivory, smoothstep(0.0045 + fw, 0.0045 - fw, d));

    // Rosette rings.
    vec2 c = p - vec2(0.0, 0.085);
    float r = length(c);
    float a = atan(c.y, c.x);
    float rw = fwidth(r) + 1e-5;
    float band = smoothstep(0.0565 - rw, 0.0565 + rw, r) * smoothstep(0.0735 + rw, 0.0735 - rw, r);
    vec3 ros = toLin(vec3(0.07, 0.05, 0.04));
    float cream = smoothstep(0.0590 - rw, 0.0590 + rw, r) * smoothstep(0.0603 + rw, 0.0603 - rw, r)
                + smoothstep(0.0682 - rw, 0.0682 + rw, r) * smoothstep(0.0695 + rw, 0.0695 - rw, r);
    ros = mix(ros, ivory, cream);
    float mid = smoothstep(0.0612 - rw, 0.0612 + rw, r) * smoothstep(0.0673 + rw, 0.0673 - rw, r);
    float chk = smoothstep(0.35, 0.65, fract(a * 140.0 / 6.2832 + (r - 0.0612) * 900.0));
    ros = mix(ros, mix(toLin(vec3(0.12, 0.08, 0.05)), toLin(vec3(0.82, 0.74, 0.58)), chk), mid);
    alb = mix(alb, ros, band);

    // The pickguard: a tortoiseshell teardrop on the treble side.
    vec2 g = p - vec2(0.058, 0.03);
    g = mat2(0.86, -0.5, 0.5, 0.86) * g;
    float tear = length(g / vec2(0.034, 0.058)) - 1.0;
    float guard = smoothstep(0.02, -0.02, tear) * smoothstep(0.069, 0.075, r);
    float tort = fbm2(vec3(p * 70.0, 4.0));
    vec3 tc = mix(toLin(vec3(0.12, 0.05, 0.02)), toLin(vec3(0.55, 0.27, 0.08)), smoothstep(0.35, 0.8, tort));
    alb = mix(alb, tc, guard);

    vec3 N = vec3(0.0, 0.0, 1.0);
    vec3 V = normalize(uCam - vP);
    vec3 L = normalize(uL);
    vec3 H = normalize(L + V);
    float ndl = max(dot(N, L), 0.0);
    float key = keyMask(vP) * stringShadow(vP);
    float ndh = max(dot(N, H), 0.0);
    float gloss = pow(ndh, 260.0) * 2.2 + pow(ndh, 40.0) * 0.06;
    float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
    vec3 L2 = normalize(uL2);
    float ndl2 = max(dot(N, L2), 0.0);
    float gloss2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 120.0);
    vec3 col = alb * (uAmb + uLC * ndl * key * 1.25 + uLC2 * ndl2)
             + uLC * gloss * key + uLC2 * gloss2 * 0.6
             + uAmb * fres * 0.6
             + uLC * silk * ndl * key * 0.06;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`)

// The Strat's top: deep-red curly maple. The flame rolls as the light and the
// eye move (chatoyance), under a deep gloss that mirrors the stage.
const mapleFrag = withNoise(/* glsl */ `
  ${lightChunk}
  varying vec3 vP;
  varying vec3 vN;
  vec3 stageEnv(vec3 R) {
    // Soft coloured lights overhead, turning slowly: what the gloss mirrors.
    vec3 c = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float ang = uTime * (0.12 + fi * 0.03) + fi * 1.7;
      vec3 dir = normalize(vec3(cos(ang) * 0.7, sin(ang * 0.8) * 0.5 + 0.2, 0.6));
      vec3 col = i == 0 ? vec3(1.0, 0.25, 0.2) : i == 1 ? vec3(0.25, 0.4, 1.0) : i == 2 ? vec3(1.0, 0.7, 0.35) : vec3(0.9, 0.9, 1.0);
      c += col * pow(max(dot(R, dir), 0.0), 60.0) * 1.6;
    }
    return c;
  }
  void main() {
    vec2 p = vP.xy;
    vec3 N = normalize(vN);
    vec3 V = normalize(uCam - vP);
    vec3 L = normalize(uL);
    vec3 H = normalize(L + V);
    // Flame: ripples across the grain, bent by the wood, shifting with the light.
    float bend = fbm2(vec3(p * vec2(9.0, 2.5), 5.0)) * 4.5 + sin(p.x * 38.0) * 0.5;
    float w = p.y * 520.0 + bend * 3.0 + fbm2(vec3(p * vec2(30.0, 4.0), 9.0)) * 2.5;
    float roll = H.y * 12.0 + H.x * 3.0 + V.y * 5.0;
    float flame = 0.5 + 0.5 * sin(w + roll);
    float figure = smoothstep(0.25, 0.75, fbm2(vec3(p * vec2(6.0, 1.5), 3.0)) + 0.5); // the curl comes and goes across the board
    flame = mix(0.5, smoothstep(0.1, 0.95, flame), 0.35 + 0.65 * figure);
    float grain = 0.5 + 0.5 * sin((p.x + fbm2(vec3(p * vec2(1.0, 6.0), 1.0)) * 0.004) / 0.0011);
    float fw = clamp(fwidth(w) * 0.25, 0.0, 1.0);
    flame = mix(flame, 0.5, fw);
    // Deep red over the figure; darker towards the edge.
    float edge = smoothstep(0.06, 0.16, length(p / vec2(1.0, 1.25)));
    vec3 lo = toLin(vec3(0.20, 0.015, 0.02));
    vec3 hi = toLin(vec3(0.78, 0.09, 0.07));
    vec3 alb = mix(lo, hi, flame * (0.85 + 0.15 * grain));
    alb *= mix(1.0, 0.45, edge);
    float key = keyMask(vP) * stringShadow(vP);
    float ndl = max(dot(N, L), 0.0);
    float ndh = max(dot(N, H), 0.0);
    float gloss = pow(ndh, 600.0) * 4.0 + pow(ndh, 60.0) * 0.08;
    float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
    vec3 R = reflect(-V, N);
    vec3 L2 = normalize(uL2);
    float ndl2 = max(dot(N, L2), 0.0);
    vec3 col = alb * (uAmb + uLC * ndl * key * 1.6 + uLC2 * ndl2 * 0.8)
             + uLC * gloss * key
             + stageEnv(R) * (0.08 + fres * 0.9)
             + uLC2 * pow(max(dot(N, normalize(L2 + V)), 0.0), 300.0) * 1.2;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`)

// Strings: wound bronze or nickel, plain steel; they vibrate when played.
const stringVert = /* glsl */ `
  uniform mat4 uInv;
  uniform float uDisp;
  varying vec3 vP;
  varying vec3 vN;
  varying float vS;
  void main() {
    vS = uv.y;
    vec3 pos = position;
    pos.x += uDisp * sin(3.14159 * uv.y);
    vec4 w = modelMatrix * vec4(pos, 1.0);
    vP = (uInv * w).xyz;
    vN = normalize((uInv * vec4(mat3(modelMatrix) * normal, 0.0)).xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const stringFrag = withNoise(/* glsl */ `
  ${lightChunk}
  uniform vec3 uMetal;
  uniform float uWound;
  uniform float uLen;
  varying vec3 vP;
  varying vec3 vN;
  varying float vS;
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(uCam - vP);
    vec3 L = normalize(uL);
    vec3 H = normalize(L + V);
    float wind = uWound > 0.5 ? 0.75 + 0.25 * sin(vS * uLen / 0.0007 * 6.2832) : 1.0;
    float key = keyMask(vP);
    float spec = pow(max(dot(N, H), 0.0), 90.0) * 3.0 * wind;
    vec3 L2 = normalize(uL2);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 60.0) * 1.5;
    vec3 col = uMetal * (uAmb * 0.8 + uLC * max(dot(N, L), 0.0) * key * 0.5) * wind
             + uMetal * (uLC * spec * key + uLC2 * spec2);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`)

// The far room, out of focus: soft discs of light (window, lamp, stage).
const bokehFrag = withNoise(/* glsl */ `
  uniform float uTime;
  uniform float uMode;
  uniform float uDusk;
  uniform float uPulse;
  varying vec2 vUv;
  float disc(vec2 p, vec2 c, float r) { return smoothstep(r, r * 0.82, length(p - c)) * (0.75 + 0.25 * smoothstep(r * 0.5, r * 0.95, length(p - c))); }
  void main() {
    vec2 p = (vUv - 0.5) * vec2(2.0, 1.2);
    vec3 col = vec3(0.0);
    if (uMode < 0.5) {
      // The window, blurred: a warm glow on the left; specks of sun in leaves.
      vec3 day = vec3(1.0, 0.78, 0.5);
      vec3 dusk = vec3(0.45, 0.5, 0.95);
      vec3 w = mix(day, dusk, uDusk);
      float win = smoothstep(0.75, 0.0, length((p - vec2(-0.55, 0.15)) / vec2(0.6, 0.8)));
      col += w * win * mix(0.5, 0.22, uDusk);
      for (int i = 0; i < 14; i++) {
        float fi = float(i);
        vec2 c = vec2(-0.95 + fract(sin(fi * 12.9) * 43758.5) * 0.9, -0.3 + fract(sin(fi * 78.2) * 12345.6) * 0.9);
        c += vec2(sin(uTime * 0.2 + fi), cos(uTime * 0.17 + fi)) * 0.01;
        col += w * disc(p, c, 0.035 + 0.04 * fract(fi * 0.37)) * 0.16 * (1.0 - uDusk * 0.6);
      }
      // The lamp at dusk, on the right.
      col += vec3(1.0, 0.6, 0.28) * disc(p, vec2(0.62, -0.05), 0.2) * 0.55 * uDusk;
      col += vec3(1.0, 0.55, 0.25) * smoothstep(0.9, 0.0, length(p - vec2(0.62, -0.05))) * 0.22 * uDusk;
    } else {
      // Stage lights in the haze: red, amber, blue; they answer the music.
      for (int i = 0; i < 9; i++) {
        float fi = float(i);
        vec2 c = vec2(-0.9 + fi * 0.225, 0.42 + 0.04 * sin(fi * 2.1));
        vec3 lc = mod(fi, 3.0) < 1.0 ? vec3(1.0, 0.18, 0.12) : mod(fi, 3.0) < 2.0 ? vec3(1.0, 0.62, 0.25) : vec3(0.3, 0.45, 1.0);
        float flick = 0.6 + 0.4 * sin(uTime * (0.7 + fi * 0.13) + fi * 1.3);
        col += lc * disc(p, c, 0.07) * (0.35 + uPulse * 0.9) * flick;
        // their beams down through the haze
        float beam = smoothstep(0.08 + (c.y - p.y) * 0.18, 0.0, abs(p.x - c.x - (c.y - p.y) * sin(uTime * 0.3 + fi) * 0.25)) * step(p.y, c.y);
        col += lc * beam * 0.05 * (0.5 + uPulse) * flick;
      }
      float haze = fbm2(vec3(p * 1.6 + vec2(uTime * 0.02, 0.0), uTime * 0.03));
      col += vec3(0.5, 0.18, 0.2) * smoothstep(0.2, 0.9, haze) * 0.08 * (0.6 + uPulse);
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`)

const pigmentVert = /* glsl */ `
  uniform float uTime;
  uniform float uOn;
  uniform vec3 uFrom;
  attribute float aSeed;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vA;
  void main() {
    float s = aSeed;
    float life = fract(uTime * (0.045 + 0.035 * fract(s * 7.13)) + s);
    float a = s * 40.0 + life * 5.0;
    float r = 0.2 + 2.2 * life;
    vec3 p = uFrom + vec3(cos(a) * r, sin(a * 0.9) * r * 0.6 + life * 2.2, 0.3 + life * 4.0 * fract(s * 3.3));
    vColor = aColor;
    vA = sin(life * 3.1416) * uOn;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (40.0 + 70.0 * fract(s * 3.7)) / -mv.z;
  }
`
const pigmentFrag = /* glsl */ `
  varying vec3 vColor;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d) * vA;
    gl_FragColor = vec4(vColor * a, 1.0);
  }
`

// ---------------------------------------------------------------------------

/** The light shared by every surface of one instrument. */
function lightUniforms() {
  return {
    uInv: { value: new THREE.Matrix4() },
    uCam: { value: new THREE.Vector3() },
    uL: { value: new THREE.Vector3(-0.6, 0.45, 0.55) },
    uLC: { value: new THREE.Color(1.6, 1.15, 0.7) },
    uAmb: { value: new THREE.Color(0.05, 0.035, 0.025) },
    uL2: { value: new THREE.Vector3(0.6, -0.2, 0.6) },
    uLC2: { value: new THREE.Color(0, 0, 0) },
    uTime: { value: 0 },
    uMode: { value: 0 },
    uWinC: { value: new THREE.Vector2() },
    uSpot: { value: new THREE.Vector2() },
    uSpotR: { value: 0.12 },
    uSX0: { value: [0, 0, 0, 0, 0, 0] },
    uSX1: { value: [0, 0, 0, 0, 0, 0] },
    uOff: { value: [0, 0, 0, 0, 0, 0] },
    uY0: { value: 0 },
    uY1: { value: 1 },
    uH: { value: 0.011 },
  }
}
type LightU = ReturnType<typeof lightUniforms>

interface Instrument {
  group: THREE.Group
  u: LightU
  strings: { mesh: THREE.Mesh; u: { uDisp: { value: number } }; a: THREE.Vector3; b: THREE.Vector3; amp: number; since: number; hz: number }[]
  /** Standard-material parts lit by real lights. */
  key: THREE.DirectionalLight
  fill: THREE.HemisphereLight
}

function addStrings(inst: Instrument, x0: number[], x1: number[], y0: number, y1: number, h0: number, h1: number, metals: THREE.Color[], wound: number) {
  const u = inst.u
  u.uSX0.value = x0
  u.uSX1.value = x1
  u.uY0.value = y0
  u.uY1.value = y1
  u.uH.value = h0
  for (let i = 0; i < 6; i++) {
    const a = new THREE.Vector3(x0[i], y0, h0)
    const b = new THREE.Vector3(x1[i], y1, h1)
    const len = a.distanceTo(b)
    const radius = 0.00026 + (5 - i) * 0.00011
    const geo = new THREE.CylinderGeometry(radius, radius, len, 6, 80, true)
    geo.translate(0, len / 2, 0) // uv.y 0 at the bridge
    const su = { ...u, uDisp: { value: 0 }, uMetal: { value: metals[i] }, uWound: { value: i < wound ? 1 : 0 }, uLen: { value: len } }
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: stringVert, fragmentShader: stringFrag, uniforms: su }))
    mesh.position.copy(a)
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
    inst.group.add(mesh)
    inst.strings.push({ mesh, u: su, a, b, amp: 0, since: 10, hz: 9 + i * 2.2 })
  }
}

function newInstrument(): Instrument {
  const group = new THREE.Group()
  const key = new THREE.DirectionalLight('#ffd9a8', 2.4)
  const fill = new THREE.HemisphereLight('#ffe8cc', '#20140c', 0.35)
  group.add(key, key.target, fill)
  return { group, u: lightUniforms(), strings: [], key, fill }
}

const rounded = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r)

/** The Martin-style dreadnought (no logo, no maker's marks). */
function acoustic(): Instrument {
  const inst = newInstrument()
  const g = inst.group
  const half = (t: number) => {
    const lo = Math.abs(t + 0.42) < 0.58 ? 0.198 * Math.sqrt(1 - Math.pow((t + 0.42) / 0.58, 2)) : 0
    const up = Math.abs(t - 0.53) < 0.47 ? 0.151 * Math.sqrt(1 - Math.pow((t - 0.53) / 0.47, 2)) : 0
    return Math.max(lo, up, 0.001)
  }
  const shape = new THREE.Shape()
  const N = 140
  const pts: [number, number][] = []
  for (let i = 0; i <= N; i++) {
    const t = -1 + (2 * i) / N
    pts.push([half(t), -0.075 + t * 0.255])
  }
  for (let i = N; i >= 0; i--) {
    const t = -1 + (2 * i) / N
    pts.push([-half(t), -0.075 + t * 0.255])
  }
  pts.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)))
  const hole = new THREE.Path()
  hole.absarc(0, 0.085, 0.05, 0, Math.PI * 2, true)
  shape.holes.push(hole)
  const topMat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: spruceFrag, uniforms: inst.u })
  const top = new THREE.Mesh(new THREE.ShapeGeometry(shape, 64), topMat)
  g.add(top)
  // The sides and back: mahogany-brown rims below the top.
  const rims = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false, curveSegments: 64 }),
    [matte('#2a1208', { rough: 0.35 }), matte('#4a2412', { rough: 0.3 })],
  )
  rims.position.z = -0.1005
  g.add(rims)
  // Inside the sound hole: the dark of the box, a brace catching light.
  const well = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 48, 1, true), matte('#140904', { side: THREE.BackSide }))
  well.rotation.x = Math.PI / 2
  well.position.set(0, 0.085, -0.05)
  g.add(well)
  const back = new THREE.Mesh(new THREE.CircleGeometry(0.11, 32), matte('#1d0e06'))
  back.position.set(0, 0.085, -0.098)
  g.add(back)
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.012), matte('#7a5532'))
  brace.position.set(0, 0.02, -0.007)
  brace.rotation.z = 0.15
  g.add(brace)

  // Bridge, saddle and pins.
  const rosewood = matte('#1e0f08', { rough: 0.4 })
  const bridge = new THREE.Mesh(rounded(0.15, 0.03, 0.009, 0.004), rosewood)
  bridge.position.set(0, -0.12, 0.0045)
  g.add(bridge)
  const saddle = new THREE.Mesh(rounded(0.075, 0.003, 0.004, 0.0012), matte('#efe6d0', { rough: 0.3 }))
  saddle.position.set(0, -0.114, 0.0105)
  saddle.rotation.z = -0.03
  g.add(saddle)
  const pin = new THREE.SphereGeometry(0.0034, 14, 10)
  const pinM = matte('#efe6d0', { rough: 0.25 })
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(pin, pinM)
    m.scale.z = 0.7
    m.position.set((i - 2.5) * 0.0108, -0.127, 0.009)
    g.add(m)
  }
  // Fretboard, frets and dots up to the nut; the headstock beyond.
  const yBridge = -0.114
  const scale = 0.645
  const yNut = yBridge + scale
  const fbStart = 0.14
  const fbLen = yNut - fbStart
  const fb = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), rosewood)
  fb.scale.set(0.05, fbLen, 0.006)
  fb.position.set(0, fbStart + fbLen / 2, 0.003)
  g.add(fb)
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.05, yNut - 0.18 + 0.01, 0.022), matte('#4a2412', { rough: 0.35 }))
  neck.position.set(0, (yNut + 0.18) / 2, -0.011)
  g.add(neck)
  const fretM = matte('#c8c4bc', { rough: 0.25, metal: 0.35 })
  const dotM = matte('#e9e2d2', { rough: 0.3 })
  for (let n = 1; n <= 20; n++) {
    const y = yNut - scale * (1 - Math.pow(2, -n / 12))
    if (y < fbStart) break
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.0022, 0.0016), fretM)
    f.position.set(0, y, 0.0065)
    g.add(f)
    if ([3, 5, 7, 9, 12, 15].includes(n)) {
      const yPrev = yNut - scale * (1 - Math.pow(2, -(n - 1) / 12))
      const offs = n === 12 ? [-0.012, 0.012] : [0]
      offs.forEach((ox) => {
        const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0032, 16), dotM)
        dot.position.set(ox, (y + yPrev) / 2, 0.00605)
        g.add(dot)
      })
    }
  }
  const nut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.01), matte('#efe6d0', { rough: 0.3 }))
  nut.position.set(0, yNut, 0.008)
  g.add(nut)
  const head = new THREE.Mesh(rounded(0.078, 0.18, 0.016, 0.006), matte('#140a05', { rough: 0.25 }))
  head.position.set(0, yNut + 0.095, -0.004)
  g.add(head)
  const tunerM = matte('#cfcbc4', { rough: 0.22, metal: 0.4 })
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1
    const k = i < 3 ? i : i - 3
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.012, 10), tunerM)
    post.rotation.x = Math.PI / 2
    post.position.set(side * 0.022, yNut + 0.045 + k * 0.045, 0.008)
    g.add(post)
    const key = new THREE.Mesh(rounded(0.022, 0.012, 0.006, 0.003), tunerM)
    key.position.set(side * 0.055, yNut + 0.045 + k * 0.045, -0.012)
    g.add(key)
  }
  // Strings: wound phosphor bronze E A D G, plain B and E.
  const bronze = new THREE.Color(0.9, 0.6, 0.32)
  const steel = new THREE.Color(0.85, 0.85, 0.88)
  const x0 = [0, 1, 2, 3, 4, 5].map((i) => (i - 2.5) * 0.0108)
  const x1 = [0, 1, 2, 3, 4, 5].map((i) => (i - 2.5) * 0.0088)
  addStrings(inst, x0, x1, yBridge, yNut, 0.0125, 0.0105, [bronze, bronze, bronze, bronze, steel, steel], 4)
  return inst
}

/** The Strat-style electric in deep-red curly maple. */
function electric(): Instrument {
  const inst = newInstrument()
  const g = inst.group
  const s = new THREE.Shape()
  s.moveTo(0, -0.215)
  s.bezierCurveTo(0.11, -0.225, 0.165, -0.16, 0.158, -0.085)
  s.bezierCurveTo(0.152, -0.02, 0.115, 0.0, 0.118, 0.04)
  s.bezierCurveTo(0.122, 0.09, 0.14, 0.12, 0.125, 0.165)
  s.bezierCurveTo(0.112, 0.2, 0.08, 0.19, 0.07, 0.16)
  s.bezierCurveTo(0.06, 0.13, 0.04, 0.115, 0.028, 0.12)
  s.lineTo(-0.028, 0.12)
  s.bezierCurveTo(-0.045, 0.12, -0.065, 0.15, -0.07, 0.19)
  s.bezierCurveTo(-0.075, 0.235, -0.115, 0.24, -0.125, 0.205)
  s.bezierCurveTo(-0.135, 0.17, -0.12, 0.11, -0.125, 0.06)
  s.bezierCurveTo(-0.13, 0.01, -0.165, -0.02, -0.163, -0.09)
  s.bezierCurveTo(-0.16, -0.17, -0.11, -0.225, 0, -0.215)
  const top = new THREE.Mesh(
    new THREE.ShapeGeometry(s, 48),
    new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: mapleFrag, uniforms: inst.u }),
  )
  g.add(top)
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 4, curveSegments: 48 }),
    new THREE.MeshPhysicalMaterial({ color: '#4a060a', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
  )
  body.position.z = -0.0435
  g.add(body)
  // Pickups: three single coils, cream covers, six pole pieces each.
  const cover = matte('#ece3cc', { rough: 0.35 })
  const pole = matte('#b9b4ac', { rough: 0.28, metal: 0.35 })
  const polesG = new THREE.CylinderGeometry(0.0024, 0.0024, 0.003, 12)
  ;[0.085, 0.04, -0.008].forEach((y, k) => {
    const pu = new THREE.Group()
    const c = new THREE.Mesh(rounded(0.072, 0.018, 0.008, 0.004), cover)
    pu.add(c)
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(polesG, pole)
      m.rotation.x = Math.PI / 2
      m.position.set((i - 2.5) * 0.0104, 0, 0.0042)
      pu.add(m)
    }
    pu.position.set(0, y, 0.004)
    if (k === 2) pu.rotation.z = 0.16
    g.add(pu)
  })
  // The tremolo bridge: a chrome plate, six saddles.
  const chrome = matte('#d4d1cb', { rough: 0.22, metal: 0.4 })
  const plate = new THREE.Mesh(rounded(0.072, 0.042, 0.004, 0.002), chrome)
  plate.position.set(0, -0.072, 0.002)
  g.add(plate)
  for (let i = 0; i < 6; i++) {
    const sd = new THREE.Mesh(rounded(0.0095, 0.02, 0.008, 0.002), chrome)
    sd.position.set((i - 2.5) * 0.0105, -0.064 + (i < 3 ? 0.002 * i : 0.004 - (i - 3) * 0.001), 0.007)
    g.add(sd)
  }
  // Volume and tone knobs, the selector.
  const knobM = matte('#efe7d2', { rough: 0.3 })
  ;[[0.07, -0.06], [0.088, -0.098], [0.104, -0.136]].forEach(([x, y]) => {
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0115, 0.017, 28), knobM)
    k.rotation.x = Math.PI / 2
    k.position.set(x, y, 0.0085)
    g.add(k)
  })
  const sw = new THREE.Mesh(rounded(0.008, 0.016, 0.012, 0.003), knobM)
  sw.position.set(0.085, 0.0, 0.008)
  sw.rotation.z = 0.5
  g.add(sw)
  // The neck: rosewood board, nickel frets, from the neck pocket on.
  const yBridge = -0.064
  const scale = 0.648
  const yNut = yBridge + scale
  const fbStart = 0.1
  const fb = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matte('#1c0e07', { rough: 0.4 }))
  fb.scale.set(0.056, yNut - fbStart, 0.006)
  fb.position.set(0, (yNut + fbStart) / 2, 0.006)
  g.add(fb)
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.056, yNut - fbStart, 0.02), matte('#c9924e', { rough: 0.35 }))
  neck.position.set(0, (yNut + fbStart) / 2, -0.007)
  g.add(neck)
  const fretM = matte('#c9c5bd', { rough: 0.25, metal: 0.35 })
  for (let n = 1; n <= 22; n++) {
    const y = yNut - scale * (1 - Math.pow(2, -n / 12))
    if (y < fbStart) break
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.0024, 0.0018), fretM)
    f.position.set(0, y, 0.0095)
    g.add(f)
  }
  const nickel = new THREE.Color(0.86, 0.85, 0.82)
  const x0 = [0, 1, 2, 3, 4, 5].map((i) => (i - 2.5) * 0.0105)
  const x1 = [0, 1, 2, 3, 4, 5].map((i) => (i - 2.5) * 0.0072)
  addStrings(inst, x0, x1, yBridge, yNut, 0.0125, 0.0125, Array(6).fill(nickel), 3)
  return inst
}

/** A camera for an instrument, in its own space (metres): position, target. */
type Shot = [[number, number, number], [number, number, number], number]
const ACOUSTIC_SHOTS: Shot[] = [
  [[-0.11, -0.2, 0.085], [0.0, 0.07, 0.0], 0.22],   // low, along the strings, into the sound hole
  [[0.12, 0.0, 0.17], [0.0, 0.085, 0.0], 0.28],     // over the rosette
  [[0.09, -0.03, 0.075], [0.0, -0.125, 0.0], 0.26], // down to the bridge pins
  [[0.05, -0.08, 0.62], [0.0, 0.02, 0.0], 0.3],     // the whole guitar in the sun
  [[-0.07, 0.22, 0.06], [0.0, 0.52, 0.0], 0.22],    // up the neck
  [[0.1, -0.35, 0.16], [0.0, 0.1, 0.0], 0.3],
]
const DUSK_SHOTS: Shot[] = [
  [[0.0, -0.06, 0.5], [0.0, 0.06, 0.0], 0.32],
  [[0.12, 0.0, 0.2], [0.0, 0.085, 0.0], 0.3],
  [[-0.13, -0.27, 0.08], [0.0, 0.06, 0.0], 0.24],
  [[0.05, -0.08, 0.7], [0.0, 0.02, 0.0], 0.32],
  [[0.1, -0.03, 0.09], [0.0, -0.12, 0.0], 0.26],
  [[0.0, -0.1, 0.9], [0.0, 0.05, 0.0], 0.34],
]
const ELECTRIC_SHOTS: Shot[] = [
  [[-0.15, -0.2, 0.07], [0.0, 0.05, 0.0], 0.22],   // low across the flame to the pickups
  [[-0.1, 0.0, 0.14], [0.0, 0.02, 0.0], 0.28],
  [[-0.1, -0.2, 0.11], [0.0, -0.04, 0.0], 0.26],   // the bridge and the pickups
  [[0.02, -0.05, 0.6], [0.0, 0.0, 0.0], 0.3],       // the whole body under the light
  [[-0.06, 0.16, 0.06], [0.0, 0.42, 0.0], 0.22],
  [[-0.12, -0.3, 0.2], [0.0, 0.02, 0.0], 0.3],
]

export interface Playable {
  count: number
  /** World-space ends of string i (bridge, nut). */
  end(i: number, a: THREE.Vector3, b: THREE.Vector3): void
  pluck(i: number, at: number, velocity: number): void
}

export function guitars(): WorldSet & { strings: Playable } {
  const group = new THREE.Group()
  const ac = acoustic()
  const el = electric()
  for (const inst of [ac, el]) {
    inst.group.scale.setScalar(S)
    inst.group.rotation.z = -0.42
    group.add(inst.group)
  }
  el.group.visible = false
  el.u.uMode.value = 1

  const bu = { uTime: { value: 0 }, uMode: { value: 0 }, uDusk: { value: 0 }, uPulse: { value: 0 } }
  const bokeh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({ vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`, fragmentShader: bokehFrag, uniforms: bu, depthWrite: false }),
  )
  bokeh.renderOrder = -10
  group.add(bokeh)

  const motes = dust(600, new THREE.Vector3(5, 4, 4), new THREE.Vector3(0, 0, 1.2), '#fff0d0', 7, 26)
  group.add(motes.points)

  // Colour rising from the sound hole at dusk.
  const NP = 420
  const pr = rng(11)
  const seeds = new Float32Array(NP)
  const cols = new Float32Array(NP * 3)
  const pal = ['#f31183', '#ffd400', '#22c3e6', '#ff6a2b', '#8b3dff'].map((c) => new THREE.Color(c))
  for (let i = 0; i < NP; i++) {
    seeds[i] = pr()
    const c = pal[Math.floor(pr() * pal.length)]
    cols.set([c.r, c.g, c.b], i * 3)
  }
  const pg = new THREE.BufferGeometry()
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3))
  pg.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
  pg.setAttribute('aColor', new THREE.BufferAttribute(cols, 3))
  const pu = { uTime: { value: 0 }, uOn: { value: 0 }, uFrom: { value: new THREE.Vector3() } }
  const pigment = new THREE.Points(pg, new THREE.ShaderMaterial({ vertexShader: pigmentVert, fragmentShader: pigmentFrag, uniforms: pu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  pigment.frustumCulled = false
  group.add(pigment)

  const st = { env: 1, dusk: 0, goal: 0, live: ac, cam: new THREE.Vector3(), lastCam: new THREE.Vector3() }
  const tmp = new THREE.Vector3()
  const tmpQ = new THREE.Quaternion()
  const toWorld = (inst: Instrument, p: [number, number, number]) => inst.group.localToWorld(new THREE.Vector3(...p))
  const fog = new THREE.Color('#0a0705')

  const strings: Playable = {
    count: 6,
    end(i, a, b) {
      const s = st.live.strings[i]
      a.copy(s.a)
      b.copy(s.b)
      st.live.group.localToWorld(a)
      st.live.group.localToWorld(b)
    },
    pluck(i, _at, velocity) {
      const s = st.live.strings[i]
      s.since = 0
      s.amp = 0.0009 + 0.0018 * velocity
    },
  }

  return {
    group,
    fog,
    fogNear: 60,
    fogFar: 120,
    parallax: 0.04,
    strings,
    view(env, n, aspect, portrait) {
      const inst = env === 4 ? el : ac
      const list = env === 4 ? ELECTRIC_SHOTS : env === 5 ? DUSK_SHOTS : ACOUSTIC_SHOTS
      const [p, t, off] = list[Math.min(n, list.length - 1)]
      inst.group.updateMatrixWorld()
      const pos = toWorld(inst, p)
      const subject = toWorld(inst, t)
      return { pos, target: aim(pos, subject, portrait ? 0 : off, aspect, portrait ? -0.2 : 0) }
    },
    mood(env) {
      st.env = env
      st.live = env === 4 ? el : ac
      ac.group.visible = env !== 4
      el.group.visible = env === 4
      st.goal = env === 5 ? 1 : 0
      bu.uMode.value = env === 4 ? 1 : 0
      fog.set(env === 4 ? '#050306' : '#0a0705')
    },
    update(c: SetContext) {
      const k = c.reduced ? 1 : Math.min(1, c.dt * 0.8)
      st.dusk += (st.goal - st.dusk) * k
      const D = st.dusk
      const time = c.reduced ? 0 : c.time
      const inst = st.live
      const u = inst.u
      u.uTime.value = time

      // Camera in the instrument's space, every surface lit from there.
      inst.group.updateMatrixWorld()
      u.uInv.value.copy(inst.group.matrixWorld).invert()

      if (inst === ac) {
        // The afternoon passes: the sun lowers and the window's light slides.
        const after = c.reduced ? 0.3 : Math.min(1, c.since / 80)
        u.uL.value.set(-0.62 + after * 0.15, 0.5 - after * 0.2, THREE.MathUtils.lerp(0.62, 0.34, D) - after * 0.08).normalize()
        const L = u.uL.value
        u.uWinC.value.set(L.x * (0.45 / L.z) + 0.05 - after * 0.04, L.y * (0.45 / L.z) - 0.02 + after * 0.03)
        u.uLC.value.setRGB(1.7, 1.2, 0.72).lerp(new THREE.Color(0.55, 0.42, 0.62), D)
        u.uAmb.value.setRGB(0.05, 0.034, 0.022).lerp(new THREE.Color(0.02, 0.022, 0.04), D)
        u.uL2.value.set(0.7, -0.35, 0.5).normalize()
        u.uLC2.value.setRGB(1.25, 0.62, 0.25).multiplyScalar(D)
        inst.key.color.setRGB(1, 0.82, 0.6).lerp(new THREE.Color(0.45, 0.4, 0.6), D)
        inst.key.intensity = THREE.MathUtils.lerp(2.2, 0.6, D)
        inst.key.position.copy(L).multiplyScalar(2)
        inst.fill.intensity = THREE.MathUtils.lerp(0.35, 0.2, D)
      } else {
        // Stage: a white spot that drifts over the body; colour washes on the beat.
        const pulse = Math.min(1, c.low * 1.6 + c.rms * 0.8)
        const a = time * 0.22
        u.uL.value.set(Math.sin(a) * 0.5, 0.35 + Math.cos(a * 0.7) * 0.2, 0.75).normalize()
        u.uSpot.value.set(Math.sin(a * 0.9) * 0.05, 0.0 + Math.cos(a * 0.6) * 0.06)
        u.uSpotR.value = 0.16
        u.uLC.value.setRGB(1.8, 1.7, 1.6).multiplyScalar(0.8 + pulse * 0.5)
        u.uAmb.value.setRGB(0.03, 0.012, 0.02)
        const hue = (time * 0.05) % 1
        u.uL2.value.set(Math.cos(time * 0.3), Math.sin(time * 0.25), 0.4).normalize()
        u.uLC2.value.setHSL(hue < 0.5 ? 0.98 : 0.62, 0.9, 0.35 + pulse * 0.25)
        inst.key.position.copy(u.uL.value).multiplyScalar(2)
        inst.key.color.setRGB(1, 1, 1)
        inst.key.intensity = 1.6 + pulse
        inst.fill.intensity = 0.15
        bu.uPulse.value = pulse
      }

      // Strings ring and settle.
      inst.strings.forEach((s, i) => {
        s.since += c.dt
        const v = c.reduced ? 0 : s.amp * Math.exp(-s.since * 1.4) * Math.cos(s.since * s.hz * Math.PI * 2)
        s.u.uDisp.value = v
        ;(u.uOff.value as number[])[i] = v
      })

      bu.uTime.value = time
      bu.uDusk.value = D
      motes.u.uTime.value = time
      motes.u.uColor.value.set(inst === el ? '#ffd8e0' : '#fff0d0')
      motes.u.uOpacity.value = inst === el ? 0.6 : 1 - D * 0.6
      pu.uTime.value = c.reduced ? 3 : time
      pu.uOn.value = inst === ac ? D : 0
      ac.group.updateMatrixWorld()
      pu.uFrom.value.copy(ac.group.localToWorld(tmp.set(0, 0.085, 0)))
    },
    follow(camera, aspect) {
      // Hold the far room behind the guitar, filling the frame.
      const inst = st.live
      inst.u.uCam.value.copy(camera.position)
      inst.group.worldToLocal(inst.u.uCam.value)
      const dist = 40
      camera.getWorldQuaternion(tmpQ)
      bokeh.quaternion.copy(tmpQ)
      bokeh.position.copy(camera.position).add(tmp.set(0, 0, -dist).applyQuaternion(tmpQ))
      const h = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      bokeh.scale.set(h * aspect * 1.2, h * 1.2, 1)
      // Dust lives around the camera, in the light.
      motes.points.position.copy(camera.position).add(tmp.set(0, 0, -2.4).applyQuaternion(tmpQ))
      const L = inst.u.uL.value
      const from = tmp.copy(L).multiplyScalar(4).applyQuaternion(inst.group.quaternion).add(motes.points.position)
      motes.light(0, from, motes.points.position, 1.6, 1.4)
    },
  }
}
