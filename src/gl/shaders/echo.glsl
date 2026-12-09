// Echo layer — a huge, out-of-focus colour field of the current artwork, far
// behind it. It gives the room a second depth plane that parallaxes against the
// sharp surface whenever the camera moves.

uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform vec4 uCropA;
uniform vec4 uCropB;
uniform float uAspectA;
uniform float uAspectB;
uniform float uPlaneAspect;
uniform float uMix;
uniform float uTime;
uniform float uPresence;
uniform float uStrength;

varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  vec2 sq = vec2(uv.x * uPlaneAspect, uv.y);
  uv += flowField(sq * 0.8, uTime * 0.02) * 0.02;
  vec3 a = textureLod(uTexA, artUv(uv, uCropA, uPlaneAspect, uAspectA), 6.0).rgb;
  vec3 b = textureLod(uTexB, artUv(uv, uCropB, uPlaneAspect, uAspectB), 6.0).rgb;
  vec3 col = mix(a, b, smoothstep(0.0, 1.0, uMix));
  vec2 c = vUv - 0.5;
  float mask = smoothstep(0.5, 0.05, length(c * vec2(1.0, 1.1)) + snoise(vec3(sq * 1.5, uTime * 0.03)) * 0.06);
  gl_FragColor = vec4(col, mask * uStrength * uPresence);
  #include <colorspace_fragment>
}
