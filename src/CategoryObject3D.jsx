import { useLayoutEffect, useMemo, useRef } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { getLetterData } from './letterGeometry.js'
import { TEXT_LIGHT_LAYER } from './effects/lightingLayers.js'

const TEXTURE_URL = '/textures/2000px.webp'
const CATEGORY_VERTICAL = 18.5
const CATEGORY_RADIUS_OFFSET = 1.15
const CATEGORY_LETTER_SCALE = 0.68
const CATEGORY_LETTER_STEP = 3.5

const DISPLAY_LABELS = {
  Webs: 'WEBS',
  Móviles: 'ANDROID',
  Windows: 'WINDOWS',
  '3D': '3D',
  Lienzo: 'LIENZO',
}

function configureTexture(texture, gl) {
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = Math.min(gl.capabilities.getMaxAnisotropy(), 8)
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function CategoryMesh({
  letter,
  position,
  material,
  hatchMaterial,
  scale = CATEGORY_LETTER_SCALE,
}) {
  const parts = getLetterData(letter)
  const meshGroupRef = useRef(null)

  useLayoutEffect(() => {
    meshGroupRef.current?.traverse((object) => {
      object.layers.set(TEXT_LIGHT_LAYER)
    })
  }, [])

  return (
    <group ref={meshGroupRef} position={position} scale={scale}>
      <mesh geometry={parts.geometry} material={material} frustumCulled />
      {parts.hatchGeometry && (
        <lineSegments geometry={parts.hatchGeometry} material={hatchMaterial} frustumCulled />
      )}
    </group>
  )
}

export function CategoryLabels3D({ markers, baseRadius }) {
  const { gl, camera } = useThree()

  // La cámara debe ver tanto la capa base como la capa cromática del texto.
  // Se habilita aquí también para que las letras sigan visibles aunque el
  // orden de montaje de las luces cambie durante HMR o StrictMode.
  useLayoutEffect(() => {
    camera.layers.enable(0)
    camera.layers.enable(TEXT_LIGHT_LAYER)
  }, [camera])

  const texture = useLoader(THREE.TextureLoader, TEXTURE_URL)
  const configuredTexture = useMemo(() => configureTexture(texture, gl), [texture, gl])

  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: configuredTexture,
    transparent: true,
    alphaTest: 0.06,
    roughness: 0.62,
    metalness: 0.16,
    side: THREE.DoubleSide,
  }), [configuredTexture])

  const hatchMaterial = useMemo(() => new THREE.LineBasicMaterial({
    color: '#101713',
    transparent: true,
    opacity: 0.62,
  }), [])

  return (
    <group dispose={null}>
      {markers.map((marker) => (
        <CategoryObject3D
          key={marker.projectType}
          projectType={marker.projectType}
          longitude={marker.longitude}
          baseRadius={baseRadius}
          material={material}
          hatchMaterial={hatchMaterial}
        />
      ))}
    </group>
  )
}

export default function CategoryObject3D({
  projectType,
  longitude,
  baseRadius,
  material,
  hatchMaterial,
}) {
  const label = DISPLAY_LABELS[projectType] || projectType.toUpperCase()
  const letters = [...label]
  const totalWidth = (letters.length - 1) * CATEGORY_LETTER_STEP
  const effectiveLongitude = THREE.MathUtils.degToRad(longitude * 0.55)
  const radius = baseRadius - CATEGORY_RADIUS_OFFSET
  const position = [
    radius * Math.sin(effectiveLongitude),
    CATEGORY_VERTICAL,
    -radius * Math.cos(effectiveLongitude),
  ]

  return (
    <group
      position={position}
      rotation={[0, -effectiveLongitude, 0]}
      userData={{ category: projectType }}
    >
      {letters.map((letter, index) => (
        <CategoryMesh
          key={`${projectType}-${letter}-${index}`}
          letter={letter}
          position={[index * CATEGORY_LETTER_STEP - totalWidth * 0.5, 0, 0]}
          material={material}
          hatchMaterial={hatchMaterial}
        />
      ))}
    </group>
  )
}
