import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

export const MAX_ACTIVE_COVER_VIDEOS = 2
export const ACTIVE_COVER_VIDEO_DISTANCE = 42

const ProximityVideoRegistrationContext = createContext(null)
const ProximityVideoActiveIdsContext = createContext([])

function sameIds(first, second) {
  if (first.length !== second.length) return false
  return first.every((id, index) => id === second[index])
}

export function ProximityVideoProvider({ children }) {
  const { camera } = useThree()
  const registry = useRef(new Map())
  const cameraPosition = useRef(new THREE.Vector3())
  const piecePosition = useRef(new THREE.Vector3())
  const [activeIds, setActiveIds] = useState([])

  const register = useCallback((id, nodeRef) => {
    registry.current.set(id, { id, nodeRef })

    return () => {
      registry.current.delete(id)
    }
  }, [])

  useFrame(() => {
    camera.getWorldPosition(cameraPosition.current)

    const candidates = []
    for (const entry of registry.current.values()) {
      const node = entry.nodeRef.current
      if (!node) continue

      node.getWorldPosition(piecePosition.current)
      const distanceSquared = cameraPosition.current.distanceToSquared(piecePosition.current)
      if (distanceSquared <= ACTIVE_COVER_VIDEO_DISTANCE ** 2) {
        candidates.push({ id: entry.id, distanceSquared })
      }
    }

    candidates.sort((first, second) => (
      first.distanceSquared - second.distanceSquared
      || first.id.localeCompare(second.id)
    ))

    const nextActiveIds = candidates
      .slice(0, MAX_ACTIVE_COVER_VIDEOS)
      .map(({ id }) => id)

    setActiveIds((current) => (
      sameIds(current, nextActiveIds) ? current : nextActiveIds
    ))
  })

  return (
    <ProximityVideoRegistrationContext.Provider value={register}>
      <ProximityVideoActiveIdsContext.Provider value={activeIds}>
        {children}
      </ProximityVideoActiveIdsContext.Provider>
    </ProximityVideoRegistrationContext.Provider>
  )
}

export function useProximityVideo({ id, enabled, nodeRef }) {
  const register = useContext(ProximityVideoRegistrationContext)
  const activeIds = useContext(ProximityVideoActiveIdsContext)

  useEffect(() => {
    if (!register || !enabled || !id) return undefined
    return register(id, nodeRef)
  }, [register, enabled, id, nodeRef])

  return activeIds.includes(id)
}
