// A taut string as a thin ribbon. Its displacement is a real standing wave:
// the plucked triangle shape decomposed into harmonics, each ringing at its
// own frequency and decaying, plus sympathetic motion from the soundtrack.

uniform float uSince;      // seconds since the pluck
uniform float uPos;        // pluck position along the string, 0..1
uniform float uAmp;        // world amplitude of the pluck
uniform float uAudio;      // sympathetic vibration from the audio engine
uniform float uTime;
uniform float uThickness;

varying float vAlong;

void main() {
  float x = uv.x;
  float y = 0.0;
  float p = clamp(uPos, 0.04, 0.96);
  for (int k = 1; k <= 9; k++) {
    float n = float(k);
    float an = 2.0 * sin(n * 3.14159265 * p) / (n * n * 3.14159265 * 3.14159265 * p * (1.0 - p));
    float w = 2.0 * 3.14159265 * (5.2 * n);   // slowed for the eye, harmonic ratios kept
    float decay = exp(-uSince * (0.9 + 0.35 * n));
    y += an * sin(n * 3.14159265 * x) * cos(w * uSince) * decay;
  }
  y *= uAmp;
  y += uAudio * 0.02 * sin(3.14159265 * x) * sin(uTime * 31.0) + uAudio * 0.008 * sin(6.2831853 * x) * sin(uTime * 47.0);
  vec3 pos = position;
  pos.y = pos.y * uThickness + y;
  vAlong = x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
