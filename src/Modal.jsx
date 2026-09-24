import { useEffect, useRef, useState } from 'react'
import { KIND_LABELS } from './data/pieces.js'
import ReadingLink from './ReadingLink.jsx'

const FRAME_STYLE = {
  portrait: {
    aspectRatio: '9 / 16',
    height: '82vh',
    width: 'auto',
    maxHeight: '82vh',
    maxWidth: '42vw',
  },
  landscape: {
    aspectRatio: '16 / 10',
    width: '82vw',
    height: 'auto',
    maxHeight: '76vh',
    maxWidth: '82vw',
  },
  square: {
    aspectRatio: '1 / 1',
    width: '70vmin',
    height: '70vmin',
    maxHeight: '76vh',
    maxWidth: '70vw',
  },
}

function getOrientation(piece) {
  return piece.orientation || {
    vertical: 'portrait',
    horizontal: 'landscape',
    square: 'square',
  }[piece.format] || 'square'
}

function MediaSurface({ piece }) {
  const [isPlaying, setIsPlaying] = useState(false)
  const videoRef = useRef(null)
  const mainMedia = piece.media?.main
  const coverMedia = piece.media?.cover
  const hasRealVideo = mainMedia?.type === 'video' && Boolean(mainMedia.src)
  const hasRealImage = mainMedia?.type === 'image' && Boolean(mainMedia.src)
  const hasRealMedia = hasRealVideo || hasRealImage
  const videoAutoplay = mainMedia?.autoplay !== false
  const videoLoop = mainMedia?.loop === true
  const videoMuted = mainMedia?.muted !== false
  const orientation = getOrientation(piece)
  const mediaClass = [
    'media-placeholder',
    `media-${piece.kind}`,
    `orientation-${orientation}`,
    `accent-${piece.accent}`,
    hasRealMedia ? 'has-real-media' : '',
    isPlaying ? 'is-playing' : '',
  ].filter(Boolean).join(' ')

  useEffect(() => {
    const video = videoRef.current
    if (!hasRealVideo || !video) return undefined

    video.muted = videoMuted

    const startVideo = () => {
      video.play().catch(() => {
        // El navegador puede bloquear el autoplay; el control manual queda
        // disponible como fallback.
      })
    }

    if (!videoAutoplay) return undefined

    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      startVideo()
    } else {
      video.addEventListener('loadeddata', startVideo, { once: true })
    }

    return () => {
      video.removeEventListener('loadeddata', startVideo)
      video.pause()
    }
  }, [hasRealVideo, mainMedia?.src, videoAutoplay, videoMuted])

  async function toggleVideo(event) {
    event.stopPropagation()
    const video = videoRef.current
    if (!video) return

    if (video.paused) {
      try {
        await video.play()
        setIsPlaying(true)
      } catch {
        setIsPlaying(false)
      }
    } else {
      video.pause()
      setIsPlaying(false)
    }
  }

  return (
    <div className={mediaClass}>
      {hasRealVideo ? (
        <video
          ref={videoRef}
          className="media-video-element"
          src={mainMedia.src}
          poster={coverMedia?.type === 'image' ? coverMedia.src : undefined}
          preload="metadata"
          autoPlay={videoAutoplay}
          loop={videoLoop}
          muted={videoMuted}
          controls
          playsInline
          onEnded={() => setIsPlaying(false)}
          onPause={() => setIsPlaying(false)}
          onPlay={() => setIsPlaying(true)}
        />
      ) : hasRealImage ? (
        <img
          className="media-image-element"
          src={mainMedia.src}
          alt={piece.content?.title || piece.projectType || 'Contenido del proyecto'}
        />
      ) : (
        <>
          <div className="media-grain" />
          <div className="media-shape media-shape-a" />
          <div className="media-shape media-shape-b" />
          <div className="media-scanline" />
        </>
      )}

      {(hasRealVideo || piece.kind === 'video') && (
        <button
          type="button"
          className="media-play"
          aria-label={isPlaying ? 'Pausar prototipo' : 'Reproducir prototipo'}
          onClick={hasRealVideo ? toggleVideo : (event) => {
            event.stopPropagation()
            setIsPlaying((value) => !value)
          }}
        >
          {isPlaying ? 'Ⅱ' : '▶'}
        </button>
      )}

      <div className="media-signature">
        <div className="media-signature-left">
          <span className="media-signature-category">{piece.projectType}</span>
        </div>
        <span>{KIND_LABELS[piece.kind]}</span>
      </div>
    </div>
  )
}

// El lienzo permanece vivo detrás del visor. La pieza seleccionada conserva
// su orientación y ocupa el centro como protagonista.
export default function Modal({ piece, onClose }) {
  const frameStyle = FRAME_STYLE[getOrientation(piece)]
  const readingLink = piece.link || piece.content?.link

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-stage">
        <div className="modal-reading-link">
          <ReadingLink link={readingLink} />
        </div>
        <div
          className="modal-frame"
          style={frameStyle}
          onClick={(event) => event.stopPropagation()}
        >
          <MediaSurface piece={piece} />
        </div>
      </div>
      <button className="modal-close" onClick={onClose} aria-label="Cerrar">
        ×
      </button>
    </div>
  )
}
