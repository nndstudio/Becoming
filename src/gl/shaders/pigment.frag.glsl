// Artwork surface — fragment stage.
//
// FIDELITY RULE: at rest (uMix at 0 or 1, prelude complete, full presence) the
// output is one texture sample of the original artwork at its own UV — no
// channel split, no grain, no lighting, no flow, no edge erosion. Colour is
// decoded from sRGB and re-encoded by <colorspace_fragment>; tone mapping is
// off (Canvas `flat`). Pigment behaviour exists only while `motion` > 0.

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
uniform float uIntro;
uniform float uPresence;
uniform vec3 uAccent;

varying vec2 vUv;

void main() {
  float t = uTime;
  vec2 uv = vUv;
  vec2 sq = vec2(uv.x * uPlaneAspect, uv.y);

  float tw = sin(3.14159265 * clamp(uMix, 0.0, 1.0));
  float motion = max(tw, max(1.0 - uIntro, 1.0 - uPresence));

  // Pigment advection — only while changing state.
  if (motion > 0.0) uv += flowField(sq * 2.2, t * 0.06) * uFlow * 0.035 * motion;

  vec3 colA = texture2D(uTexA, artUv(uv, uCropA, uPlaneAspect, uAspectA)).rgb;
  vec3 col = colA;
  if (uMix > 0.0) {
    vec3 colB = texture2D(uTexB, artUv(uv, uCropB, uPlaneAspect, uAspectB)).rgb;
    // Organic dissolve keyed to the incoming work's tonal map: its darkest ink
    // bleeds in first, highlights last.
    float key = (fbm2(vec3(sq * 3.2, t * 0.03)) * 0.5 + 0.5) * 0.62 + luma(colB) * 0.38;
    float th = mix(-0.12, 1.12, uMix);
    float mB = 1.0 - smoothstep(th - 0.07, th + 0.07, key);
    col = mix(colA, colB, mB);
    float edge = (1.0 - smoothstep(0.0, 0.06, abs(key - th))) * tw;
    col += edge * mix(uAccent, vec3(1.0), 0.25) * 0.85;
  }

  // Wet-paper erosion — only while entering or leaving the void.
  float alpha = 1.0;
  float retreat = (1.0 - uPresence) * 0.56 + (1.0 - uIntro) * 0.5;
  if (retreat > 0.0) {
    float border = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float erosion = snoise(vec3(sq * 5.0, t * 0.05)) * 0.035 + snoise(vec3(sq * 17.0, 3.0)) * 0.008;
    alpha = smoothstep(0.0, 0.022, border + erosion * min(1.0, retreat * 8.0) - retreat);
  }

  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
