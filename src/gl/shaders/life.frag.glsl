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
uniform float uHasMotion;   // how far it has come in over the painting (above 0: the painting rests for it)
uniform float uMotionSide; // 1: colour left, alpha right (a cut-out's clip)
uniform float uGain;        // the living collection: stronger, surging life (1 elsewhere)
uniform float uPhase;       // its own clock
uniform float uAudio;
uniform vec2 uLean;
uniform float uBeat;        // the heart's swell (audio/heart.ts)
uniform float uAR;          // image height / width
uniform int uN;
uniform float uK[8];
uniform vec4 uA[8];
uniform vec4 uB[8];
uniform vec4 uC[8];
uniform vec4 uKeep[3];      // xy centre, zw radii (0 = unused)
// The motion gallery (content/sequences.ts): one act at a time.
uniform vec4 uSeq;          // x act (0 none, then content/sequences.ts ACTS in order from 1), y progress 0..1, z strength, w seed
uniform vec4 uSeqF;         // xy the work's heart, zw the direction of its paint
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

// ---- The motion gallery: each act begins and ends on the exact work. ----
float envOf(float y) { float e = sin(3.14159265 * clamp(y, 0.0, 1.0)); return e * e * (3.0 - 2.0 * e); }
float seqLuma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec2 hash2(vec2 c) { return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }
// Where the act takes the pixel from (paint, ignite, echo sample afterwards).
vec2 seqWarp(vec2 p, vec2 src, float hold, float t, out float seam) {
  seam = 0.0;
  int k = int(uSeq.x + 0.5);
  float y = uSeq.y, e = envOf(y) * uSeq.z * uLive;
  vec2 f = uSeqF.xy, dir = uSeqF.zw, perp = vec2(-dir.y, dir.x);
  vec2 asp = vec2(1.0, uAR);
  if (k == 3) {
    // Tide: a current carries the pigment off, curling round the heart, and back.
    vec2 q = p * asp * 2.4 - dir * t * 0.25;
    float n1 = snoise(vec3(q, t * 0.12 + uSeq.w * 7.0));
    float n2 = snoise(vec3(q * 1.9 + 3.1, t * 0.15 + uSeq.w * 3.0));
    float far = smoothstep(0.0, 0.35, length((p - f) * asp));
    src += (dir * (0.6 + n1) + perp * n2 * 0.9) * 0.05 * e * hold * far;
    float a = 0.35 * e * hold * (1.0 - smoothstep(0.0, 0.55, length((p - f) * asp)));
    src = rotateAbout(src, f, a);
  } else if (k == 4) {
    // Depth: the subject (near its heart, and its light) stands forward of its
    // ground; the view drifts, so the two move against each other.
    float near = (1.0 - smoothstep(0.08, 0.5, length((p - f) * asp))) * 0.75 + seqLuma(at(p).rgb) * 0.25;
    vec2 drift = (dir * sin(6.2831853 * y) * 0.6 + perp * (1.0 - cos(6.2831853 * y)) * 0.4) * 0.03 * uSeq.z * uLive;
    src -= drift * (near - 0.45) * hold;
    src = f + (src - f) * (1.0 - 0.035 * e * near);
  } else if (k == 6) {
    // Mosaic: tiles of the work turn and drift apart, then lock back.
    float n = 5.0 + floor(uSeq.w * 5.0);
    vec2 g = p * asp * n;
    vec2 id = floor(g), uv = fract(g) - 0.5;
    vec2 h = hash2(id + uSeq.w * 13.0);
    float m = e * hold;
    float ang = (h.x - 0.5) * 0.9 * m;
    vec2 ruv = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * uv;
    vec2 push = normalize((id + 0.5) / n - f * asp + 1e-4) * (0.2 + h.y) * 0.035 * m;
    src = src + ((ruv - uv) / n) / asp - push / asp;
    float edge = max(abs(ruv.x), abs(ruv.y));
    seam = smoothstep(0.43, 0.5, edge) * m;
  } else if (k == 7) {
    // Ripple: rings travel out from its heart, as through water.
    float r = length((p - f) * asp);
    float ring = exp(-pow((r - y * 1.25) / 0.16, 2.0));
    vec2 rd = (p - f) * asp / max(r, 1e-3);
    src -= rd / asp * sin(r * 70.0 - y * 45.0) * 0.011 * ring * e * hold;
    seam = -ring * e * (0.5 + 0.5 * sin(r * 70.0 - y * 45.0));
  } else if (k == 8) {
    // Wind: a gust streams through it along its own direction.
    float n = snoise(vec3(dot(p * asp, perp) * 14.0, dot(p * asp, dir) * 1.4 - t * 1.3, uSeq.w * 5.0));
    float far = smoothstep(0.05, 0.55, length((p - f) * asp));
    src -= dir * (0.55 + 0.45 * n) * 0.055 * e * hold * far;
  } else if (k == 9) {
    // Vortex: it turns round its heart, strongest at the centre.
    float r = length((p - f) * asp);
    src = rotateAbout(src, f, 2.4 * e * hold * pow(1.0 - smoothstep(0.0, 0.75, r), 2.0));
  } else if (k == 10) {
    // Slats: it parts into strips that slide past each other.
    float n = 7.0 + floor(uSeq.w * 7.0);
    bool across = abs(dir.x) > abs(dir.y);
    float sc = (across ? p.y : p.x) * n;
    float id = floor(sc);
    float sgn = mod(id, 2.0) * 2.0 - 1.0;
    float off = sgn * (0.5 + hash2(vec2(id, uSeq.w)).x) * 0.05 * e * hold;
    src += across ? vec2(off, 0.0) : vec2(0.0, off);
    seam = smoothstep(0.44, 0.5, abs(fract(sc) - 0.5)) * e * hold;
  } else if (k == 11) {
    // Rise: heat lifts it like flame, most at the top.
    vec2 q = p * asp * vec2(5.0, 3.0) + vec2(0.0, t * 0.9);
    float n = snoise(vec3(q, t * 0.6 + uSeq.w * 4.0));
    float up = 0.35 + (1.0 - p.y);
    src.y += (0.018 + 0.018 * n) * e * hold * up;
    src.x += n * 0.012 * e * hold * up;
  } else if (k == 12) {
    // Heartbeat: it swells from its heart, twice, and again.
    float b = exp(-pow((fract(y * 3.0) - 0.2) / 0.07, 2.0)) + 0.6 * exp(-pow((fract(y * 3.0) - 0.4) / 0.07, 2.0));
    float w = 1.0 - smoothstep(0.1, 0.8, length((p - f) * asp));
    src = f + (src - f) * (1.0 - 0.06 * b * w * e * hold);
    seam = -b * w * e;
  }
  return src;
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
  // A supplied clip replaces the real-time life: one sample of its frame, coming in over the painting once it plays.
  if (uHasMotion > 0.0) {
    vec4 still = at(p);
    vec2 mq = vec2(p.x, 1.0 - p.y);
    vec4 m;
    if (uMotionSide > 0.5) {
      m = texture2D(uMotion, vec2(mq.x * 0.5, mq.y));
      m.a = texture2D(uMotion, vec2(0.5 + mq.x * 0.5, mq.y)).g;
      m.rgb /= max(m.a, 0.004); // stored premultiplied, to filter cleanly
      m.rgb = clamp(m.rgb, 0.0, 1.0);
    } else {
      m = texture2D(uMotion, mq);
    }
    // three uploads video frames undecoded (no sRGB texture format for video),
    // so decode here, as its own materials do; otherwise clips play washed out.
    m.rgb = mix(m.rgb / 12.92, pow((m.rgb + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), m.rgb));
    float am = mix(1.0, mix(still.a, m.a, uHasMotion), uCutout);
    if (am < 0.004) discard;
    gl_FragColor = vec4(mix(still.rgb, m.rgb, clamp(uLive, 0.0, 1.0) * uHasMotion), am);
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
    } else if (k == 7) {
      // A heart beating: it swells towards the visitor on each beat.
      float w = region(A, p) * live;
      src -= (p - A.xy) * B.x * uBeat * w;
    } else if (k == 3) {
      float w = region(A, p) * hold * live;
      src.x += sin(p.y * uAR * B.y * 6.2831 + t * B.z) * B.x * w * (0.6 + 0.4 * snoise(vec3(p * 9.0, t * 0.3)));
    }
  }
  float seam = 0.0;
  int seqK = int(uSeq.x + 0.5);
  if (seqK > 0) src = seqWarp(p, src, hold, t, seam);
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
    } else if (k == 7) {
      // ...and its own red glows with the beat.
      lift += region(A, p) * hueIn(q, C.x, C.y, 0.25) * uBeat * B.y;
    } else if (k == 6) {
      float w = region(A, p);
      vec2 dir = vec2(cos(C.z), sin(C.z));
      float wave = sin(dot(p * vec2(1.0, uAR), dir) * C.y - t * B.w) * 0.5 + 0.5;
      lift += w * hueIn(q, B.x, B.y, B.z) * pow(wave, 3.0) * C.x * (1.0 + uAudio);
    }
  }
  c.rgb = min(c.rgb + c.rgb * lift * uLive * min(uGain, 1.5), vec3(1.0));
  // The motion gallery's light and paint (from the work's own pixels).
  if (seqK > 0) {
    float y = uSeq.y, e = envOf(y) * uSeq.z * uLive;
    vec2 f = uSeqF.xy, dir = uSeqF.zw, asp = vec2(1.0, uAR);
    float rr = length((p - f) * asp);
    if (seqK == 1) {
      // Paint: the work washes back to an underpainting of its own colours,
      // then is painted in again in strokes along its own direction; its
      // heart (a face is kept) arrives first.
      float along = dot(p - 0.5, dir) / (abs(dir.x) + abs(dir.y) * uAR + 1e-3) * 0.9 + 0.5;
      float stroke = snoise(vec3(dot(p * asp, vec2(-dir.y, dir.x)) * 22.0, dot(p * asp, dir) * 2.0, uSeq.w * 9.0));
      float front = along + stroke * 0.12 + snoise(vec3(p * asp * 3.0, uSeq.w)) * 0.1 - (1.0 - smoothstep(0.0, 0.35, rr)) * 0.35 * (1.0 - hold * 0.5);
      float wash = smoothstep(0.0, 0.42, y), paint = smoothstep(0.5, 1.0, y);
      float covered = y < 0.46 ? 1.0 - smoothstep(-0.06, 0.06, (1.15 - front) - wash * 1.5)
                               : smoothstep(-0.06, 0.06, front - (paint * 1.5 - 0.25));
      covered *= uSeq.z * uLive;
      vec2 smear = src + dir * stroke * 0.006;
      vec3 under = texture2D(uMap, vec2(smear.x, 1.0 - smear.y), 3.5).rgb;
      vec3 ground = texture2D(uMap, vec2(p.x, 1.0 - p.y), 9.0).rgb;
      under = mix(ground, under, 0.55) * (0.94 + 0.06 * stroke);
      float wet = exp(-pow((front - (y < 0.46 ? 1.15 - wash * 1.5 : paint * 1.5 - 0.25)) / 0.03, 2.0)) * uSeq.z * uLive;
      c.rgb = mix(c.rgb, under, covered);
      c.rgb += c.rgb * wet * 0.35;
    } else if (seqK == 2) {
      // Ignite: its highlights stream out from its heart; a ring of its own
      // colour widens across it.
      vec3 acc = vec3(0.0);
      for (int i = 1; i <= 10; i++) {
        vec2 sp = mix(src, f, float(i) / 10.0 * 0.45 * e);
        vec3 sc = at(sp).rgb;
        acc += sc * smoothstep(0.5, 0.85, seqLuma(sc));
      }
      c.rgb += acc / 10.0 * 1.3 * e;
      float ring = exp(-pow((rr - y * 1.3) / 0.07, 2.0)) * e;
      c.rgb += c.rgb * ring * 0.9;
    } else if (seqK == 5) {
      // Echo: a memory of the work swells out of its heart and fades.
      for (int i = 0; i < 2; i++) {
        float yy = fract(y + float(i) * 0.5);
        float s = 1.0 + yy * 0.45;
        vec2 ep = f + (p - f) / s;
        vec3 ec = at(ep).rgb;
        float w = (1.0 - yy) * smoothstep(0.0, 0.15, yy) * e * 0.5;
        c.rgb = 1.0 - (1.0 - c.rgb) * (1.0 - ec * w);
      }
    } else if (seqK == 6 || seqK == 10) {
      c.rgb *= 1.0 - seam * 0.55;
    } else if (seqK == 7 || seqK == 12) {
      // The ring's crest, the beat's flush: light from the pixel's own colour.
      c.rgb += c.rgb * -seam * (seqK == 7 ? 0.5 : 0.35);
    } else if (seqK == 11) {
      float hot = smoothstep(0.45, 0.85, seqLuma(c.rgb)) * e;
      c.rgb += c.rgb * vec3(0.55, 0.3, 0.08) * hot * (1.2 - p.y);
    } else if (seqK == 13) {
      // Glitter: its highlights catch the light, point by point.
      vec2 cell = floor(p * asp * 140.0);
      vec2 h = hash2(cell + uSeq.w * 17.0);
      float tw = pow(max(0.0, sin(t * (2.0 + h.y * 3.0) + h.x * 40.0)), 24.0);
      c.rgb += c.rgb * tw * smoothstep(0.5, 0.85, seqLuma(c.rgb)) * 2.2 * e;
    }
    c.rgb = min(c.rgb, vec3(1.0));
  }
  float a = mix(1.0, c.a, uCutout);
  if (a < 0.004) discard;
  gl_FragColor = vec4(c.rgb, a);
  #include <colorspace_fragment>
}
