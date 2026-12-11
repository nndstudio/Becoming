/**
 * Treated works (the artist, 2026-12-11: "use those images as backgrounds and
 * give them treatments … I don't just want square images next to the
 * stories"). A work is the whole frame: the picture, larger than the screen
 * where it needs to be, its edges dissolving into a wash of itself (its own
 * pixels, enlarged and softened through the mipmaps, so it is never a box),
 * with a treatment of light:
 *
 *  - 'night'  (dark paintings: The Descent, The Resurrection): the painting in
 *    its darkness, its lights blooming, slow rays from its halo, fine grain.
 *  - 'wash'   (the watercolour Jesus): its colours bleed out across the frame
 *    as a wash on paper, breathing, the paper's tooth over the soft pixels.
 *  - 'gold'   (works in black ink on paper: the Lion of Juda, the dove and
 *    crown): the ink turned to gold lines on black, glowing, a light passing
 *    along the lines (as in Chapter III).
 *  - 'print'  (drawings in graphite): the drawing as drawn, toned like a warm
 *    print (umber shadows, cream lights), its paper falling into darkness
 *    towards the frame's edges, a slow light crossing it.
 *
 * Only colour and light are treated: nothing is displaced, so faces and
 * lettering keep their drawing.
 */
import * as THREE from 'three'
import type { ArtworkId } from '../../content/story'

export type TreatMode = 'night' | 'wash' | 'gold' | 'print'

/** A treated work: its mode, its heart in image space (y down), and how tall it stands (1 = the frame's height). */
export interface Treat {
  mode: TreatMode
  x: number
  y: number
  size: number
  /** On tall screens. */
  sizeTall?: number
}

export type Treats = Partial<Record<ArtworkId, Treat>>

const MODES: Record<TreatMode, number> = { night: 0, wash: 1, gold: 2, print: 3 }
export const modeOf = (t: Treat) => MODES[t.mode]

