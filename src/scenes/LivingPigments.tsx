
import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const vertexShader = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const fragmentShader = `
uniform sampler2D uArtwork;
uniform float uTime;
uniform vec2 uPointer;
uniform vec2 uResolution;
uniform float uAspect;

varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  float screenAspect = uResolution.x / uResolution.y;

  vec2 cover = vec2(
    min(screenAspect / uAspect, 1.0),
    min(uAspect / screenAspect, 1.0)
  );

  uv = (uv - 0.5) * cover + 0.5;

  vec2 pointer = uPointer * cover + 0.5;
  vec2 delta = uv - pointer;
  float distanceToPointer = length(delta);
  float influence = exp(-distanceToPointer * 5.0);

  vec2 flow = vec2(
    sin(uv.y * 12.0 + uTime * 0.35),
    cos(uv.x * 10.0 - uTime * 0.28)
  );

  uv += flow * 0.008;
  uv += delta * influence * 0.075;
  uv += vec2(
    sin(uTime * 0.23),
    cos(uTime * 0.19)
  ) * 0.004;

  vec3 color = texture2D(
    uArtwork, clamp(uv, 0.0, 1.0)
  ).rgb;

  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`

interface Props {
  src: string
  motion: boolean
}

export default function LivingPigments({ src, motion }: Props) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = host.current
    if (!element || !motion) return

    let renderer: THREE.WebGLRenderer

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: 'low-power'
      })
    } catch {
      return
    }

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 1.5)
    )
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.style.opacity = '0'
    element.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.Camera()
    const geometry = new THREE.PlaneGeometry(2, 2)

    const uniforms = {
      uArtwork: { value: null as THREE.Texture | null },
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2() },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uAspect: { value: 1 }
    }

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false
    })

    const mesh = new THREE.Mesh(geometry, material)
    mesh.frustumCulled = false
    scene.add(mesh)

    let disposed = false
    let ready = false
    let visible = true
    let frame = 0
    let previous = 0

    const target = new THREE.Vector2()

    const resize = () => {
      const width = Math.max(element.clientWidth, 1)
      const height = Math.max(element.clientHeight, 1)
      renderer.setSize(width, height)
      uniforms.uResolution.value.set(width, height)
    }

    const draw = (now: number) => {
      if (disposed || !visible || document.hidden || !ready) {
        frame = 0
        return
      }

      const dt = previous
        ? Math.min((now - previous) / 1000, 0.05)
        : 0

      previous = now
      uniforms.uTime.value += dt
      uniforms.uPointer.value.lerp(target, 0.045)

      renderer.render(scene, camera)
      frame = requestAnimationFrame(draw)
    }

    const resume = () => {
      if (!disposed && ready && visible && !document.hidden && !frame) {
        previous = 0
        frame = requestAnimationFrame(draw)
      }
    }

    const pointer = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect()

      target.set(
        (event.clientX - rect.left) / rect.width - 0.5,
        0.5 - (event.clientY - rect.top) / rect.height
      )

      target.clampScalar(-0.5, 0.5)
    }

    const contextLost = (event: Event) => {
      event.preventDefault()
      ready = false
      renderer.domElement.style.opacity = '0'
      cancelAnimationFrame(frame)
      frame = 0
    }

    const observer = new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? false
      if (visible) resume()
      else {
        cancelAnimationFrame(frame)
        frame = 0
      }
    })

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(element)
    observer.observe(element)

    window.addEventListener('pointermove', pointer, {
      passive: true
    })

    document.addEventListener('visibilitychange', resume)
    renderer.domElement.addEventListener(
      'webglcontextlost', contextLost
    )

    resize()

    const texture = new THREE.TextureLoader().load(
      src,
      loaded => {
        if (disposed) {
          loaded.dispose()
          return
        }

        loaded.colorSpace = THREE.SRGBColorSpace
        uniforms.uArtwork.value = loaded
        uniforms.uAspect.value =
          loaded.image.width / loaded.image.height

        ready = true
        renderer.render(scene, camera)
        renderer.domElement.style.opacity = '1'
        resume()
      },
      undefined,
      () => {
        ready = false
        renderer.domElement.style.opacity = '0'
      }
    )

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener('pointermove', pointer)
      document.removeEventListener('visibilitychange', resume)
      renderer.domElement.removeEventListener(
        'webglcontextlost', contextLost
      )
      texture.dispose()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [src, motion])

  return (
    <div className="pigment-surface" ref={host} aria-hidden="true" />
  )
}
