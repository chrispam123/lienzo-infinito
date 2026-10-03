import { useEffect, useMemo, useRef, useState } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import CoverSymbol2D from '../effects/CoverSymbol2D.jsx'
import { useProximityVideo } from '../effects/ProximityVideoManager.jsx'

const coverGeometryCache = new Map()

function getCoverGeometry(width, height) {
  const key = `${width}x${height}`

  if (!coverGeometryCache.has(key)) {
    coverGeometryCache.set(key, new THREE.PlaneGeometry(width, height))
  }

  return coverGeometryCache.get(key)
}

function configureImageTexture(texture, gl) {
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = Math.min(gl.capabilities.getMaxAnisotropy(), 4)
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function configureVideoTexture(texture) {
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function useManagedVideoTexture(src, options) {
  const {
    autoplay = true,
    loop = true,
    muted = true,
  } = options

  const video = useMemo(() => {
    const element = document.createElement('video')
    element.src = src
    element.muted = muted
    element.loop = loop
    element.playsInline = true
    element.preload = 'metadata'
    element.crossOrigin = 'anonymous'
    return element
  }, [src, loop, muted])

  const texture = useMemo(() => {
    const nextTexture = new THREE.VideoTexture(video)
    configureVideoTexture(nextTexture)
    return nextTexture
  }, [video])

  const [hasFirstFrame, setHasFirstFrame] = useState(false)

  useEffect(() => {
    let disposed = false

    const markFirstFrame = () => {
      if (!disposed) setHasFirstFrame(true)
    }

    const startPlayback = () => {
      if (disposed || !autoplay) return
      video.play().catch(() => {})
    }

    video.addEventListener('canplay', startPlayback)
    video.addEventListener('loadeddata', markFirstFrame, { once: true })
    video.addEventListener('playing', markFirstFrame, { once: true })
    video.load()

    return () => {
      disposed = true
      video.pause()
      video.removeEventListener('canplay', startPlayback)
      video.removeEventListener('loadeddata', markFirstFrame)
      video.removeEventListener('playing', markFirstFrame)
      texture.dispose()
      video.removeAttribute('src')
      video.load()
    }
  }, [autoplay, texture, video])

  return { texture, hasFirstFrame }
}

function ImageCoverSurface({ src, geometry, position }) {
  const { gl } = useThree()
  const texture = useLoader(THREE.TextureLoader, src)
  configureImageTexture(texture, gl)

  return (
    <mesh geometry={geometry} position={position}>
      <meshBasicMaterial
        map={texture}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  )
}

function VideoCoverSurface({
  id,
  format,
  width,
  height,
  src,
  geometry,
  position,
  autoplay,
  loop,
  muted,
}) {
  const { texture, hasFirstFrame } = useManagedVideoTexture(src, { autoplay, loop, muted })

  return (
    <group>
      <mesh geometry={geometry} position={position} renderOrder={1}>
        <meshBasicMaterial
          map={texture}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      {!hasFirstFrame && (
        <CoverSymbol2D
          id={id}
          format={format}
          width={width}
          height={height}
          position={[position[0], position[1], position[2] + 0.02]}
        />
      )}
    </group>
  )
}

export default function MediaCoverSurface3D({
  cover,
  id,
  format = 'square',
  geometry,
  width,
  height,
  position = [0, 0, 0],
  showSymbol = true,
}) {
  const surfaceRef = useRef(null)
  const isVideo = cover?.type === 'video'
  const isVideoActive = useProximityVideo({
    id,
    enabled: isVideo,
    nodeRef: surfaceRef,
  })

  if (!cover?.src) return null

  const surfaceGeometry = geometry || getCoverGeometry(width, height)

  if (isVideo && !isVideoActive) {
    return (
      <group ref={surfaceRef}>
        {showSymbol && (
          <CoverSymbol2D
            id={id}
            format={format}
            width={width}
            height={height}
            position={[position[0], position[1], position[2] + 0.02]}
          />
        )}
      </group>
    )
  }

  if (isVideo) {
    return (
      <group ref={surfaceRef}>
        <VideoCoverSurface
          id={id}
          format={format}
          width={width}
          height={height}
          src={cover.src}
          geometry={surfaceGeometry}
          position={position}
          autoplay={cover.autoplay !== false}
          loop={cover.loop !== false}
          muted={cover.muted !== false}
          showSymbol={showSymbol}
        />
      </group>
    )
  }

  return (
    <group>
      <ImageCoverSurface
        src={cover.src}
        geometry={surfaceGeometry}
        position={position}
      />
      {showSymbol && (
        <CoverSymbol2D
          id={id}
          format={format}
          width={width}
          height={height}
          position={[position[0], position[1], position[2] + 0.02]}
        />
      )}
    </group>
  )
}
