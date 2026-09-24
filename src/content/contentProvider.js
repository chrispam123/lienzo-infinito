import LOCAL_CONTENT_MANIFEST from './contentManifest.json'

const contentById = new Map(
  LOCAL_CONTENT_MANIFEST.map((entry) => [entry.id, entry]),
)

const contentBySlot = new Map(
  LOCAL_CONTENT_MANIFEST.map((entry) => [
    `${entry.category}:${entry.slotIndex}`,
    entry,
  ]),
)

// El resto de la aplicación consultará este proveedor, no el archivo físico
// del manifiesto. Más adelante podremos sustituirlo por un proveedor remoto
// sin cambiar Piece, Modal ni los componentes 3D.
export function getContentById(contentId) {
  return contentById.get(contentId) || null
}

export function getContentBySlot(category, slotIndex) {
  return contentBySlot.get(`${category}:${slotIndex}`) || null
}

export function getLocalContentForPiece(piece) {
  return contentById.get(piece.id)
    || getContentBySlot(piece.projectType, piece.slotIndex)
    || null
}
