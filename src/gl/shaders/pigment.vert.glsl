// Living pigment surface — vertex stage.
// The artwork's own luminance becomes relief: bright pigment lifts towards the
// viewer, dark ink settles back. Noise keeps the sheet breathing, the pointer
// presses a soft bulge + ripple into it, and transitions make it billow.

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
uniform float uVelocity;
uniform vec2 uPointer;       // plane UV
uniform float uPointerForce; // 0..1

varying vec2 vUv;
varying vec3 vViewPos;
varying float vLift;

void main() {
  vUv = uv;
  vec2 uvA = artUv(uv, uCropA, uPlaneAspect, uAspectA);
  vec2 uvB = artUv(uv, uCropB, uPlaneAspect, uAspectB);
  // Low mip for a softer relief map (avoids per-texel spikes).
  float lumA = luma(textureLod(uTexA, uvA, 3.0).rgb);
  float lumB = luma(textureLod(uTexB, uvB, 3.0).rgb);
  float lum = mix(lumA, lumB, smoothstep(0.0, 1.0, uMix));

  float t = uTime;
  vec3 pos = position;
  vec2 sq = vec2(uv.x * uPlaneAspect, uv.y);
  float n = fbm2(vec3(sq * 1.6, t * 0.07));

  // 1. Pigment relief.
  float z = (lum - 0.45) * uRelief * 0.32;
  // 2. Breathing sheet.
  z += n * 0.06 * uFlow;
  // 3. Transition billow: the surface lifts and scatters mid-transition.
  float tw = sin(3.14159265 * clamp(uMix, 0.0, 1.0));
  z += tw * (0.18 + n * 0.45);
  pos.xy += flowField(sq * 1.2, t * 0.05) * tw * 0.035;
  // 4. Intro: pigment condenses out of a scattered cloud.
  float scatter = 1.0 - uIntro;
  z += scatter * (n * 0.9 + 0.25);
  pos.xy += flowField(sq * 0.9 + 3.0, t * 0.04) * scatter * 0.12;
  // 5. Scroll inertia bends the sheet like paper in a draught.
  z += uVelocity * (uv.y - 0.5) * (uv.y - 0.5) * -0.9;
  // 6. Pointer: soft press + travelling ripple.
  vec2 dp = (uv - uPointer) * vec2(uPlaneAspect, 1.0);
  float d = length(dp);
  z += exp(-d * d / 0.018) * 0.16 * uPointerForce;
  z += sin(d * 38.0 - t * 5.0) * exp(-d * 5.5) * 0.018 * uPointerForce;

  pos.z += z;
  vLift = z;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  vViewPos = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
