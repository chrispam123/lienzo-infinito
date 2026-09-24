import { useEffect, useRef } from 'react'

// Retículo 2D de interfaz. Sigue al puntero sin entrar en la escena Three.js,
// por lo que no añade geometría ni trabajo de renderizado a la GPU.
export default function CursorReticle() {
  const cursorRef = useRef(null)

  useEffect(() => {
    const cursor = cursorRef.current
    if (!cursor) return undefined

    function moveCursor(event) {
      cursor.style.left = `${event.clientX}px`
      cursor.style.top = `${event.clientY}px`
      cursor.dataset.visible = 'true'
    }

    function hideCursor() {
      cursor.dataset.visible = 'false'
    }

    function showCursor() {
      cursor.dataset.visible = 'true'
    }

    window.addEventListener('pointermove', moveCursor, { passive: true })
    window.addEventListener('pointerleave', hideCursor)
    window.addEventListener('pointerenter', showCursor)

    return () => {
      window.removeEventListener('pointermove', moveCursor)
      window.removeEventListener('pointerleave', hideCursor)
      window.removeEventListener('pointerenter', showCursor)
    }
  }, [])

  return (
    <div
      ref={cursorRef}
      className="cursor-reticle"
      data-visible="true"
      aria-hidden="true"
    >
      <span className="cursor-reticle-ring" />
      <span className="cursor-reticle-line cursor-reticle-line-x" />
      <span className="cursor-reticle-line cursor-reticle-line-y" />
      <span className="cursor-reticle-tick cursor-reticle-tick-left" />
      <span className="cursor-reticle-tick cursor-reticle-tick-right" />
      <span className="cursor-reticle-tick cursor-reticle-tick-top" />
      <span className="cursor-reticle-tick cursor-reticle-tick-bottom" />
    </div>
  )
}
