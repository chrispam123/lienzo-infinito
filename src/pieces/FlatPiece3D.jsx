import * as THREE from 'three'
import { ACCENT_COLORS } from '../data/pieces.js'

const BORDER = 0.09
const FRAME_DEPTH = 0.08

export default function FlatPiece3D({ width, height, accent }) {
  return (
    <>
      <mesh position={[0, 0, -FRAME_DEPTH]}>
        <planeGeometry args={[width + BORDER * 2, height + BORDER * 2]} />
        <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} />
      </mesh>

      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          color={ACCENT_COLORS[accent]}
          transparent
          opacity={0.92}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  )
}
