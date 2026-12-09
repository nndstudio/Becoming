// The wall of a chapter's room: an independent environmental layer.
// Palette, controlled light, the soft shadows of hung works, and — per
// chapter — a raking spotlight that reveals an engraved pattern (I explore)
// or a shaft of light from above (I believe). Never drawn over an artwork.

uniform vec3 uTop;
uniform vec3 uBottom;
uniform float uSpan;        // world height over which the gradient runs
uniform float uLight;       // ambient exhibition light 0..1
uniform vec4 uArts[12];      // hung works: centre xy, half size xy (world)
uniform int uArtCount;
uniform vec2 uShadowOffset;
uniform float uShadow;
uniform vec4 uPool;         // xy centre, z radius, w gain — a light pool
uniform vec3 uPoolColor;    // its colour (white: plain light; a work's own colours)
uniform vec4 uSpot;         // xy centre, z radius, w gain — the moving light
uniform float uPattern;     // engraved pattern visibility inside the spot
uniform vec4 uShaft;        // x centre, y half-width, z top, w gain
uniform vec4 uWindow;       // sunlight through a window: xy centre, zw half size
uniform float uWindowGain;
uniform vec3 uWindowColor;  // the light's colour (afternoon, low sun)
uniform vec2 uSlide;        // x: offset, y: period — panes passing (a moving bus); y = 0: one window
uniform vec4 uArch;         // church light: xy base of the middle lancet, z half-width, w height
uniform float uArchGain;
uniform vec4 uHorizon;      // x: horizon height, y: softness, z: gain
uniform vec3 uSea;          // tone below the horizon
uniform float uTime;

varying vec3 vWorld;

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

// An eight-fold rosette lattice, cut as fine lines into plaster.
float engraving(vec2 p) {
  vec2 cell = fract(p * 0.9) - 0.5;
  float r = length(cell);
  float a = atan(cell.y, cell.x);
  float petal = abs(r - 0.28 - 0.07 * cos(a * 8.0));
  float ring = abs(r - 0.47);
  float diag = abs(abs(cell.x) - abs(cell.y)) * 0.7071;
  float d = min(min(petal, ring), diag);
  float w = fwidth(d) * 1.2 + 0.004;
  return 1.0 - smoothstep(0.0, w, d);
}

