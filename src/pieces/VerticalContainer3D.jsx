import * as THREE from 'three'
import MediaCoverSurface3D from './MediaCoverSurface3D.jsx'
import CoverSymbol2D from '../effects/CoverSymbol2D.jsx'

const COLORS = {
  body: '#20252d',
  shell: '#18366f',
  panel: '#30363d',
  panelDark: '#111820',
  lime: '#BFFF00',
  red: '#d9363e',
  white: '#e8edf2',
  black: '#080a0d',
}

const VERTICAL_MEDIA_HEIGHT = 2.2
const VERTICAL_MEDIA_WIDTH = VERTICAL_MEDIA_HEIGHT * (9 / 16)
const VERTICAL_MEDIA_BLACK_WIDTH = VERTICAL_MEDIA_WIDTH + 0.08
const VERTICAL_MEDIA_RED_WIDTH = VERTICAL_MEDIA_WIDTH + 0.22
const VERTICAL_MEDIA_OUTER_WIDTH = VERTICAL_MEDIA_WIDTH + 0.36

const boxGeometries = new Map()
const edgeGeometries = new Map()

function getBoxGeometry(size) {
  const key = size.join('x')
  if (!boxGeometries.has(key)) {
    boxGeometries.set(key, new THREE.BoxGeometry(...size))
    edgeGeometries.set(key, new THREE.EdgesGeometry(boxGeometries.get(key)))
  }

  return boxGeometries.get(key)
}

function getEdgeGeometry(size) {
  getBoxGeometry(size)
  return edgeGeometries.get(size.join('x'))
}

const lineMaterial = new THREE.LineBasicMaterial({
  color: COLORS.black,
  transparent: true,
  opacity: 0.82,
})

const materials = Object.fromEntries(
  Object.entries(COLORS).map(([name, color]) => [
    name,
    new THREE.MeshToonMaterial({ color }),
  ])
)

function Module({ size, position, material, rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={getBoxGeometry(size)} material={materials[material]} />
      <lineSegments geometry={getEdgeGeometry(size)} material={lineMaterial} />
    </group>
  )
}

function Bolt({ position, color = 'white', scale = 1 }) {
  return (
    <mesh position={position} rotation={[Math.PI / 2, 0, 0]} scale={scale}>
      <cylinderGeometry args={[0.075, 0.075, 0.065, 12]} />
      <meshToonMaterial color={COLORS[color]} />
    </mesh>
  )
}

function VentStack({ position, count = 5, width = 1.65 }) {
  return (
    <group position={position}>
      {Array.from({ length: count }, (_, index) => (
        <Module
          key={`vent-${index}`}
          size={[width, 0.075, 0.12]}
          position={[0, index * 0.18, 0]}
          material="black"
        />
      ))}
    </group>
  )
}

function VerticalIndustrialContainer({ cover, pieceId, format, showSymbol }) {
  const bodySize = [4, 5, 0.48]

  return (
    <group dispose={null} scale={1.07}>
      {/* Carcasa principal y espalda escalonada */}
      <Module size={[4.35, 5.35, 0.22]} position={[0.12, -0.04, -0.38]} material="shell" />
      <Module size={bodySize} position={[0, 0, 0]} material="body" />
      <Module size={[3.72, 4.58, 0.16]} position={[0, 0.03, 0.31]} material="panel" />

      {/* Bastidor frontal hundido: futura superficie de imagen o vídeo */}
      <Module size={[3.12, 3.48, 0.13]} position={[0, -0.12, 0.43]} material="panelDark" />
      <Module size={[2.86, 3.2, 0.045]} position={[0, -0.12, 0.52]} material="body" />

      {/* Modulo multimedia vertical: carcasa roja de prueba, independiente
          del panel central. El interior oscuro representa la superficie
          intercambiable para imagen, poster o vídeo vertical. */}
      <Module size={[VERTICAL_MEDIA_OUTER_WIDTH, 2.68, 0.18]} position={[0.72, -0.1, 0.61]} material="panelDark" />
      <Module size={[VERTICAL_MEDIA_RED_WIDTH, 2.54, 0.16]} position={[0.72, -0.1, 0.71]} material="red" />
      <Module size={[VERTICAL_MEDIA_BLACK_WIDTH, 2.28, 0.07]} position={[0.72, -0.1, 0.81]} material="black" />
      {cover && (
        <MediaCoverSurface3D
          cover={cover}
          id={pieceId}
          format={format}
          width={VERTICAL_MEDIA_WIDTH}
          height={VERTICAL_MEDIA_HEIGHT}
          position={[0.72, -0.1, 0.855]}
        />
      )}
      {!cover && showSymbol && (
        <CoverSymbol2D
          id={pieceId}
          format={format}
          width={VERTICAL_MEDIA_WIDTH}
          height={VERTICAL_MEDIA_HEIGHT}
          position={[0.72, -0.1, 0.895]}
        />
      )}

      {/* Módulos de identidad industrial */}
      <Module size={[0.38, 4.35, 0.28]} position={[-1.88, 0.03, 0.43]} material="shell" />
      <Module size={[0.34, 3.68, 0.3]} position={[1.82, 0.18, 0.46]} material="shell" />
      <Module size={[2.15, 0.38, 0.32]} position={[-0.62, 2.12, 0.48]} material="shell" />
      <Module size={[1.45, 0.28, 0.38]} position={[0.9, -2.2, 0.5]} material="shell" />
      <Module size={[0.82, 0.22, 0.42]} position={[-1.25, -2.12, 0.55]} material="red" />

      {/* Paneles pequeños y controles */}
      <Module size={[0.54, 0.58, 0.16]} position={[1.06, 1.37, 0.63]} material="lime" />
      <Module size={[0.78, 0.24, 0.13]} position={[0.78, 0.84, 0.62]} material="white" />
      <Module size={[0.62, 0.16, 0.13]} position={[-0.76, 1.02, 0.62]} material="red" />
      <Module size={[0.46, 0.2, 0.13]} position={[-0.64, 0.64, 0.62]} material="white" />

      {/* Rayado mecánico y lectura de capas */}
      <VentStack position={[-0.6, -1.53, 0.61]} count={6} width={1.62} />
      <VentStack position={[0.74, -1.42, 0.61]} count={4} width={0.72} />

      {/* Tornillería visible: pocos elementos, alto valor visual */}
      <Bolt position={[-1.64, 1.94, 0.64]} />
      <Bolt position={[1.53, 1.94, 0.64]} color="lime" scale={0.82} />
      <Bolt position={[-1.64, -1.88, 0.64]} />
      <Bolt position={[1.53, -1.88, 0.64]} color="red" scale={0.82} />
    </group>
  )
}

export default function VerticalContainer3D({ cover, pieceId, format, showSymbol }) {
  return (
    <VerticalIndustrialContainer
      cover={cover}
      pieceId={pieceId}
      format={format}
      showSymbol={showSymbol}
    />
  )
}
