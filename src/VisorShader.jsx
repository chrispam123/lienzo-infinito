import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'

// Efecto global de visor: una sola pasada de pantalla, sin crear partículas
// ni materiales nuevos para cada pieza del lienzo.
const visorShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    // Campo lógico 256x256, expandido según el aspecto de la pantalla.
    uPatternResolution: { value: new THREE.Vector2(256, 256) },
    uGridSpacing: { value: 11.0 },
    uPointOpacity: { value: 0.68 },
    uPointRadius: { value: 0.045 },
    uSpeed: { value: 0.12 },
  },
  vertexShader: `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    precision highp float;

    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uPatternResolution;
    uniform float uGridSpacing;
    uniform float uPointOpacity;
    uniform float uPointRadius;
    uniform float uSpeed;
    varying vec2 vUv;

    void main() {
      vec4 sceneColor = texture2D(tDiffuse, vUv);

      // Retícula regular: todos los puntos comparten la misma organización.
      // El movimiento desplaza el patrón completo, no altera sus posiciones.
      float phase = uTime * uSpeed;
      vec2 drift = 0.42 * vec2(
        sin(phase),
        cos(phase * 0.78)
      );
      vec2 patternPosition = vUv * uPatternResolution + drift;
      vec2 local = fract(patternPosition / uGridSpacing) - 0.5;
      float pointDistance = length(local);
      float point = 1.0 - smoothstep(
        uPointRadius,
        uPointRadius + 0.045,
        pointDistance
      );
      float pulse = 0.92 + 0.08 * sin(phase * 0.7);
      float visorEdge = smoothstep(0.03, 0.15, vUv.x)
        * smoothstep(0.03, 0.15, 1.0 - vUv.x)
        * smoothstep(0.03, 0.15, vUv.y)
        * smoothstep(0.03, 0.15, 1.0 - vUv.y);
      float pointAlpha = point * pulse * visorEdge * uPointOpacity;

      vec3 pointColor = vec3(0.96, 0.94, 1.0);
      vec3 color = mix(sceneColor.rgb, pointColor, pointAlpha);
      float alpha = max(sceneColor.a, pointAlpha);

      gl_FragColor = vec4(color, alpha);
    }
  `,
}

export default function VisorShader() {
  const composerRef = useRef(null)
  const shaderPassRef = useRef(null)
  const { gl, scene, camera, size } = useThree()

  useEffect(() => {
    const previousClearColor = gl.getClearColor(new THREE.Color())
    const previousClearAlpha = gl.getClearAlpha()
    const previousAutoClear = gl.autoClear

    // La escena sigue siendo transparente para que se vea el degradado CSS.
    gl.setClearColor(0x000000, 0)
    gl.autoClear = true

    const composer = new EffectComposer(gl)
    const renderPass = new RenderPass(scene, camera)
    const shaderPass = new ShaderPass(visorShader)

    composer.addPass(renderPass)
    composer.addPass(shaderPass)
    composer.setPixelRatio(Math.min(gl.getPixelRatio(), 1.5))
    composer.setSize(size.width, size.height)

    composerRef.current = composer
    shaderPassRef.current = shaderPass

    return () => {
      composer.dispose()
      composerRef.current = null
      shaderPassRef.current = null
      gl.setClearColor(previousClearColor, previousClearAlpha)
      gl.autoClear = previousAutoClear
    }
  }, [camera, gl, scene, size.height, size.width])

  useEffect(() => {
    const composer = composerRef.current
    if (!composer) return

    composer.setSize(size.width, size.height)
  }, [size.height, size.width])

  useFrame((state, delta) => {
    const composer = composerRef.current
    const shaderPass = shaderPassRef.current
    if (!composer || !shaderPass) return

    shaderPass.uniforms.uTime.value += Math.min(delta, 0.05)
    const aspect = state.size.width / Math.max(state.size.height, 1)
    shaderPass.uniforms.uPatternResolution.value.set(256 * aspect, 256)
    composer.render()
  }, 1)

  return null
}
