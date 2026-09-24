import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'

// La película pertenece a la cámara, no al mundo curvo del lienzo.
// Se mantiene como una sola capa rectangular y organizada.
const FILM_DISTANCE = 1.8
const FILM_VIEW_WIDTH = 0.62
const FILM_VIEW_HEIGHT = 0.66
const GRID_COLUMNS = 27
const GRID_ROWS = 7
const FILM_MARGIN = 0.055

const vertexShader = `
  uniform float uTime;

  attribute float aSize;
  attribute float aPhase;

  varying float vPulse;

  void main() {
    vec4 cameraPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize;
    gl_Position = projectionMatrix * cameraPosition;
    vPulse = 0.92 + 0.08 * sin(uTime * 0.65 + aPhase);
  }
`

const fragmentShader = `
  precision highp float;

  uniform vec3 uColor;
  uniform float uOpacity;

  varying float vPulse;

  void main() {
    vec2 centeredPoint = gl_PointCoord - 0.5;
    float distanceFromCenter = length(centeredPoint);
    float circle = 1.0 - smoothstep(0.18, 0.5, distanceFromCenter);
    float alpha = circle * uOpacity * vPulse;

    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`

function createFilmGeometry() {
  const positions = []
  const sizes = []
  const phases = []

  for (let row = 0; row < GRID_ROWS; row += 1) {
    const rowProgress = row / (GRID_ROWS - 1)
    const y = 0.5 - FILM_MARGIN - rowProgress * (1 - FILM_MARGIN * 2)

    for (let column = 0; column < GRID_COLUMNS; column += 1) {
      const columnProgress = column / (GRID_COLUMNS - 1)
      const x = -0.5 + FILM_MARGIN + columnProgress * (1 - FILM_MARGIN * 2)

      positions.push(x, y, 0)
      sizes.push(2.85 + (row % 2) * 0.25)
      phases.push((row * 3.7 + column * 0.41) % 20)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1))
  geometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1))
  geometry.computeBoundingSphere()
  return geometry
}

export default function PointFilm3D() {
  const pointsRef = useRef(null)
  const filmGroupRef = useRef(null)
  const { camera, size } = useThree()
  const geometry = useMemo(createFilmGeometry, [])
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#f4f1ff') },
      uOpacity: { value: 1.0 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NormalBlending,
  }), [])

  useFrame((_, delta) => {
    const points = pointsRef.current
    const filmGroup = filmGroupRef.current
    if (!points || !filmGroup) return

    material.uniforms.uTime.value += Math.min(delta, 0.05)

    // El grupo sigue la transformación de la cámara, pero continúa siendo
    // un objeto de la escena y no un postprocesado global de pantalla.
    filmGroup.position.copy(camera.position)
    filmGroup.quaternion.copy(camera.quaternion)

    const aspect = size.width / Math.max(size.height, 1)
    const filmHeight = 2 * Math.tan(
      THREE.MathUtils.degToRad(camera.fov / 2)
    ) * FILM_DISTANCE
    const filmWidth = filmHeight * aspect

    filmGroup.scale.set(
      filmWidth * FILM_VIEW_WIDTH,
      filmHeight * FILM_VIEW_HEIGHT,
      1
    )
  })

  return (
    <group ref={filmGroupRef} renderOrder={1000}>
      <points
        ref={pointsRef}
        position={[0, 0, -FILM_DISTANCE]}
        geometry={geometry}
        material={material}
        frustumCulled={false}
      />
    </group>
  )
}
