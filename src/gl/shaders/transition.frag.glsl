// The organic transition between two chapters' finished frames.
// An ink stain spreads from the point of the gesture across the outgoing
// frame; its wet front carries the incoming chapter's ink colour and pulls the
// outgoing image slightly with it. Runs only while the director travels: a
// settled chapter is drawn straight to the screen, never through this pass.

uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform float uT;
uniform vec2 uOrigin;
uniform float uAspect;
uniform vec3 uInk;
uniform float uTime;

varying vec2 vUv;

void main() {
  vec2 q = vec2(vUv.x * uAspect, vUv.y);
  vec2 o = vec2(uOrigin.x * uAspect, uOrigin.y);
  float d = length(q - o);
  // Fibres of the paper: large-scale billow plus fine capillary detail.
  float n = fbm2(vec3(q * 1.6, uTime * 0.04)) * 0.32 + snoise(vec3(q * 11.0, 2.0)) * 0.035;
  float field = d + n;

  float t = uT * uT * (3.0 - 2.0 * uT);
  float reach = length(vec2(max(uOrigin.x, 1.0 - uOrigin.x) * uAspect, max(uOrigin.y, 1.0 - uOrigin.y))) + 0.45;
  float front = mix(-0.4, reach, t);

  float inside = 1.0 - smoothstep(front - 0.012, front + 0.012, field);
  float wet = exp(-pow((field - front) / 0.06, 2.0)) * (1.0 - smoothstep(0.85, 1.0, uT));

  vec2 dir = (q - o) / max(d, 1e-4);
  vec2 pull = vec2(dir.x / uAspect, dir.y) * 0.018 * wet;
  vec3 a = texture2D(uFrom, vUv - pull).rgb;
  vec3 b = texture2D(uTo, vUv).rgb;

  vec3 col = mix(a, b, inside);
  col = mix(col, uInk, wet * 0.62);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