export function createTreated() {
  const u = {
    uMap: { value: null as THREE.Texture | null },
    uCrop: { value: new THREE.Vector4(0, 0, 1, 1) },
    uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, // x0, y0, w, h in screen fractions, y down
    uHeart: { value: new THREE.Vector2(0.64, 0.46) },
    uMode: { value: 0 },
    uTime: { value: 0 },
    uAspect: { value: 1.6 },
    uOpen: { value: 1 },
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
uniform sampler2D uMap; uniform vec4 uCrop, uRect; uniform vec2 uHeart;
uniform float uMode, uTime, uAspect, uOpen;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
vec2 toCrop(vec2 iuv){ return vec2(mix(uCrop.x, uCrop.z, iuv.x), 1.0 - mix(uCrop.y, uCrop.w, iuv.y)); }
vec3 art(vec2 iuv, float bias){ return texture2D(uMap, toCrop(clamp(iuv, 0.0, 1.0)), bias).rgb; }
float luma(vec3 c){ return dot(sqrt(max(c, 0.0)), vec3(0.299, 0.587, 0.114)); }

void main(){
  vec2 s = vec2(vUv.x, 1.0 - vUv.y);               // screen, y down
  vec2 iuv = (s - uRect.xy) / uRect.zw;            // the work
  // The wash: the same work, the whole frame, enlarged and softened.
  vec2 wuv = (uHeart - uRect.xy) / uRect.zw + (s - uHeart) * 0.6 / uRect.zw;
  float drift = uTime * 0.02;
  // Edges dissolve, broken by a slow noise so the line is never straight.
  vec2 e = min(iuv, 1.0 - iuv);
  float edge = min(e.x * uRect.z * uAspect, e.y * uRect.w);
  float n = fbm(s * vec2(uAspect, 1.0) * 3.0 + drift);
  float inside = smoothstep(0.0, 0.16, edge + (n - 0.5) * 0.08);

  vec3 c;
  if (uMode < 0.5) {
    // Night: the painting in its darkness; its lights bloom and throw rays.
    vec3 w = art(wuv, 6.0) * 0.28;
    vec3 p = art(iuv, 0.0);
    vec3 b = art(iuv, 3.5);
    float hi = smoothstep(0.35, 0.8, luma(b));
    p += b * hi * 0.55;
    c = mix(w, p, inside);
    // Rays from the heart of the light, turning slowly.
    vec2 d = (s - uHeart) * vec2(uAspect, 1.0);
    float ang = atan(d.y, d.x);
    float r = length(d);
    float rays = mix(vnoise(vec2(ang * 5.0, uTime * 0.05)), vnoise(vec2(ang * 11.0 + 3.0, -uTime * 0.04)), 0.5);
    rays = smoothstep(0.35, 1.0, rays) * exp(-r * 2.2) * smoothstep(0.02, 0.3, r) * 0.16;
    // and a soft glow where the light is
    float glow = exp(-r * r * 9.0) * 0.06;
    c += vec3(1.0, 0.72, 0.34) * (rays + glow);
    c *= vec3(1.06, 1.0, 0.9);
  } else if (uMode < 1.5) {
    // Wash: colours bleed out across wet paper.
    vec2 wob = vec2(fbm(s * 4.0 + drift), fbm(s * 4.0 - drift + 7.0)) - 0.5;
    vec3 w = art(wuv + wob * 0.06, 5.5);
    w = mix(vec3(luma(w)), w, 1.35);
    vec3 paper = vec3(0.93, 0.9, 0.84);
    float bloom = smoothstep(0.25, 0.75, fbm(s * vec2(uAspect, 1.0) * 2.2 + drift * 0.6));
    w = mix(paper * w * 1.25, w, 0.35 + 0.4 * bloom);
    vec3 p = art(iuv, 0.0);
    p = mix(p, art(iuv, 2.0), 0.25);
    c = mix(w * 0.82, p, inside);
    float tooth = vnoise(s * vec2(uAspect, 1.0) * 420.0) * 0.5 + vnoise(s * vec2(uAspect, 1.0) * 90.0) * 0.5;
    c *= 0.94 + 0.08 * tooth;
  } else if (uMode > 2.5) {
    // Print: the drawing toned warm, the paper sinking into the dark.
    float l = luma(art(iuv, 0.0));
    vec3 tone = mix(vec3(0.05, 0.035, 0.02), vec3(0.93, 0.83, 0.64), smoothstep(0.05, 0.95, l));
    float wl = luma(art(wuv, 6.0));
    vec3 w = mix(vec3(0.02, 0.015, 0.01), vec3(0.3, 0.24, 0.16), wl) * 0.5;
    vec2 d = (s - uHeart) * vec2(uAspect, 1.0);
    float lit = exp(-dot(d, d) * 2.2);
    float sweep = exp(-pow((s.x - s.y * 0.3) - fract(uTime * 0.03) * 2.4 + 0.5, 2.0) * 14.0);
    vec3 p = tone * (0.35 + 0.75 * lit) * (1.0 + 0.18 * sweep);
    c = pow(mix(w, p, inside), vec3(2.2));
  } else {
    // Gold: the ink becomes gold lines on black.
    float ink = 1.0 - smoothstep(0.25, 0.75, luma(art(iuv, 0.0)));
    float soft = 1.0 - smoothstep(0.25, 0.75, luma(art(iuv, 2.5)));
    float wink = 1.0 - smoothstep(0.2, 0.8, luma(art(wuv, 6.0)));
    ink *= inside;
    soft *= inside;
    // Fine strokes stay bright lines; broad masses of ink fall to a deep
    // gold with a bright contour, so the drawing reads as lines of light.
    float line = clamp(ink - soft * 0.72, 0.0, 1.0) * 2.4;
    // A light travelling along the lines.
    float sweep = exp(-pow((s.x + s.y * 0.35) - fract(uTime * 0.045) * 2.2 + 0.4, 2.0) * 30.0);
    vec3 gold = vec3(0.78, 0.55, 0.2);
    vec3 pale = vec3(1.0, 0.86, 0.55);
    c = gold * 0.04 * wink;
    c += gold * soft * 0.1;
    c += gold * ink * 0.26;
    c = mix(c, mix(gold, pale, 0.3 + 0.7 * sweep), clamp(line, 0.0, 1.0));
    c += pale * clamp(line, 0.0, 1.0) * sweep * 0.45;
    c = pow(c, vec3(2.2)); // the grade above is in display light
  }
  // Grain over everything: it holds the soft, enlarged pixels together.
  float g = hash(s * 1000.0 + fract(uTime * 7.0)) - 0.5;
  c += g * 0.035 * (uMode > 1.5 ? 0.5 : 1.0) * (0.3 + sqrt(max(c, 0.0)));
  // Settle in: a little warmth from the dark as the veil opens.
  c *= mix(0.6, 1.0, uOpen);
  gl_FragColor = vec4(max(c, 0.0), 1.0);
  #include <colorspace_fragment>
}`,
    }),
  )
  mesh.visible = false
  return { mesh, u }
}
