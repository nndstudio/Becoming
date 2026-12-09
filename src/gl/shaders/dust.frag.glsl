varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  // Soft, slightly irregular pigment grain rather than a perfect disc.
  float a = smoothstep(0.5, 0.1, d + sin(atan(c.y, c.x) * 3.0) * 0.04);
  if (a * vAlpha < 0.01) discard;
  gl_FragColor = vec4(vColor * 1.08, a * vAlpha);
  #include <colorspace_fragment>
}
