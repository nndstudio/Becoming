// Living pigment surface — fragment stage.
// Colour is advected through a slow flow field (ink in water), swirled by the
// pointer, split by scroll velocity, dissolved between artworks along the
// artworks' own tonal structure, and eroded at the edges like wet paper.

uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform vec4 uCropA;
uniform vec4 uCropB;
uniform float uAspectA;
uniform float uAspectB;
uniform float uPlaneAspect;
uniform float uMix;
uniform float uTime;
uniform float uFlow;
uniform float uRelief;
uniform float uIntro;
uniform float uPresence;
uniform float uVelocity;
uniform float uGrain;
uniform vec2 uPointer;
uniform float uPointerForce;
uniform vec3 uAccent;

varying vec2 vUv;
varying vec3 vViewPos;
varying float vLift;

vec3 sampleArt(sampler2D tex, vec2 uv, vec4 crop, float aspect, float split) {
  vec2 a = artUv(uv, crop, uPlaneAspect, aspect);
  vec2 o = vec2(split, 0.0);
  return vec3(
    texture2D(tex, a + o).r,
    texture2D(tex, a).g,
    texture2D(tex, a - o).b
  );
}

void main() {
  float t = uTime;
  vec2 uv = vUv;
  vec2 sq = vec2(uv.x * uPlaneAspect, uv.y);

  // Pointer swirl: rotate the pigment around the cursor.
  vec2 dp = (uv - uPointer) * vec2(uPlaneAspect, 1.0);
  float pd = length(dp);
  float swirl = exp(-pd * pd / 0.03) * 0.9 * uPointerForce;
  float cs = cos(swirl), sn = sin(swirl);
  vec2 rotated = vec2(cs * dp.x - sn * dp.y, sn * dp.x + cs * dp.y);
  uv = uPointer + rotated / vec2(uPlaneAspect, 1.0);

  // Slow pigment advection; stronger while transitioning or intro-ing.
  float tw = sin(3.14159265 * clamp(uMix, 0.0, 1.0));
  float agitation = uFlow * (0.006 + tw * 0.03 + (1.0 - uIntro) * 0.05);
  uv += flowField(sq * 2.2, t * 0.06) * agitation;

  float split = 0.0015 + abs(uVelocity) * 0.012 + tw * 0.006;
  vec3 colA = sampleArt(uTexA, uv, uCropA, uAspectA, split);
  vec3 colB = sampleArt(uTexB, uv, uCropB, uAspectB, split);

  // Organic dissolve keyed to the incoming artwork's tonal map:
  // its darkest ink bleeds in first, highlights bloom last.
  float lumB = luma(colB);
  float key = (fbm2(vec3(sq * 3.2, t * 0.03)) * 0.5 + 0.5) * 0.62 + lumB * 0.38;
  float th = mix(-0.12, 1.12, uMix);
  float mB = 1.0 - smoothstep(th - 0.07, th + 0.07, key);
  float edge = (1.0 - smoothstep(0.0, 0.06, abs(key - th))) * step(0.001, uMix) * step(uMix, 0.999);
  vec3 col = mix(colA, colB, mB);
  col += edge * mix(uAccent, vec3(1.0), 0.25) * 0.85;

  // Lighting from screen-space derivatives of the displaced surface.
  vec3 N = normalize(cross(dFdx(vViewPos), dFdy(vViewPos)));
  vec3 L = normalize(vec3(-0.45, 0.6, 0.65));
  vec3 V = normalize(-vViewPos);
  float diff = clamp(dot(N, L), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, N), V), 0.0, 1.0), 28.0);
  col *= 0.82 + 0.26 * diff;
  col += spec * 0.12 * uRelief;
  col += max(vLift, 0.0) * 0.12; // lifted pigment catches light

  // Wet-paper edges: erode from the border inwards as presence falls.
  float border = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float erosion = snoise(vec3(sq * 5.0, t * 0.05)) * 0.035 + snoise(vec3(sq * 17.0, 3.0)) * 0.008;
  float retreat = (1.0 - uPresence) * 0.56 + (1.0 - uIntro) * 0.5;
  float alpha = smoothstep(0.0, 0.022, border + erosion - retreat);
  // Pigment pooling at the eroding edge.
  float rim = smoothstep(0.05, 0.0, abs(border + erosion - retreat - 0.012)) * (1.0 - uPresence * uIntro);
  col = mix(col, col * 0.55 + uAccent * 0.25, rim * 0.6);

  // Film grain.
  float g = hash12(gl_FragCoord.xy + fract(t * 7.0) * 100.0) - 0.5;
  col += g * 0.045 * uGrain;

  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
