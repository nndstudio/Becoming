// Artwork surface — vertex stage.
//
// FIDELITY RULE: when an artwork is settled (no transition, prelude complete)
// this shader is an exact flat quad. Every deformation below is multiplied by
// `motion`, which is exactly 0 at rest.

uniform float uPlaneAspect;
uniform float uMix;
uniform float uTime;
uniform float uFlow;
uniform float uIntro;
uniform float uPresence;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = position;

  float tw = sin(3.14159265 * clamp(uMix, 0.0, 1.0));
  // Motion exists only while the work is changing state: between artworks,
  // condensing in the prelude, or eroding into / out of the void.
  float motion = max(tw, max(1.0 - uIntro, 1.0 - uPresence));

  if (motion > 0.0) {
    vec2 sq = vec2(uv.x * uPlaneAspect, uv.y);
    float n = fbm2(vec3(sq * 1.6, uTime * 0.07));
    pos.z += motion * (0.14 + n * 0.36) * uFlow;
    pos.xy += flowField(sq * 1.2, uTime * 0.05) * motion * 0.03 * uFlow;
  }

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
