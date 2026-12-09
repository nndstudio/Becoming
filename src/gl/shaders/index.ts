import noise from './noise.glsl?raw'
import pigmentVert from './pigment.vert.glsl?raw'
import pigmentFrag from './pigment.frag.glsl?raw'
import dustVert from './dust.vert.glsl?raw'
import dustFrag from './dust.frag.glsl?raw'
import wallFrag from './wall.frag.glsl?raw'

const withNoise = (src: string) => `${noise}\n${src}`

const worldVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

const edgeVertex = /* glsl */ `
  varying vec3 vNormalW;
  void main() {
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const edgeFragment = /* glsl */ `
  uniform vec3 uEdge;
  uniform float uOpacity;
  varying vec3 vNormalW;
  void main() {
    // The panel's returns (its thickness), lit from the upper left.
    float l = 0.55 + 0.45 * clamp(dot(normalize(vNormalW), normalize(vec3(-0.5, 0.7, 0.5))), 0.0, 1.0);
    gl_FragColor = vec4(uEdge * l, uOpacity);
    #include <colorspace_fragment>
  }
`

export const shaders = {
  pigment: { vertex: withNoise(pigmentVert), fragment: withNoise(pigmentFrag) },
  dust: { vertex: withNoise(dustVert), fragment: dustFrag },
  wall: { vertex: worldVertex, fragment: withNoise(wallFrag) },
  edge: { vertex: edgeVertex, fragment: edgeFragment },
}
