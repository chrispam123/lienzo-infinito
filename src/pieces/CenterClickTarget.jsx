import * as THREE from 'three'

// Zona interactiva común a los tres formatos.
// La geometría es invisible, pero sigue siendo detectable por el raycaster.
const HOTSPOT_WIDTH_RATIO = 0.48
const HOTSPOT_HEIGHT_RATIO = 0.54
const CLICK_DRAG_THRESHOLD = 6

const hotspotMaterial = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
  colorWrite: false,
  side: THREE.DoubleSide,
})

export default function CenterClickTarget({
  width,
  height,
  depth,
  onSelect,
}) {
  return (
    <mesh
      position={[0, 0, depth]}
      renderOrder={20}
      onClick={(event) => {
        // R3F expone la distancia recorrida entre pointerdown y pointerup.
        // Si el usuario estaba desplazando la cámara, no abrimos el modal.
        if (event.delta > CLICK_DRAG_THRESHOLD) return

        event.stopPropagation()
        onSelect()
      }}
      onPointerOver={(event) => {
        event.stopPropagation()
        document.body.classList.add('cursor-hotspot-active')
      }}
      onPointerOut={() => {
        document.body.classList.remove('cursor-hotspot-active')
      }}
    >
      <planeGeometry args={[
        width * HOTSPOT_WIDTH_RATIO,
        height * HOTSPOT_HEIGHT_RATIO,
      ]} />
      <primitive object={hotspotMaterial} attach="material" />
    </mesh>
  )
}
