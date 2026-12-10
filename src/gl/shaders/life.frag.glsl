// A living work. Every artwork in BECOMING comes to life (the artist's
// direction, 2026-12-09) through its own recipe (content/life.ts): motion
// and light built only from the work's own pixels. Displacements are small
// and fade to nothing at each region's edge and around the parts the recipe
// keeps still (a face, an eye, a symbol), so the work stays recognisable and
// sharp. uLive = 0 is the untouched work: one texture sample (reduced motion,
// fidelity QA).
//
// Effects (uK):
//   1 breathe  a swell about a centre, and a lean towards the visitor
//   2 flow     hair, cloud, smoke, water, foliage: a slow drift along a direction
//   3 haze     heat shimmer
//   4 rays     rays of one hue turning about a centre (ray onto ray only)
//   5 glint    a highlight travelling across light pixels in a box
//   6 pulse    light travelling through pixels of one hue, in waves

uniform sampler2D uMap;
uniform vec4 uCrop;
uniform float uCutout;
uniform float uTime;
uniform float uLive;
uniform sampler2D uMotion;  // generated motion from the artist's own file (content/motion.ts)
uniform float uHasMotion;
uniform float uGain;        // the living collection: stronger, surging life (1 elsewhere)
uniform float uPhase;       // its own clock
uniform float uAudio;
uniform vec2 uLean;
uniform float uAR;          // image height / width
uniform int uN;
uniform float uK[8];
uniform vec4 uA[8];
uniform vec4 uB[8];
uniform vec4 uC[8];
uniform vec4 uKeep[3];      // xy centre, zw radii (0 = unused)
varying vec2 vUv;

vec3 hsl(vec3 c) {
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
  float l = (mx + mn) * 0.5, d = mx - mn;
  float s = d < 1e-4 ? 0.0 : d / (1.0 - abs(2.0 * l - 1.0) + 1e-4);
  float h = 0.0;
  if (d > 1e-4) {
    if (mx == c.r) h = mod((c.g - c.b) / d, 6.0);
    else if (mx == c.g) h = (c.b - c.r) / d + 2.0;
    else h = (c.r - c.g) / d + 4.0;
  }
  return vec3(h * 60.0, s, l);
}
// A hue band (degrees; min > max wraps through red), saturated and not too dark.
float hueIn(vec3 q, float a, float b, float sat) {
  float inside = a <= b ? step(a, q.x) * step(q.x, b) : max(step(a, q.x), step(q.x, b));
  return inside * smoothstep(sat, sat + 0.2, q.y) * smoothstep(0.18, 0.3, q.z);
}
// p is the full image's space (x right, y down, 0..1), as the recipes are written.
vec4 at(vec2 p) {
  return texture2D(uMap, vec2(p.x, 1.0 - p.y));
}
float region(vec4 a, vec2 p) {
  return 1.0 - smoothstep(0.7, 1.0, length((p - a.xy) / max(a.zw, vec2(1e-4))));
}
float stillness(vec2 p) {
  float k = 1.0;
  for (int i = 0; i < 3; i++) {
    if (uKeep[i].z > 0.0) k *= smoothstep(0.85, 1.3, length((p - uKeep[i].xy) / uKeep[i].zw));
  }
  return k;
}
vec2 rotateAbout(vec2 p, vec2 o, float a) {
  vec2 d = (p - o) * vec2(1.0, uAR);
  d = mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
  return o + d / vec2(1.0, uAR);
}

