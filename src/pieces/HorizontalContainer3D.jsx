import * as THREE from 'three'
import { ACCENT_COLORS, CONTAINER_LINE_COLOR, MEDIA_FORMATS } from '../data/pieces.js'
import MediaCoverSurface3D from './MediaCoverSurface3D.jsx'
import CoverSymbol2D from '../effects/CoverSymbol2D.jsx'

const LAYER_COUNT = 4
const LAYER_THICKNESS = 0.14
const LAYER_DEPTH_STEP = 0.22
const LAYER_OFFSET_X = 0.14
const LAYER_OFFSET_Y = -0.045
const CONTENT_INSET = 0.34
const HATCH_ROWS = 18
const HATCH_SIDE_ROWS = 16
const HATCH_BAND = 0.24
const HATCH_DEPTH = 0.18

const { width: WIDTH, height: HEIGHT } = MEDIA_FORMATS.horizontal

// Geometrías compartidas por todas las piezas horizontales.
const slabGeometry = new THREE.BoxGeometry(WIDTH, HEIGHT, LAYER_THICKNESS)
const frameGeometry = new THREE.EdgesGeometry(slabGeometry)
const contentGeometry = new THREE.BoxGeometry(
  WIDTH - CONTENT_INSET,
  HEIGHT - CONTENT_INSET,
  0.06
)
const contentEdgeGeometry = new THREE.EdgesGeometry(contentGeometry)
const posterGeometry = new THREE.PlaneGeometry(
  WIDTH - CONTENT_INSET,
  HEIGHT - CONTENT_INSET
)

// Rayado estructural del perímetro visible. Es una única geometría compartida
// por todos los contenedores horizontales para mantener bajo el coste de GPU.
function createPerimeterHatchGeometry() {
  const positions = []
  const halfWidth = WIDTH / 2
  const halfHeight = HEIGHT / 2

  function addHorizontalLine(y, startX, endX) {
    positions.push(startX, y, HATCH_DEPTH, endX, y, HATCH_DEPTH)
  }

  for (let index = 0; index < HATCH_ROWS; index += 1) {
    const progress = index / (HATCH_ROWS - 1)
    const xStart = -halfWidth + 0.08
    const xEnd = halfWidth + 0.18
    const topY = halfHeight - 0.02 + progress * HATCH_BAND
    const bottomY = -halfHeight + 0.02 - progress * HATCH_BAND

    addHorizontalLine(topY, xStart, xEnd)
    addHorizontalLine(bottomY, xStart, xEnd)
  }

  for (let index = 0; index < HATCH_SIDE_ROWS; index += 1) {
    const progress = index / (HATCH_SIDE_ROWS - 1)
    const y = -halfHeight + 0.12 + progress * (HEIGHT - 0.24)

    addHorizontalLine(y, -halfWidth - 0.18, -halfWidth + 0.04)
    addHorizontalLine(y, halfWidth - 0.04, halfWidth + 0.18)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.computeBoundingSphere()
  return geometry
}

const perimeterHatchGeometry = createPerimeterHatchGeometry()

const lineMaterial = new THREE.LineBasicMaterial({
  color: CONTAINER_LINE_COLOR,
  transparent: true,
  opacity: 0.92,
})

const surfaceMaterials = new Map()

function getSurfaceMaterial(accent) {
  if (!surfaceMaterials.has(accent)) {
    surfaceMaterials.set(accent, new THREE.MeshStandardMaterial({
      color: ACCENT_COLORS[accent],
      transparent: true,
      opacity: 0.92,
      roughness: 0.72,
      metalness: 0.12,
      side: THREE.DoubleSide,
    }))
  }

  return surfaceMaterials.get(accent)
}

export default function HorizontalContainer3D({
  accent,
  cover,
  pieceId,
  format,
  showSymbol,
}) {
  return (
    <group dispose={null}>
      {Array.from({ length: LAYER_COUNT }, (_, index) => (
        <group
          key={`horizontal-layer-${index}`}
          position={[
            index * LAYER_OFFSET_X,
            index * LAYER_OFFSET_Y,
            0.04 - index * LAYER_DEPTH_STEP,
          ]}
          rotation={[0, 0, (index - 2) * 0.006]}
          scale={1 - index * 0.014}
        >
          <lineSegments geometry={frameGeometry} material={lineMaterial} />
        </group>
      ))}

      {cover ? (
        <MediaCoverSurface3D
          cover={cover}
          id={pieceId}
          format={format}
          geometry={posterGeometry}
          width={WIDTH - CONTENT_INSET}
          height={HEIGHT - CONTENT_INSET}
          position={[0, 0, 0.195]}
        />
      ) : (
        <>
          <mesh
            geometry={contentGeometry}
            material={getSurfaceMaterial(accent)}
            position={[0, 0, 0.16]}
          />
          {showSymbol && (
            <CoverSymbol2D
              id={pieceId}
              format={format}
              width={WIDTH - CONTENT_INSET}
              height={HEIGHT - CONTENT_INSET}
              position={[0, 0, 0.205]}
            />
          )}
        </>
      )}
      <lineSegments
        geometry={contentEdgeGeometry}
        material={lineMaterial}
        position={[0, 0, 0.16]}
      />
      <lineSegments
        geometry={perimeterHatchGeometry}
        material={lineMaterial}
      />
    </group>
  )
}
