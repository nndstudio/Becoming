import * as T from 'three'

/**
 * This world's colours are the screen's own (its pictures are never decoded, its light is mixed as it is seen), so each
 * material hands the stage the linear value that the stage's own conversion brings back to the colour meant.
 */
const LINEAR = `gl_FragColor.rgb = max(gl_FragColor.rgb, vec3(0.));
gl_FragColor.rgb = mix(pow(gl_FragColor.rgb * .9478672986 + .0521327014, vec3(2.4)), gl_FragColor.rgb * .0773993808, vec3(lessThanEqual(gl_FragColor.rgb, vec3(.04045))));
#include <colorspace_fragment>`
/** The end of one of this world's own fragment shaders, after gl_FragColor is set. */
export const RAW_END = LINEAR
/** One of three's own materials, given the same end. */
export function raw<M extends T.Material>(m: M): M {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', LINEAR)
  }
  m.customProgramCacheKey = () => 'code-raw'
  return m
}
