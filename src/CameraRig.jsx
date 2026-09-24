import { useEffect, useRef } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// El zoom combina lente y desplazamiento físico. El límite anterior solo
// reducía el FOV y por eso las piezas seguían pareciendo lejanas.
const MIN_FOV = 14
const MAX_FOV = 76
// Al acercarnos, un mismo giro angular desplaza las piezas mucho más en
// pantalla. La sensibilidad y la respuesta bajan progresivamente para que
// el movimiento conserve peso en el zoom máximo.
const HORIZONTAL_SENSITIVITY_FAR = 0.00065
const HORIZONTAL_SENSITIVITY_NEAR = 0.00016
const HORIZONTAL_DAMPING_FAR = 0.065
const HORIZONTAL_DAMPING_NEAR = 0.042
const VERTICAL_SENSITIVITY = 0.004
const VERTICAL_DAMPING = 0.16
const INITIAL_VERTICAL_LIMIT = 3.2
const MAX_VERTICAL_LIMIT = 22
const FOV_DAMPING = 0.065
const WHEEL_TO_FOV = 0.025
const MAX_CAMERA_DOLLY = 56
const DOLLY_DAMPING = 0.06

function getZoomProgress(fov) {
  return THREE.MathUtils.clamp(
    (MAX_FOV - fov) / (MAX_FOV - MIN_FOV),
    0,
    1
  )
}

// Rig de cámara "Prototype LAB — Deeper Zoom v15".
// No usa OrbitControls: implementa a mano el bloqueo de eje, el yaw sin
// límites y el rango vertical progresivo descritos en el spec.
export default function CameraRig({ worldRef }) {
  const { camera, gl } = useThree()
  const state = useRef({
    targetFov: MAX_FOV,
    currentFov: MAX_FOV,
    targetYaw: 0,
    currentYaw: 0,
    targetDolly: 0,
    currentDolly: 0,
    targetVertical: 0,
    currentVertical: 0,
    activeAxis: 'horizontal', // 'horizontal' | 'vertical' | 'undecided'
    isPointerDown: false,
    lastX: 0,
    lastY: 0,
  })

  useEffect(() => {
    const dom = gl.domElement

    function onWheel(event) {
      event.preventDefault()
      const s = state.current
      s.targetFov = THREE.MathUtils.clamp(
        s.targetFov + event.deltaY * WHEEL_TO_FOV,
        MIN_FOV,
        MAX_FOV
      )
      const zoomProgress = THREE.MathUtils.clamp(
        (MAX_FOV - s.targetFov) / (MAX_FOV - MIN_FOV),
        0,
        1
      )
      s.targetDolly = zoomProgress * MAX_CAMERA_DOLLY
      if (s.targetFov >= MAX_FOV) {
        s.targetVertical = 0
      }
    }

    function onPointerDown(event) {
      const s = state.current
      s.isPointerDown = true
      s.lastX = event.clientX
      s.lastY = event.clientY
      // Pointer down a FOV 76 => solo horizontal.
      // Pointer down por debajo de 76 => indeciso hasta el primer movimiento.
      s.activeAxis = s.currentFov >= MAX_FOV ? 'horizontal' : 'undecided'
      dom.setPointerCapture?.(event.pointerId)
    }

    function onPointerMove(event) {
      const s = state.current
      if (!s.isPointerDown) return

      const dx = event.clientX - s.lastX
      const dy = event.clientY - s.lastY
      s.lastX = event.clientX
      s.lastY = event.clientY

      if (s.activeAxis === 'undecided') {
        s.activeAxis = Math.abs(dx) >= Math.abs(dy) ? 'horizontal' : 'vertical'
      }

      if (s.activeAxis === 'horizontal') {
        const zoomProgress = getZoomProgress(s.currentFov)
        const horizontalSensitivity = THREE.MathUtils.lerp(
          HORIZONTAL_SENSITIVITY_FAR,
          HORIZONTAL_SENSITIVITY_NEAR,
          zoomProgress
        )
        s.targetYaw -= dx * horizontalSensitivity
        // X nunca se clampa, nunca se normaliza, nunca se envuelve con módulo.
      } else if (s.activeAxis === 'vertical') {
        const zoomProgress = THREE.MathUtils.clamp(
          (MAX_FOV - s.currentFov) / (MAX_FOV - MIN_FOV),
          0,
          1
        )
        const verticalLimit = THREE.MathUtils.lerp(
          INITIAL_VERTICAL_LIMIT,
          MAX_VERTICAL_LIMIT,
          zoomProgress
        )
        s.targetVertical = THREE.MathUtils.clamp(
          s.targetVertical + dy * VERTICAL_SENSITIVITY,
          -verticalLimit,
          verticalLimit
        )
      }
    }

    function onPointerUp() {
      state.current.isPointerDown = false
    }

    dom.addEventListener('wheel', onWheel, { passive: false })
    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)

    return () => {
      dom.removeEventListener('wheel', onWheel)
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }
  }, [gl])

  useFrame(() => {
    const s = state.current

    s.currentFov = THREE.MathUtils.lerp(s.currentFov, s.targetFov, FOV_DAMPING)
    if (Math.abs(camera.fov - s.currentFov) > 0.001) {
      camera.fov = s.currentFov
      camera.updateProjectionMatrix()
    }

    const zoomProgress = getZoomProgress(s.currentFov)
    const horizontalDamping = THREE.MathUtils.lerp(
      HORIZONTAL_DAMPING_FAR,
      HORIZONTAL_DAMPING_NEAR,
      zoomProgress
    )
    s.currentYaw = THREE.MathUtils.lerp(s.currentYaw, s.targetYaw, horizontalDamping)
    if (worldRef.current) {
      worldRef.current.rotation.y = s.currentYaw
    }

    s.currentDolly = THREE.MathUtils.lerp(s.currentDolly, s.targetDolly, DOLLY_DAMPING)
    camera.position.z = -s.currentDolly

    s.currentVertical = THREE.MathUtils.lerp(
      s.currentVertical,
      s.targetVertical,
      VERTICAL_DAMPING
    )
    camera.position.y = s.currentVertical
    // La cámara nunca rota: solo se traslada en Y.
  })

  return null
}
