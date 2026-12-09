import noise from './noise.glsl?raw'
import wallFrag from './wall.frag.glsl?raw'
import transitionFrag from './transition.frag.glsl?raw'
import stringVert from './string.vert.glsl?raw'

const withNoise = (src: string) => `${noise}\n${src}`

const worldVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

const uvVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/**
 * The artwork. One texture sample of the original at its own UV: no lighting,
 * no grain, no distortion, no transparency. Crop is [u0, v0, u1, v1] in image
 * space with a top-left origin.
 */
const artFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec4 uCrop;
  varying vec2 vUv;
  void main() {
    vec2 uv = vec2(mix(uCrop.x, uCrop.z, vUv.x), mix(1.0 - uCrop.w, 1.0 - uCrop.y, vUv.y));
    gl_FragColor = vec4(texture2D(uMap, uv).rgb, 1.0);
    #include <colorspace_fragment>
  }
`

const edgeVertex = /* glsl */ `
  varying vec3 vNormalW;
  void main() {
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/** The mount's returns (its thickness), lit from the upper left. */
const edgeFragment = /* glsl */ `
  uniform vec3 uEdge;
  varying vec3 vNormalW;
  void main() {
    float l = 0.55 + 0.45 * clamp(dot(normalize(vNormalW), normalize(vec3(-0.5, 0.7, 0.5))), 0.0, 1.0);
    gl_FragColor = vec4(uEdge * l, 1.0);
    #include <colorspace_fragment>
  }
`

const stringFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlong;
  void main() {
    gl_FragColor = vec4(uColor, uOpacity);
    #include <colorspace_fragment>
  }
`

const flatVideoFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uScale;     // cover-fit: portion of the frame shown
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec2 uv = (vUv - 0.5) * uScale + 0.5;
    gl_FragColor = vec4(texture2D(uMap, uv).rgb * uOpacity, 1.0);
    #include <colorspace_fragment>
  }
`

export const shaders = {
  wall: { vertex: worldVertex, fragment: withNoise(wallFrag) },
  art: { vertex: uvVertex, fragment: artFragment },
  edge: { vertex: edgeVertex, fragment: edgeFragment },
  transition: { vertex: uvVertex, fragment: withNoise(transitionFrag) },
  string: { vertex: stringVert, fragment: stringFragment },
  video: { vertex: uvVertex, fragment: flatVideoFragment },
}
