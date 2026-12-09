import noise from './noise.glsl?raw'
import pigmentVert from './pigment.vert.glsl?raw'
import pigmentFrag from './pigment.frag.glsl?raw'
import dustVert from './dust.vert.glsl?raw'
import dustFrag from './dust.frag.glsl?raw'
import atmosphereFrag from './atmosphere.frag.glsl?raw'
import echoFrag from './echo.glsl?raw'

const withNoise = (src: string) => `${noise}\n${src}`

const uvVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const shaders = {
  pigment: { vertex: withNoise(pigmentVert), fragment: withNoise(pigmentFrag) },
  dust: { vertex: withNoise(dustVert), fragment: dustFrag },
  echo: { vertex: uvVertex, fragment: withNoise(echoFrag) },
  atmosphere: {
    vertex: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragment: withNoise(atmosphereFrag),
  },
}
