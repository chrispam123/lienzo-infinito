import { useEffect, useMemo } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'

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

  useEffect(() => {
    let disposed = false

    const startPlayback = () => {
      if (disposed || !autoplay) return
      video.play().catch(() => {})
    }

    video.addEventListener('canplay', startPlayback)
    video.load()

    return () => {
      disposed = true
      video.pause()
      video.removeEventListener('canplay', startPlayback)
      texture.dispose()
      video.removeAttribute('src')
      video.load()
    }
  }, [autoplay, texture, video])

  return texture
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

function VideoCoverSurface({ src, geometry, position, autoplay, loop, muted }) {
  const texture = useManagedVideoTexture(src, { autoplay, loop, muted })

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

export default function MediaCoverSurface3D({
  cover,
  geometry,
  width,
  height,
  position = [0, 0, 0],
}) {
  if (!cover?.src) return null

  const surfaceGeometry = geometry || getCoverGeometry(width, height)

  if (cover.type === 'video') {
    return (
      <VideoCoverSurface
        src={cover.src}
        geometry={surfaceGeometry}
        position={position}
        autoplay={cover.autoplay !== false}
        loop={cover.loop !== false}
        muted={cover.muted !== false}
      />
    )
  }

  return (
    <ImageCoverSurface
      src={cover.src}
      geometry={surfaceGeometry}
      position={position}
    />
  )
}
