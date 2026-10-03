import { useRef } from 'react'
import CameraRig from './CameraRig.jsx'
import Piece from './Piece.jsx'
import { CategoryLabels3D } from './CategoryObject3D.jsx'
import { PIECES, CATEGORY_MARKERS, RADIUS } from './data/pieces.js'
import LightingRig from './effects/LightingRig.jsx'
import { ProximityVideoProvider } from './effects/ProximityVideoManager.jsx'

export default function Scene({ onSelect }) {
  const worldRef = useRef()

  return (
    <>
      <CameraRig worldRef={worldRef} />
      <LightingRig />
      <ProximityVideoProvider>
        <group ref={worldRef}>
          <CategoryLabels3D markers={CATEGORY_MARKERS} baseRadius={RADIUS} />
          {PIECES.map((piece) => (
            <Piece key={piece.id} piece={{ ...piece, baseRadius: RADIUS }} onSelect={onSelect} />
          ))}
        </group>
      </ProximityVideoProvider>
    </>
  )
}
