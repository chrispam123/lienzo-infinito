import { useLayoutEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { TEXT_LIGHT_LAYER } from './lightingLayers.js'

// La base neutra conserva las formas de los contenedores. Las luces
// cromáticas se asignan exclusivamente a la capa de textos 3D.
export default function LightingRig() {
  const { camera } = useThree()
  const warmLightRef = useRef(null)
  const coolLightRef = useRef(null)

  useLayoutEffect(() => {
    camera.layers.enable(TEXT_LIGHT_LAYER)
    warmLightRef.current?.layers.set(TEXT_LIGHT_LAYER)
    coolLightRef.current?.layers.set(TEXT_LIGHT_LAYER)
  }, [camera])

  return (
    <group name="lighting-rig">
      {/* Base neutra para no alterar la lectura de los contenedores. */}
      <ambientLight
        color="#ffffff"
        intensity={0.84}
      />

      <directionalLight
        color="#ffffff"
        intensity={1.45}
        position={[-8, 18, 12]}
      />

      {/* Key cálida: solo afecta a la capa de textos. */}
      <directionalLight
        ref={warmLightRef}
        color="#f2b27c"
        intensity={1.05}
        position={[-10, 18, 14]}
      />

      {/* Fill frío: solo afecta a la capa de textos. */}
      <directionalLight
        ref={coolLightRef}
        color="#7474e8"
        intensity={0.32}
        position={[14, 6, -10]}
      />
    </group>
  )
}
