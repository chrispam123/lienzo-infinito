import * as THREE from 'three'
import { COVER_SYMBOL_COLORS, COVER_SYMBOL_NAMES } from './coverSymbolConfig.js'

const geometryCache = new Map()
const materialCache = new Map()

function hashString(value) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function addSegment(segments, x1, y1, x2, y2) {
  segments.push(x1, y1, 0, x2, y2, 0)
}

function addPolyline(segments, points, closed = false) {
  for (let index = 0; index < points.length - 1; index += 1) {
    const [x1, y1] = points[index]
    const [x2, y2] = points[index + 1]
    addSegment(segments, x1, y1, x2, y2)
  }

  if (closed && points.length > 2) {
    const [x1, y1] = points[points.length - 1]
    const [x2, y2] = points[0]
    addSegment(segments, x1, y1, x2, y2)
  }
}

function addCircle(segments, radius, count = 32, rotation = 0) {
  const points = Array.from({ length: count }, (_, index) => {
    const angle = rotation + (index / count) * Math.PI * 2
    return [Math.cos(angle) * radius, Math.sin(angle) * radius]
  })
  addPolyline(segments, points, true)
}

function createSymbolGeometry(name) {
  const segments = []

  if (name === 'play') {
    addCircle(segments, 0.82)
    addPolyline(segments, [[-0.22, -0.38], [0.44, 0], [-0.22, 0.38]], true)
  } else if (name === 'wave') {
    addPolyline(segments, [
      [-0.95, 0], [-0.72, 0.28], [-0.48, -0.26], [-0.22, 0.2],
      [0.02, -0.18], [0.28, 0.3], [0.55, -0.22], [0.95, 0.05],
    ])
  } else if (name === 'signal') {
    addPolyline(segments, [
      [-0.95, -0.18], [-0.7, 0.3], [-0.48, -0.04], [-0.2, 0.52],
      [0.05, -0.34], [0.35, 0.18], [0.62, -0.48], [0.95, 0.12],
    ])
    addSegment(segments, -0.95, -0.48, -0.7, -0.48)
  } else if (name === 'grid') {
    for (const offset of [-0.55, 0, 0.55]) {
      addSegment(segments, offset, -0.82, offset, 0.82)
      addSegment(segments, -0.82, offset, 0.82, offset)
    }
  } else if (name === 'crosshair') {
    addCircle(segments, 0.78)
    addSegment(segments, -1, 0, -0.32, 0)
    addSegment(segments, 0.32, 0, 1, 0)
    addSegment(segments, 0, -1, 0, -0.32)
    addSegment(segments, 0, 0.32, 0, 1)
  } else if (name === 'radial') {
    addCircle(segments, 0.18)
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2
      addSegment(segments, Math.cos(angle) * 0.34, Math.sin(angle) * 0.34, Math.cos(angle) * 0.92, Math.sin(angle) * 0.92)
    }
  } else if (name === 'fragment') {
    addPolyline(segments, [[-0.9, 0.42], [-0.46, 0.72], [-0.12, 0.34]])
    addPolyline(segments, [[0.18, 0.16], [0.52, -0.22], [0.92, -0.02]])
    addPolyline(segments, [[-0.76, -0.62], [-0.35, -0.38]])
    addPolyline(segments, [[0.34, 0.74], [0.68, 0.48]])
  } else if (name === 'double-ring') {
    addCircle(segments, 0.82)
    addCircle(segments, 0.48, 24, Math.PI / 24)
  } else if (name === 'chevrons') {
    for (const offset of [-0.55, 0, 0.55]) {
      addPolyline(segments, [[offset - 0.26, 0.24], [offset, -0.24], [offset + 0.26, 0.24]])
    }
  } else if (name === 'bars') {
    for (let index = 0; index < 5; index += 1) {
      const x = -0.8 + index * 0.4
      const height = 0.3 + (index % 3) * 0.22
      addSegment(segments, x, -height, x, height)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(segments, 3))
  geometry.computeBoundingSphere()
  return geometry
}

function getGeometry(name) {
  if (!geometryCache.has(name)) {
    geometryCache.set(name, createSymbolGeometry(name))
  }
  return geometryCache.get(name)
}

function getMaterial(color) {
  if (!materialCache.has(color)) {
    materialCache.set(color, new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.96,
      depthTest: true,
      depthWrite: false,
    }))
  }
  return materialCache.get(color)
}

export default function CoverSymbol2D({ id, format, width, height, position = [0, 0, 0.02] }) {
  const hash = hashString(id || 'cover-symbol')
  const symbolName = COVER_SYMBOL_NAMES[hash % COVER_SYMBOL_NAMES.length]
  const variant = (hash >>> 8) % 4
  const rotation = (((hash >>> 16) % 31) - 15) * (Math.PI / 180)
  const formatScale = {
    horizontal: 1.15,
    vertical: 1.4,
    square: 1.15,
  }[format] || 1.15
  const symbolScale = Math.min(width || 1, height || 1)
    * (0.23 + variant * 0.012)
    * formatScale
  const color = COVER_SYMBOL_COLORS[format] || COVER_SYMBOL_COLORS.square

  return (
    <lineSegments
      dispose={null}
      geometry={getGeometry(symbolName)}
      material={getMaterial(color)}
      position={position}
      rotation={[0, 0, rotation]}
      scale={[symbolScale, symbolScale, symbolScale]}
      renderOrder={2}
    />
  )
}
