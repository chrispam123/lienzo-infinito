import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import Scene from './Scene.jsx'
import Modal from './Modal.jsx'
import PointFilm3D from './effects/PointFilm3D.jsx'
import CursorReticle from './CursorReticle.jsx'

export default function App() {
  const [selected, setSelected] = useState(null)

  return (
    <div className="app-root">
      <Canvas
        gl={{ antialias: true, alpha: true }}
        camera={{
          position: [0, 0, 0],
          rotation: [0, 0, 0],
          fov: 76,
          near: 0.1,
          far: 180,
        }}
      >
        <Scene onSelect={setSelected} />
        <PointFilm3D />
      </Canvas>

      {selected && <Modal piece={selected} onClose={() => setSelected(null)} />}
      <CursorReticle />
    </div>
  )
}
