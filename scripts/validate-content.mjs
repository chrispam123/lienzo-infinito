#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'

const projectRoot = process.cwd()
const manifestPath = path.join(
  projectRoot,
  'src',
  'content',
  'contentManifest.json',
)

const VALID_CATEGORIES = new Set([
  'Webs',
  'Móviles',
  'Windows',
  '3D',
  'Lienzo',
])

const VALID_FORMATS = new Set(['horizontal', 'vertical', 'square'])
const VALID_TYPES = new Set(['photo', 'video', 'magazine'])
const VALID_TARGETS = new Set(['_blank', '_self'])
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif'])
const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mov'])

function fail(errors, id, message) {
  errors.push(`${id || '<sin id>'}: ${message}`)
}

function resolvePublicAsset(assetPath) {
  if (typeof assetPath !== 'string' || !assetPath.startsWith('/')) {
    return null
  }

  return path.join(projectRoot, 'public', assetPath.slice(1))
}

function validateAsset(errors, id, assetPath, kind) {
  const absolutePath = resolvePublicAsset(assetPath)

  if (!absolutePath) {
    fail(errors, id, `${kind} debe ser una ruta local que empiece por "/"`)
    return
  }

  if (!fs.existsSync(absolutePath)) {
    fail(errors, id, `${kind} no existe: ${assetPath}`)
  }
}

function validateExtension(errors, id, assetPath, kind, extensions) {
  if (typeof assetPath !== 'string') return

  const extension = path.extname(assetPath).toLowerCase()
  if (!extensions.has(extension)) {
    fail(errors, id, `${kind} tiene una extensión no compatible: ${extension || '<sin extensión>'}`)
  }
}

function validateOptionalBoolean(errors, id, value, field) {
  if (value !== undefined && typeof value !== 'boolean') {
    fail(errors, id, `${field} debe ser booleano`)
  }
}

function validateMedia(errors, entry) {
  const { id, media } = entry

  if (media === null || media === undefined) return

  if (typeof media !== 'object' || Array.isArray(media)) {
    fail(errors, id, 'media debe ser null o un objeto')
    return
  }

  if (!media.cover || typeof media.cover !== 'object' || Array.isArray(media.cover)) {
    fail(errors, id, 'media.cover es obligatorio y debe ser un objeto')
  } else {
    if (!['image', 'video'].includes(media.cover.type)) {
      fail(errors, id, `media.cover.type no válido: ${media.cover.type}`)
    }

    validateAsset(errors, id, media.cover.src, 'media.cover.src')
    validateExtension(
      errors,
      id,
      media.cover.src,
      'media.cover.src',
      media.cover.type === 'video' ? VIDEO_EXTENSIONS : IMAGE_EXTENSIONS,
    )
    validateOptionalBoolean(errors, id, media.cover.autoplay, 'media.cover.autoplay')
    validateOptionalBoolean(errors, id, media.cover.loop, 'media.cover.loop')
    validateOptionalBoolean(errors, id, media.cover.muted, 'media.cover.muted')
  }

  if (!media.main || typeof media.main !== 'object' || Array.isArray(media.main)) {
    fail(errors, id, 'media.main es obligatorio y debe ser un objeto')
  } else {
    if (!['image', 'video'].includes(media.main.type)) {
      fail(errors, id, `media.main.type no válido: ${media.main.type}`)
    }

    validateAsset(errors, id, media.main.src, 'media.main.src')
    validateExtension(
      errors,
      id,
      media.main.src,
      'media.main.src',
      media.main.type === 'video' ? VIDEO_EXTENSIONS : IMAGE_EXTENSIONS,
    )
    validateOptionalBoolean(errors, id, media.main.autoplay, 'media.main.autoplay')
    validateOptionalBoolean(errors, id, media.main.loop, 'media.main.loop')
    validateOptionalBoolean(errors, id, media.main.muted, 'media.main.muted')
  }
}

function validateLink(errors, entry) {
  if (entry.link === null || entry.link === undefined) return

  if (typeof entry.link !== 'object' || Array.isArray(entry.link)) {
    fail(errors, entry.id, 'link debe ser null o un objeto')
    return
  }

  try {
    const url = new URL(entry.link.href)
    if (!['http:', 'https:'].includes(url.protocol)) {
      fail(errors, entry.id, 'link.href debe usar http o https')
    }
  } catch {
    fail(errors, entry.id, 'link.href no es una URL válida')
  }

  if (entry.link.target && !VALID_TARGETS.has(entry.link.target)) {
    fail(errors, entry.id, `link.target no permitido: ${entry.link.target}`)
  }
}

if (!fs.existsSync(manifestPath)) {
  console.error(`[ERROR] No existe el manifiesto: ${manifestPath}`)
  process.exit(1)
}

let manifest

try {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
} catch (error) {
  console.error(`[ERROR] JSON inválido en contentManifest.json: ${error.message}`)
  process.exit(1)
}

const errors = []
const ids = new Set()
const slots = new Set()

if (!Array.isArray(manifest)) {
  fail(errors, null, 'el manifiesto debe ser un array')
}

for (const entry of manifest || []) {
  const id = entry?.id

  if (!id || typeof id !== 'string') {
    fail(errors, id, 'id obligatorio')
  } else if (ids.has(id)) {
    fail(errors, id, 'id duplicado')
  } else {
    ids.add(id)
  }

  if (!VALID_CATEGORIES.has(entry?.category)) {
    fail(errors, id, `categoría no válida: ${entry?.category}`)
  }

  if (!Number.isInteger(entry?.slotIndex) || entry.slotIndex < 0) {
    fail(errors, id, 'slotIndex debe ser un entero positivo')
  } else {
    const slotKey = `${entry.category}:${entry.slotIndex}`
    if (slots.has(slotKey)) fail(errors, id, `slot duplicado: ${slotKey}`)
    slots.add(slotKey)
  }

  if (!VALID_FORMATS.has(entry?.format)) {
    fail(errors, id, `format no válido: ${entry?.format}`)
  }

  if (!VALID_TYPES.has(entry?.type)) {
    fail(errors, id, `type no válido: ${entry?.type}`)
  }

  validateMedia(errors, entry || {})
  validateLink(errors, entry || {})
}

if (errors.length > 0) {
  console.error('[CONTENT] Validación fallida')
  errors.forEach((error) => console.error(`- ${error}`))
  process.exit(1)
}

console.log(`[CONTENT] OK — ${manifest.length} registros, ${ids.size} IDs únicos`)