void main() {
  vec2 p = vWorld.xy;
  float g = smoothstep(-uSpan, uSpan, p.y);
  vec3 base = mix(uBottom, uTop, g);

  // Ambient: slightly darker towards the room's edges.
  float vign = exp(-dot(p, p) / (uSpan * uSpan * 6.0));
  vec3 col = base * mix(1.0, 0.82 + 0.18 * vign, uLight);

  // A pool of light (above a work, or under the one the visitor points at).
  float dp = length((p - uPool.xy) / vec2(1.3, 1.0)) / max(uPool.z, 1e-3);
  col *= 1.0 + uPool.w * exp(-dp * dp * 1.6) * uPoolColor;

  // The visitor's light, raking across the wall.
  float ds = length(p - uSpot.xy) / max(uSpot.z, 1e-3);
  float spot = exp(-ds * ds * 2.2) * uSpot.w;
  col *= 1.0 + spot * 0.55;
  col *= 1.0 - engraving(p) * spot * uPattern * 0.32;

  // A shaft from above: soft-edged, strongest high on the wall.
  float sx = 1.0 - smoothstep(uShaft.y * 0.55, uShaft.y, abs(p.x - uShaft.x));
  float sy = smoothstep(uShaft.z - uSpan * 2.4, uShaft.z, p.y);
  col *= 1.0 + sx * sy * uShaft.w * 0.42;

  // Late sunlight through a tall window, slanting across the wall: four
  // panes, soft edges, a slow drift of leaves outside. Light only, no image.
  if (uWindowGain > 0.0) {
    vec2 wp = p - uWindow.xy;
    wp.x -= wp.y * 0.32;
    float run = 1.0;
    if (uSlide.y > 0.0) {
      // A row of panes sliding past, fading out towards the ends of the wall.
      run = 1.0 - smoothstep(uSlide.y * 1.2, uSlide.y * 2.6, abs(wp.x));
      wp.x = mod(wp.x + uSlide.x, uSlide.y) - uSlide.y * 0.5;
    }
    vec2 wq = wp / uWindow.zw;
    float frame = max(abs(wq.x), abs(wq.y));
    float lit = 1.0 - smoothstep(0.86, 1.04, frame);
    float bars = smoothstep(0.015, 0.05, abs(wq.x)) * smoothstep(0.015, 0.05, abs(wq.y - 0.18));
    float leaves = 0.86 + 0.14 * snoise(vec3(p * 0.9, uTime * 0.07));
    col *= 1.0 + uWindowGain * 0.42 * lit * bars * leaves * run * uWindowColor;
  }

  // Light through three tall lancet windows, as in a quiet church: soft,
  // slanting, the middle one tallest. Light only, no image.
  if (uArchGain > 0.0) {
    vec2 ap = p - uArch.xy;
    ap.x -= ap.y * 0.22;
    float lit = 0.0;
    for (int i = -1; i <= 1; i++) {
      float hw = uArch.z * (i == 0 ? 1.0 : 0.78);
      float h = uArch.w * (i == 0 ? 1.0 : 0.82);
      vec2 q = ap - vec2(float(i) * uArch.z * 2.9, 0.0);
      float body = sdBox(q - vec2(0.0, h * 0.5), vec2(hw, h * 0.5));
      vec2 a = q - vec2(0.0, h);
      float arch = max(max(length(a - vec2(hw, 0.0)), length(a + vec2(hw, 0.0))) - 2.0 * hw, -a.y);
      float d = min(body, arch);
      float mull = 1.0 - (1.0 - smoothstep(0.004, 0.02, abs(q.x))) * step(q.y, h) * 0.6;
      lit = max(lit, (1.0 - smoothstep(-0.03, 0.07, d)) * mull);
    }
    float air = 0.9 + 0.1 * snoise(vec3(p * 0.7, uTime * 0.05));
    col *= 1.0 + uArchGain * 0.5 * lit * air * vec3(1.0, 0.96, 0.86);
  }

  // A horizon: the lower wall takes the tone of open water, a bright seam between.
  if (uHorizon.z > 0.0) {
    // Water: pale and hazy at the horizon, deepening towards the viewer, with
    // slow, very low-contrast swells of reflected light. No hard edge.
    float d = uHorizon.x - p.y;
    float below = smoothstep(-uHorizon.y, uHorizon.y * 2.5, d);
    float depth = smoothstep(0.0, 1.1, d);
    vec3 sea = mix(mix(col, uSea, 0.55) * 1.12, uSea * 0.86, depth);
    float swell = sin(p.y * 30.0 / (0.3 + depth) + uTime * 0.35 + sin(p.x * 1.7 + uTime * 0.11) * 1.4);
    sea *= 1.0 + swell * 0.012 * (1.0 - depth * 0.6);
    col = mix(col, sea, below * uHorizon.z);
    col *= 1.0 + exp(-pow((p.y - uHorizon.x) / 0.09, 2.0)) * 0.08 * uHorizon.z;
  }

  // Hung works cast soft shadows (offset down-right) and contact shadows.
  float shade = 0.0;
  for (int i = 0; i < 12; i++) {
    if (i >= uArtCount) break;
    vec2 c = uArts[i].xy;
    vec2 h = uArts[i].zw;
    float sd = sdBox(p - c - uShadowOffset, h * 1.01);
    float s = (1.0 - smoothstep(-0.08, 0.5, sd)) * 0.3;
    s += (1.0 - smoothstep(-0.02, 0.1, sdBox(p - c - uShadowOffset * 0.35, h))) * 0.16;
    shade = max(shade, s);
  }
  col *= 1.0 - shade * uShadow;

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
