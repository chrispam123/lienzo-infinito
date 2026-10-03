import * as THREE from 'three'
import { ACCENT_COLORS } from '../data/pieces.js'
import MediaCoverSurface3D from './MediaCoverSurface3D.jsx'
import CoverSymbol2D from '../effects/CoverSymbol2D.jsx'

// El tercer formato no tiene una construcción industrial propia: es una
// cápsula 3D mínima, reutilizable y barata para imagen, poster o vídeo.
const BODY_DEPTH = 0.24
const FRONT_INSET = 0.16

const geometryCache = new Map()
const edgeCache = new Map()
const frontCache = new Map()
const materialCache = new Map()

function getKey(width, height) {
  return `${width}x${height}`
}

function getBodyGeometry(width, height) {
  const key = getKey(width, height)
  if (!geometryCache.has(key)) {
    const geometry = new THREE.BoxGeometry(width, height, BODY_DEPTH)
    geometryCache.set(key, geometry)
    edgeCache.set(key, new THREE.EdgesGeometry(geometry))
    frontCache.set(key, new THREE.PlaneGeometry(
      Math.max(0.1, width - FRONT_INSET),
      Math.max(0.1, height - FRONT_INSET)
    ))
  }

  return geometryCache.get(key)
}

function getEdgeGeometry(width, height) {
  getBodyGeometry(width, height)
  return edgeCache.get(getKey(width, height))
}

function getFrontGeometry(width, height) {
  getBodyGeometry(width, height)
  return frontCache.get(getKey(width, height))
}

function getBodyMaterial(accent) {
  if (!materialCache.has(accent)) {
    materialCache.set(accent, new THREE.MeshStandardMaterial({
      color: ACCENT_COLORS[accent],
      roughness: 0.58,
      metalness: 0.14,
      side: THREE.DoubleSide,
    }))
  }

  return materialCache.get(accent)
}

const edgeMaterial = new THREE.LineBasicMaterial({
  color: '#f2eef5',
  transparent: true,
  opacity: 0.68,
})

const frontMaterialCache = new Map()

function getFrontMaterial(accent) {
  if (!frontMaterialCache.has(accent)) {
    frontMaterialCache.set(accent, new THREE.MeshStandardMaterial({
      color: ACCENT_COLORS[accent],
      roughness: 0.72,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }))
  }

  return frontMaterialCache.get(accent)
}

export default function BasicContainer3D({
  width,
  height,
  accent,
  cover,
  pieceId,
  format,
  showSymbol,
}) {
  return (
    <group dispose={null}>
      <mesh
        geometry={getBodyGeometry(width, height)}
        material={getBodyMaterial(accent)}
        castShadow
        receiveShadow
      />

      {cover ? (
        <MediaCoverSurface3D
          cover={cover}
          id={pieceId}
          format={format}
          geometry={getFrontGeometry(width, height)}
          width={width}
          height={height}
          position={[0, 0, BODY_DEPTH / 2 + 0.012]}
        />
      ) : (
        <>
          <mesh
            geometry={getFrontGeometry(width, height)}
            material={getFrontMaterial(accent)}
            position={[0, 0, BODY_DEPTH / 2 + 0.012]}
          />
          {showSymbol && (
            <CoverSymbol2D
              id={pieceId}
              format={format}
              width={width}
              height={height}
              position={[0, 0, BODY_DEPTH / 2 + 0.04]}
            />
          )}
        </>
      )}

      <lineSegments
        geometry={getEdgeGeometry(width, height)}
        material={edgeMaterial}
      />
    </group>
  )
}
