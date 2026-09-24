# Lienzo de Proyectos — Prototype LAB

Prototipo visual del LAB experimental con React Three Fiber + Three.js.

## Puesta en marcha

```bash
npm install
npm run dev
```

Abre la URL que muestre Vite (por defecto `http://localhost:5173`).

## Modelo espacial

- **Eje X:** categorías de proyecto: Webs, Móviles, Windows, 3D y Lienzo.
- **Eje Y:** espacio visual abierto, sin divisiones ni marcadores mensuales.
- **Piezas:** fragmentos visuales distribuidos por categoría, con variaciones de tamaño, profundidad e inclinación.
- **Categorías:** cada frase es un objeto 3D único, fijado a la superficie interior del cilindro.
- **Proporciones:** cada placeholder puede ser vertical, horizontal o cuadrado.
- **Zoom:** combina FOV y desplazamiento físico de la cámara para pasar de la lectura general del campo a una pieza que puede ocupar gran parte de la pantalla.

No hay una cuadrícula visible ni líneas de relación. Las categorías funcionan como referencias visuales del tipo de trabajo, no como columnas rígidas.

## Controles

- **Arrastrar:** al inicio solo gira horizontalmente.
- **Resistencia horizontal:** al acercarse, el giro en X reduce progresivamente su sensibilidad y su velocidad de respuesta para conservar peso.
- **Rueda del ratón / pellizco:** acerca o aleja la cámara entre FOV 76 y FOV 14, con un desplazamiento físico adicional más profundo hacia la superficie del lienzo.
- En cuanto el zoom se acerca, el primer gesto de arrastre decide el eje: movimiento horizontal para recorrer categorías o movimiento vertical para recorrer el campo.
- El rango vertical crece progresivamente al acercarse.
- **Clic en una pieza:** abre el visor enfocado con su categoría de proyecto.
- **Visor:** mantiene el lienzo desenfocado detrás y presenta la pieza seleccionada como protagonista, respetando su orientación.

## Estructura

```
src/
  App.jsx                  Canvas de R3F y cámara inicial
  Scene.jsx                Cilindro, iluminación, categorías y piezas
  CategoryObject3D.jsx     Geometría 3D única por categoría
  CameraRig.jsx            FOV, giro horizontal y movimiento vertical
  effects/LightingRig.jsx  Iluminación base y luces cromáticas del texto
  effects/lightingLayers.js Capas Three.js para separar texto y contenedores
  Piece.jsx                Proyección visual de cada fragmento
  Modal.jsx                Visor enfocado de una pieza
  data/pieces.js           Categorías, posiciones y placeholders
  styles.css               Estilos de marcadores y visor
public/fonts/              Fuente local usada por el prototipo 3D
```

## Notas del prototipo

- El campo mantiene una curvatura panorámica y un giro horizontal continuo.
- La posición se genera de forma determinista para que el mismo conjunto de placeholders conserve su composición entre ejecuciones.
- Las categorías se generan una sola vez con `TextGeometry`, sin crear geometría durante cada frame.
- Los contenidos son placeholders visuales de prueba. La siguiente fase puede sustituirlos por imágenes, vídeos, loops, sonidos o prototipos reales sin cambiar el modelo espacial ni el comportamiento del visor.
