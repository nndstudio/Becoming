// Full-screen atmosphere behind the artwork: the palette of each environment
// as a living gradient, with slow pigment blooms and a lens vignette.

uniform vec3 uTopA;
uniform vec3 uBottomA;
uniform vec3 uTopB;
uniform vec3 uBottomB;
uniform vec3 uAccent;
uniform float uMix;
uniform float uTime;
uniform float uGrain;
uniform float uBloom;
uniform vec2 uResolution;

varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 sq = vec2(uv.x * aspect, uv.y);

  // Environment cross-fade, swept diagonally with a noisy front so the change
  // of world feels like a tide of colour rather than a fade.
  float sweep = (uv.y * 0.6 + uv.x * 0.4) + snoise(vec3(sq * 1.4, uTime * 0.03)) * 0.18;
  float m = smoothstep(sweep - 0.25, sweep + 0.25, uMix * 1.5 - 0.25);
  vec3 top = mix(uTopA, uTopB, m);
  vec3 bottom = mix(uBottomA, uBottomB, m);
  vec3 col = mix(bottom, top, smoothstep(0.0, 1.0, uv.y));

  // Pigment blooms drifting in the air.
  float b = fbm2(vec3(sq * 0.9, uTime * 0.02));
  col = mix(col, uAccent, smoothstep(0.35, 0.95, b) * 0.12 * uBloom);

  // Vignette.
  vec2 v = uv - 0.5;
  col *= 1.0 - dot(v, v) * 0.55;

  col += (hash12(gl_FragCoord.xy + fract(uTime * 3.0) * 71.0) - 0.5) * 0.03 * uGrain;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
