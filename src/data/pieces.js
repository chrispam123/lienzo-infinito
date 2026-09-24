// Datos del LAB.
//
// X = categorías de proyecto: cada categoría ocupa una posición horizontal
// dentro del campo curvo.
// Y = espacio visual abierto: se conserva la distribución vertical irregular
// del prototipo, pero ya no se muestran divisiones ni marcadores mensuales.
//
// Las piezas conservan variaciones locales de profundidad y posición, pero
// su formato visual pertenece a un sistema cerrado de tres proporciones.

import { getContentBySlot } from '../content/contentProvider.js'

export const RADIUS = 59.96

function mulberry32(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(20260913)

function pick(arr) {
  return arr[Math.floor(rand() * arr.length)]
}

function randRange(min, max) {
  return min + rand() * (max - min)
}

// Identidad física de los contenedores del LAB.
// El contenido puede ser vídeo, captura, imagen o animación; no determina
// las dimensiones del contenedor.
export const MEDIA_FORMATS = {
  vertical: { width: 4.0, height: 5.0 },
  horizontal: { width: 7.2, height: 4.5 },
  square: { width: 5.0, height: 5.0 },
}

const MEDIA_FORMAT_KEYS = Object.keys(MEDIA_FORMATS)

function pickFormat() {
  return pick(MEDIA_FORMAT_KEYS)
}

// Las categorías son las anclas del eje X. La navegación, la curvatura y
// la resistencia horizontal siguen siendo exactamente las del prototipo.
export const PROJECT_CATEGORIES = ['Webs', 'Móviles', 'Windows', '3D', 'Lienzo']
const CATEGORY_STEP = 360 / PROJECT_CATEGORIES.length

export const CATEGORY_MARKERS = PROJECT_CATEGORIES.map((projectType, i) => ({
  projectType,
  longitude: i * CATEGORY_STEP,
}))

// Cada categoría recibe exactamente 12 piezas: tres columnas por cuatro filas.
// La separación se calcula pensando en el formato horizontal, que es el más
// ancho; de esta forma los formatos vertical y cuadrado también respiran.
const GRID_COLUMNS = 3
const GRID_ROWS = 4
const PIECES_PER_CATEGORY = GRID_COLUMNS * GRID_ROWS
const GRID_VERTICAL_TOP = 10.5
const GRID_VERTICAL_STEP = 6.4
const GRID_VERTICAL_JITTER = 0.16
const GRID_LONGITUDE_OFFSETS = [-18, 0, 18]
const GRID_LONGITUDE_JITTER = 1.2

function piecesForCategory(projectType, categoryLongitude) {
  return Array.from({ length: PIECES_PER_CATEGORY }, (_, gridIndex) => {
    const row = Math.floor(gridIndex / GRID_COLUMNS)
    const column = gridIndex % GRID_COLUMNS
    // Estos valores se siguen calculando para conservar exactamente la
    // secuencia determinista anterior. El manifiesto toma la fuente de
    // verdad del contenido y de la presentación.
    const generatedKind = pick(['photo', 'photo', 'magazine', 'video'])
    const generatedFormat = pickFormat()
    const longitudeOffset = GRID_LONGITUDE_OFFSETS[column] + randRange(
      -GRID_LONGITUDE_JITTER,
      GRID_LONGITUDE_JITTER
    )
    const generatedVertical = GRID_VERTICAL_TOP - row * GRID_VERTICAL_STEP + randRange(
      -GRID_VERTICAL_JITTER,
      GRID_VERTICAL_JITTER
    )
    const generatedAccent = pick(['ochre', 'lime', 'blue', 'red'])
    const generatedRoll = randRange(-4.5, 4.5)
    const generatedDepth = randRange(0, 0.6)
    const content = getContentBySlot(projectType, gridIndex)
    const id = content?.id || `${projectType.toLowerCase()}-${String(gridIndex + 1).padStart(2, '0')}`

    return {
      projectType,
      slotIndex: gridIndex,
      slotPosition: row,
      vertical: generatedVertical,
      kind: content?.type || generatedKind,
      format: content?.format || generatedFormat,
      accent: content?.accent || generatedAccent,
      rollDeg: generatedRoll,
      depthOffset: generatedDepth,
      longitude: categoryLongitude + longitudeOffset,
      id,
      displayId: content?.legacyId || id,
      media: content?.media || null,
      link: content?.link || null,
    }
  })
}

function buildPieces() {
  return CATEGORY_MARKERS.flatMap(({ projectType, longitude: categoryLongitude }) => (
    piecesForCategory(projectType, categoryLongitude)
  ))
}

export const PIECES = buildPieces()

export const ACCENT_COLORS = {
  ochre: '#c68a3d',
  blue: '#3d6bc6',
  lime: '#a4c63d',
  red: '#c63d4f',
}

export const CONTAINER_LINE_COLOR = '#BFFF00'

export const KIND_LABELS = {
  photo: 'Foto',
  magazine: 'Revista',
  video: 'Video',
}
