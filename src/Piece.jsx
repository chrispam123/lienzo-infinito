import * as THREE from 'three'
import { Html } from '@react-three/drei'
import { MEDIA_FORMATS } from './data/pieces.js'
import BasicContainer3D from './pieces/BasicContainer3D.jsx'
import HorizontalContainer3D from './pieces/HorizontalContainer3D.jsx'
import VerticalContainer3D from './pieces/VerticalContainer3D.jsx'
import CenterClickTarget from './pieces/CenterClickTarget.jsx'
import { getLocalContentForPiece } from './content/contentProvider.js'

const HORIZONTAL_ISOMETRIC_TILTS = [-4.4, 3.4, -3.8]

const VERTICAL_SYMMETRIC_TILTS = [
  [-3.8, 1.6, 3.8],
  [3.8, -1.6, -3.8],
]

function getHorizontalTilt(piece) {
  if (piece.format !== 'horizontal') return piece.rollDeg

  const column = piece.slotIndex % 3
  const row = Math.floor(piece.slotIndex / 3)
  const baseTilt = HORIZONTAL_ISOMETRIC_TILTS[column]
  const rowDirection = row % 2 === 0 ? 1 : -1

  return baseTilt * rowDirection
}

function getVerticalTilt(piece) {
  const column = piece.slotIndex % 3
  const row = Math.floor(piece.slotIndex / 3)

  return VERTICAL_SYMMETRIC_TILTS[row % 2][column]
}

export default function Piece({ piece, onSelect }) {
  const {
    id,
    vertical,
    longitude,
    format = 'square',
    kind,
    accent,
    rollDeg,
    depthOffset,
    baseRadius,
    media,
  } = piece

  const content = getLocalContentForPiece(piece)
  const resolvedFormat = content?.format || format
  const resolvedKind = content?.type || kind
  const resolvedMedia = content?.media || media || null

  const { width, height } =
    MEDIA_FORMATS[resolvedFormat] ?? MEDIA_FORMATS.square

  function activatePiece() {
    onSelect({
      ...piece,
      format: resolvedFormat,
      kind: resolvedKind,
      media: resolvedMedia,
      link: content?.link || piece.link || null,
      orientation:
        content?.orientation
        || piece.orientation
        || (resolvedFormat === 'vertical' ? 'landscape' : undefined),
      content,
    })
  }

  const effectiveLongitude = THREE.MathUtils.degToRad(longitude * 0.55)
  const radius = baseRadius - depthOffset

  const position = [
    radius * Math.sin(effectiveLongitude),
    vertical,
    -radius * Math.cos(effectiveLongitude),
  ]

  const rotationY = -effectiveLongitude

  const effectiveRollDeg =
    resolvedFormat === 'horizontal'
      ? getHorizontalTilt(piece)
      : resolvedFormat === 'vertical'
        ? getVerticalTilt(piece)
        : rollDeg

  const rollRad = THREE.MathUtils.degToRad(effectiveRollDeg)

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group rotation={[0, 0, rollRad]}>
        {resolvedFormat === 'horizontal' ? (
          <HorizontalContainer3D
            accent={accent}
            cover={resolvedMedia?.cover}
            pieceId={id}
            format={resolvedFormat}
            showSymbol
          />
        ) : resolvedFormat === 'vertical' ? (
          <VerticalContainer3D
            cover={resolvedMedia?.cover}
            pieceId={id}
            format={resolvedFormat}
            showSymbol
          />
        ) : (
          <BasicContainer3D
            width={width}
            height={height}
            accent={accent}
            cover={resolvedMedia?.cover}
            pieceId={id}
            format={resolvedFormat}
            showSymbol
          />
        )}

        {content?.title?.trim() && (
          <Html
            position={[0, -height / 2 + 0.3, 0.02]}
            center
            distanceFactor={8}
            style={{ pointerEvents: 'none' }}
            occlude={false}
          >
            <div className="card-title">
              {content.title}
            </div>
          </Html>
        )}

        {resolvedKind === 'video' && (
          <Html
            position={[0, 0, 0.02]}
            center
            distanceFactor={8}
            style={{ pointerEvents: 'none' }}
            occlude={false}
          >
            <div className="play-badge">▶</div>
          </Html>
        )}

        <CenterClickTarget
          width={width}
          height={height}
          depth={
            resolvedFormat === 'vertical'
              ? 0.9
              : resolvedFormat === 'horizontal'
                ? 0.3
                : 0.18
          }
          onSelect={activatePiece}
        />
      </group>
    </group>
  )
}
