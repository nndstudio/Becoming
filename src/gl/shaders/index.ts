import noise from './noise.glsl?raw'
import wallFrag from './wall.frag.glsl?raw'
import transitionFrag from './transition.frag.glsl?raw'
import stringVert from './string.vert.glsl?raw'
import lifeFrag from './life.frag.glsl?raw'

const withNoise = (src: string) => `${noise}\n${src}`

const worldVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

const uvVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/**
 * The artwork. One texture sample of the original at its own UV (a cut-out
 * keeps its own alpha): no lighting,
 * no grain, no distortion, no transparency. Crop is [u0, v0, u1, v1] in image
 * space with a top-left origin.
 */
const artFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec4 uCrop;
  uniform float uCutout;   // 1: a cut-out work keeps its own transparent ground
  varying vec2 vUv;
  void main() {
    vec2 uv = vec2(mix(uCrop.x, uCrop.z, vUv.x), mix(1.0 - uCrop.w, 1.0 - uCrop.y, vUv.y));
    vec4 c = texture2D(uMap, uv);
    float a = mix(1.0, c.a, uCutout);
    if (a < 0.004) discard;
    gl_FragColor = vec4(c.rgb, a);
    #include <colorspace_fragment>
  }
`

const edgeVertex = /* glsl */ `
  varying vec3 vNormalW;
  void main() {
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/** The mount's returns (its thickness), lit from the upper left. */
const edgeFragment = /* glsl */ `
  uniform vec3 uEdge;
  varying vec3 vNormalW;
  void main() {
    float l = 0.55 + 0.45 * clamp(dot(normalize(vNormalW), normalize(vec3(-0.5, 0.7, 0.5))), 0.0, 1.0);
    gl_FragColor = vec4(uEdge * l, 1.0);
    #include <colorspace_fragment>
  }
`

const stringFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlong;
  void main() {
    gl_FragColor = vec4(uColor, uOpacity);
    #include <colorspace_fragment>
  }
`

const flatVideoFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uScale;     // cover-fit: portion of the frame shown
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec2 uv = (vUv - 0.5) * uScale + 0.5;
    gl_FragColor = vec4(texture2D(uMap, uv).rgb * uOpacity, 1.0);
    #include <colorspace_fragment>
  }
`

/**
 * Pigment: one work giving way to the next as paint, for the passages
 * *between* works only (never a settled work). Each work is sampled at its
 * own rectangle; a noise front carries the second over the first, dragging
 * and pooling the paint along the front. uFlow = 0 (reduced motion) is a
 * plain cross-dissolve with no displacement.
 */
const pigmentFragment = /* glsl */ `
  uniform sampler2D uA;
  uniform sampler2D uB;
  uniform vec4 uRectA;     // centre xy, half size zw (plane units)
  uniform vec4 uRectB;
  uniform float uHasA;
  uniform vec2 uSize;
  uniform float uProgress; // 0: A, 1: B
  uniform float uTime;
  uniform float uFlow;
  uniform float uScale;    // noise scale: coarse, slow fronts for the long passage
  uniform float uDrag;     // how far paint is dragged along the front
  uniform float uSweep;    // 0: fronts everywhere; 1: a sweep from left to right
  varying vec2 vUv;

  vec4 sampleRect(sampler2D t, vec4 r, vec2 p) {
    vec2 uv = (p - r.xy) / (2.0 * r.zw) + 0.5;
    vec2 e = step(vec2(0.0), uv) * step(uv, vec2(1.0));
    return vec4(texture2D(t, clamp(uv, 0.0, 1.0)).rgb, e.x * e.y);
  }

  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float n = smoothstep(0.12, 0.88, fbm2(vec3(p * uScale, uTime * 0.04)) * 0.5 + 0.5);
    n = mix(n, vUv.x, uSweep);
    float edge = 0.16;
    float k = uProgress * (1.0 + 2.0 * edge) - edge;
    float m = mix(uProgress, 1.0 - smoothstep(k - edge, k + edge, n), uFlow);
    float band = clamp(m * (1.0 - m) * 4.0, 0.0, 1.0) * uFlow;
    vec2 d = flowField(p * uScale * 0.8, uTime * 0.06) * band * uDrag;
    vec4 a = sampleRect(uA, uRectA, p + d);
    a.a *= uHasA;
    vec4 b = sampleRect(uB, uRectB, p - d * 0.7);
    vec3 col = mix(a.rgb, b.rgb, m);
    // Paint gathers at the front: a little deeper, a little richer.
    float l = luma(col);
    col = mix(vec3(l), col, 1.0 + band * 0.35) * (1.0 - band * 0.22);
    float alpha = mix(a.a, b.a, m);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

/**
 * "Jesus is King", brought to life at the artist's request (2026-12-09).
 * Only the poster's own pixels — nothing is painted in:
 *   - the figure in the oval breathes and floats a little in depth, leaning
 *     towards the visitor's pointer (a smooth warp that fades to nothing at
 *     the oval's frame, so the ornament never moves)
 *   - the rays of the halo turn slowly behind the head, and carry waves of light
 *   - the sunburst at the foot turns the other way, and pulses
 *   - a glint travels across the lettering JESUS IS KING; the stars catch the light
 * With Sound on, the music lifts the light. uLive = 0 is the still poster.
 */
const kingFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec4 uCrop;
  uniform float uCutout;
  uniform float uTime;
  uniform float uLive;
  uniform float uAudio;
  uniform vec2 uLean;      // pointer, -1..1
  varying vec2 vUv;

  const float AR = 1.5;    // the poster's height / width (1535 / 1024)
  const vec2 HALO = vec2(0.505, 0.445);
  const vec2 HEAD = vec2(0.5, 0.37);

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
  // Warm rays: orange to gold, saturated — not the blood red, not the ink, not the cream.
  float rayness(vec3 c) {
    vec3 q = hsl(c);
    return smoothstep(14.0, 22.0, q.x) * (1.0 - smoothstep(48.0, 58.0, q.x)) * smoothstep(0.45, 0.7, q.y) * smoothstep(0.3, 0.45, q.z);
  }
  vec3 at(vec2 p) { return texture2D(uMap, vec2(p.x, 1.0 - p.y)).rgb; }   // image space, y down
  vec2 rotate(vec2 p, vec2 o, float a) {
    vec2 d = (p - o) * vec2(1.0, AR);
    d = mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
    return o + d / vec2(1.0, AR);
  }

  void main() {
    vec2 uv = vec2(mix(uCrop.x, uCrop.z, vUv.x), mix(1.0 - uCrop.w, 1.0 - uCrop.y, vUv.y));
    vec2 p = vec2(uv.x, 1.0 - uv.y);
    vec3 c = at(p);
    if (uLive > 0.0) {
      float t = uTime;
      float e = length((p - HALO) / vec2(0.255, 0.245));       // 1 at the oval's frame
      float inside = 1.0 - smoothstep(0.72, 0.95, e);
      // The figure breathes (a slow swell about the head) and leans.
      float breath = 0.012 * sin(t * 0.55) * uLive;
      vec2 lean = (vec2(sin(t * 0.31), cos(t * 0.23)) * 0.004 + uLean * vec2(0.007, -0.005)) * uLive;
      vec2 src = HEAD + (p - HEAD) / (1.0 + breath * inside) - lean * inside;
      vec3 f = at(src);
      // The halo's rays turn behind the head: a ray pixel takes the colour of
      // the ray that has turned into its place (only ray onto ray).
      // Around the head and shoulders only: below them are the hair and the hand.
      float ring = smoothstep(0.35, 0.55, e) * (1.0 - smoothstep(0.9, 0.97, e)) * (1.0 - smoothstep(0.5, 0.56, p.y));
      vec2 turned = rotate(src, HEAD, t * 0.05 * uLive);
      vec3 rc = at(turned);
      float swap = ring * step(0.6, rayness(f)) * step(0.6, rayness(rc));
      c = mix(f, rc, swap);
      // The sunburst at the foot turns the other way.
      float foot = smoothstep(0.865, 0.885, p.y);
      vec2 bo = vec2(0.5, 1.08);
      vec3 bc = at(rotate(p, bo, -t * 0.035 * uLive));
      c = mix(c, bc, foot * step(0.6, rayness(c)) * step(0.6, rayness(bc)));

      float amp = 0.16 + 0.18 * uAudio;
      float rays = rayness(c);
      float r = length((p - HEAD) * vec2(1.0, AR));
      float lift = rays * ring * (sin(r * 26.0 - t * 1.8) * 0.5 + 0.15) * amp;
      float rb = length((p - bo) * vec2(1.0, AR));
      lift += rays * foot * (sin(rb * 20.0 - t * 1.4) * 0.5 + 0.15) * amp;
      // A glint across the lettering (cream letters inside the banner).
      vec3 q = hsl(c);
      float banner = step(0.12, p.x) * step(p.x, 0.88) * smoothstep(0.705, 0.715, p.y) * (1.0 - smoothstep(0.805, 0.815, p.y));
      float cream = smoothstep(0.62, 0.78, q.z) * (1.0 - smoothstep(0.35, 0.6, q.y));
      float phase = mod(t * 0.2, 1.6) - 0.3;
      float band = exp(-pow((p.x + (p.y - 0.76) * 0.6 - phase) / 0.04, 2.0));
      lift += banner * cream * band * 0.45;
      // The red stars catch the light in turn.
      float red = (1.0 - smoothstep(8.0, 14.0, q.x)) * smoothstep(0.55, 0.75, q.y) * smoothstep(0.3, 0.42, q.z);
      float stars = smoothstep(0.66, 0.69, p.y) * (1.0 - smoothstep(0.86, 0.87, p.y));
      lift += red * stars * (0.5 + 0.5 * sin(t * 2.4 + p.x * 40.0)) * 0.22;
      c = min(c + c * lift * uLive, vec3(1.0));
    }
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`

export const shaders = {
  king: { fragment: kingFragment },
  /** Every living work (content/life.ts recipes). */
  life: { fragment: withNoise(lifeFrag) },
  pigment: { vertex: uvVertex, fragment: withNoise(pigmentFragment) },
  wall: { vertex: worldVertex, fragment: withNoise(wallFrag) },
  art: { vertex: uvVertex, fragment: artFragment },
  edge: { vertex: edgeVertex, fragment: edgeFragment },
  transition: { vertex: uvVertex, fragment: withNoise(transitionFrag) },
  string: { vertex: stringVert, fragment: stringFragment },
  video: { vertex: uvVertex, fragment: flatVideoFragment },
}
