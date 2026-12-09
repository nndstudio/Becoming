// Pigment dust: thousands of motes that borrow their colour from the artwork
// they float in front of. They drift on a flow field, scatter in transitions,
// gather into a cloud in the void, and part around the pointer.

attribute vec4 aSeed; // xyz = home position in unit volume, w = random

uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform vec4 uCropA;
uniform vec4 uCropB;
uniform float uAspectA;
uniform float uAspectB;
uniform float uPlaneAspect;
uniform float uMix;
uniform float uTime;
uniform float uDust;
uniform float uIntro;
uniform float uVelocity;
uniform float uPixelRatio;
uniform vec3 uPlaneCenter;
uniform vec2 uPlaneSize;
uniform vec2 uVolume;      // world-space spread (x, y)
uniform vec3 uPointerWorld;
uniform float uPointerForce;
uniform float uTunnel;      // 1 = motes strung along the prelude flight path

varying vec3 vColor;
varying float vAlpha;

void main() {
  float t = uTime;
  float r = aSeed.w;
  float tw = sin(3.14159265 * clamp(uMix, 0.0, 1.0));

  // Half the motes hug the artwork, half fill the room.
  float hug = step(0.5, r);
  vec3 home = vec3(
    mix(aSeed.x * uVolume.x, uPlaneCenter.x + aSeed.x * uPlaneSize.x * 0.62, hug),
    mix(aSeed.y * uVolume.y, uPlaneCenter.y + aSeed.y * uPlaneSize.y * 0.62, hug),
    mix(aSeed.z * 2.2 - 0.6, aSeed.z * 0.7 + 0.05, hug)
  );

  // Prelude: the motes line a long corridor the camera flies down, then
  // collapse into the room as the story begins.
  vec3 tunnel = vec3(aSeed.x * 3.4, aSeed.y * 2.3, aSeed.z * 36.0 - 2.0);
  home = mix(home, tunnel, uTunnel);

  vec3 pos = home;
  vec2 f = flowField(pos.xy * 0.45 + r * 4.0, t * 0.035 + r);
  pos.xy += f * (0.12 + tw * 0.45 + (1.0 - uIntro) * 0.6);
  pos.z += snoise(vec3(pos.xy * 0.6, t * 0.05 + r * 9.0)) * (0.25 + tw * 0.8);
  pos.y += uVelocity * (0.4 + r) * -0.35;

  // Part around the pointer.
  vec3 away = pos - uPointerWorld;
  float pd = length(away.xy);
  pos.xy += normalize(away.xy + 1e-4) * exp(-pd * pd / 0.12) * 0.35 * uPointerForce;

  // Colour sampled from whichever artwork is behind the mote.
  vec2 puv = clamp((pos.xy - uPlaneCenter.xy) / uPlaneSize + 0.5, 0.0, 1.0);
  vec3 ca = textureLod(uTexA, artUv(puv, uCropA, uPlaneAspect, uAspectA), 2.0).rgb;
  vec3 cb = textureLod(uTexB, artUv(puv, uCropB, uPlaneAspect, uAspectB), 2.0).rgb;
  vColor = mix(ca, cb, smoothstep(0.2, 0.8, uMix));

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  float twinkle = 0.55 + 0.45 * sin(t * (0.6 + r * 1.7) + r * 40.0);
  float density = step(r * 0.999, uDust + tw * 0.4);
  vAlpha = density * twinkle * (0.35 + 0.65 * uIntro + tw * 0.5);
  float size = mix(1.2, 4.8, pow(fract(r * 13.7), 3.0)) * (1.0 + tw * 0.8);
  gl_PointSize = size * uPixelRatio * (5.5 / max(-mv.z, 0.5));
}