void main() {
  // The work's own space: x right, y down, 0..1 of the full image (the crop
  // shows part of it).
  vec2 p = vec2(mix(uCrop.x, uCrop.z, vUv.x), mix(uCrop.y, uCrop.w, 1.0 - vUv.y));
  if (uLive <= 0.0) {
    vec4 c0 = at(p);
    float a0 = mix(1.0, c0.a, uCutout);
    if (a0 < 0.004) discard;
    gl_FragColor = vec4(c0.rgb, a0);
    #include <colorspace_fragment>
    return;
  }
  // A supplied clip replaces the real-time life: one sample of its frame.
  if (uHasMotion > 0.5) {
    vec4 m = texture2D(uMotion, vec2(p.x, 1.0 - p.y));
    float am = mix(1.0, m.a, uCutout);
    if (am < 0.004) discard;
    gl_FragColor = vec4(mix(at(p).rgb, m.rgb, clamp(uLive, 0.0, 1.0)), am);
    #include <colorspace_fragment>
    return;
  }
  float t = uTime + uPhase;
  float live = uLive * uGain;
  float hold = stillness(p);
  vec2 src = p;
  for (int i = 0; i < 8; i++) {
    if (i >= uN) break;
    int k = int(uK[i] + 0.5);
    vec4 A = uA[i], B = uB[i], C = uC[i];
    if (k == 1) {
      float w = region(A, p) * hold * live;
      float s = B.x * sin(t * B.y + C.x);
      src -= (p - A.xy) * s * w;
      src -= vec2(uLean.x, -uLean.y) * B.z * w;
    } else if (k == 2) {
      float w = region(A, p) * hold * live;
      vec2 dir = vec2(cos(B.w), sin(B.w));
      vec2 q = p * vec2(1.0, uAR) * B.y - dir * t * B.z;
      float n = snoise(vec3(q, t * 0.07 + C.y));
      float m = snoise(vec3(q * 1.7 + 5.3, t * 0.09 + C.y));
      src -= (dir * n + vec2(-dir.y, dir.x) * m * C.x) * B.x * w;
    } else if (k == 3) {
      float w = region(A, p) * hold * live;
      src.x += sin(p.y * uAR * B.y * 6.2831 + t * B.z) * B.x * w * (0.6 + 0.4 * snoise(vec3(p * 9.0, t * 0.3)));
    }
  }
  vec4 c = at(src);
  // Rays: a pixel of the ray hue takes the colour of the ray turned into its place.
  for (int i = 0; i < 8; i++) {
    if (i >= uN) break;
    if (int(uK[i] + 0.5) != 4) continue;
    vec4 A = uA[i], B = uB[i], C = uC[i];
    float r = length((src - A.xy) * vec2(1.0, uAR));
    float ring = smoothstep(A.z, A.z + 0.04, r) * (1.0 - smoothstep(A.w - 0.04, A.w, r)) * step(B.y, p.y) * step(p.y, B.z);
    vec4 rc = at(rotateAbout(src, A.xy, t * B.x * uLive));
    float swap = ring * step(0.6, hueIn(hsl(c.rgb), C.x, C.y, 0.45)) * step(0.6, hueIn(hsl(rc.rgb), C.x, C.y, 0.45));
    c = mix(c, rc, swap);
  }
  // Light: glints and pulses (multiplicative, from the pixel's own colour).
  vec3 q = hsl(c.rgb);
  float lift = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uN) break;
    int k = int(uK[i] + 0.5);
    vec4 A = uA[i], B = uB[i], C = uC[i];
    if (k == 4) {
      float r = length((p - A.xy) * vec2(1.0, uAR));
      float ring = smoothstep(A.z, A.z + 0.04, r) * (1.0 - smoothstep(A.w - 0.04, A.w, r)) * step(B.y, p.y) * step(p.y, B.z);
      lift += hueIn(q, C.x, C.y, 0.45) * ring * (sin(r * 26.0 - t * 1.8) * 0.5 + 0.15) * (0.16 + 0.18 * uAudio);
    } else if (k == 5) {
      float inBox = step(A.x, p.x) * step(p.x, A.z) * step(A.y, p.y) * step(p.y, A.w);
      float light = smoothstep(B.z, B.z + 0.14, q.z);
      float phase = mod(t / B.x, 1.0) * (A.z - A.x + 0.6) + A.x - 0.3;
      float band = exp(-pow((p.x + (p.y - (A.y + A.w) * 0.5) * B.w - phase) / B.y, 2.0));
      lift += inBox * light * band * C.x;
    } else if (k == 6) {
      float w = region(A, p);
      vec2 dir = vec2(cos(C.z), sin(C.z));
      float wave = sin(dot(p * vec2(1.0, uAR), dir) * C.y - t * B.w) * 0.5 + 0.5;
      lift += w * hueIn(q, B.x, B.y, B.z) * pow(wave, 3.0) * C.x * (1.0 + uAudio);
    }
  }
  c.rgb = min(c.rgb + c.rgb * lift * uLive * min(uGain, 1.5), vec3(1.0));
  float a = mix(1.0, c.a, uCutout);
  if (a < 0.004) discard;
  gl_FragColor = vec4(c.rgb, a);
  #include <colorspace_fragment>
}
