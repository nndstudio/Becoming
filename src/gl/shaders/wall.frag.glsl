// The gallery wall — an independent environmental layer behind the artwork.
// It carries the palette of each world, a controlled light pool and the soft
// shadow cast by the mounted work, so dimensionality comes from space and
// light, never from altering the artwork itself.

uniform vec3 uTopA;
uniform vec3 uBottomA;
uniform vec3 uTopB;
uniform vec3 uBottomB;
uniform float uMix;
uniform float uTime;
uniform vec2 uArtCenter;   // world xy of the artwork
uniform vec2 uArtHalf;     // world half-size of the artwork
uniform float uArtPresence;
uniform float uLight;      // 0 = unlit void (prelude), 1 = exhibition lighting
uniform vec2 uShadowOffset;

varying vec3 vWorld;

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

void main() {
  vec2 p = vWorld.xy;

  // World change: a slow, noisy tide across the wall.
  float sweep = (p.y * 0.08 + p.x * 0.05) + 0.5 + snoise(vec3(p * 0.18, uTime * 0.03)) * 0.12;
  float m = smoothstep(sweep - 0.22, sweep + 0.22, uMix * 1.5 - 0.25);
  float g = smoothstep(-6.0, 6.0, p.y);
  vec3 base = mix(mix(uBottomA, uTopA, g), mix(uBottomB, uTopB, g), m);

  // Controlled lighting: a broad pool above and around the work, falling off
  // into the room. Applied to the wall only.
  float r = max(uArtHalf.x, uArtHalf.y);
  vec2 lc = uArtCenter + vec2(0.0, uArtHalf.y * 0.55);
  float d = length((p - lc) / vec2(1.25, 1.0));
  float pool = exp(-(d * d) / (r * r * 3.2));
  float falloff = exp(-(length(p - uArtCenter) * length(p - uArtCenter)) / (r * r * 28.0));
  vec3 col = base * mix(1.0, 0.74 + 0.2 * falloff + 0.16 * pool, uLight);

  // Cast shadow of the floating panel: soft, offset down-right.
  float sd = sdBox(p - uArtCenter - uShadowOffset, uArtHalf * 1.01);
  float shadow = (1.0 - smoothstep(-0.08, 0.55, sd)) * 0.34;
  float contact = (1.0 - smoothstep(-0.02, 0.12, sdBox(p - uArtCenter - uShadowOffset * 0.35, uArtHalf))) * 0.18;
  col *= 1.0 - (shadow + contact) * uArtPresence * uLight;

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
