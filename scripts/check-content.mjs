#!/usr/bin/env node

import { VALID_CATEGORIES, GRID_COLUMNS, GRID_ROWS, IMAGE_EXTENSIONS, VIDEO_EXTENSIONS,
  resolvePublicAsset, validateContent } from './content-rules.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { createInterface } from 'node:readline/promises'

const projectRoot = process.cwd()
const manifestPath = path.join(projectRoot, 'src', 'content', 'contentManifest.json')
const publicRoot = path.join(projectRoot, 'public')
const mediaRoot = path.join(publicRoot, 'media')

const CATEGORY_ORDER = [...VALID_CATEGORIES]
const CATEGORY_LABELS = {
  Webs: 'WEBS',
  'Móviles': 'ANDROID / MÓVILES',
  Windows: 'WINDOWS',
  '3D': '3D',
  Lienzo: 'LIENZO',
}
const GRID_CELL_WIDTH = 24

function collectFiles(directory) {
  if (!fs.existsSync(directory)) return []

  const files = []

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectFiles(absolutePath))
    } else if (entry.isFile()) {
      files.push(absolutePath)
    }
  }

  return files
}

function increment(map, key) {
  map.set(key, (map.get(key) || 0) + 1)
}

function printCounts(title, counts) {
  console.log(title)
  for (const [key, count] of counts) {
    console.log(`  - ${key}: ${count}`)
  }
}

function getFormatCode(format) {
  return {
    horizontal: 'H',
    vertical: 'V',
    square: 'C',
  }[format] || '?'
}

if (!fs.existsSync(manifestPath)) {
  console.error(`[CONTENT CHECK] No existe ${manifestPath}`)
  process.exit(1)
}

let manifest

try {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
} catch (error) {
  console.error(`[CONTENT CHECK] JSON inválido: ${error.message}`)
  process.exit(1)
}

if (!Array.isArray(manifest)) {
  console.error('[CONTENT CHECK] El manifiesto debe ser un array')
  process.exit(1)
}

const issues = validateContent(manifest)
if (issues.length) {
  console.error(issues.join('\n'))
  process.exit(1)
}
const referencedAssets = new Set()
const categoryCounts = new Map()
const formatCounts = new Map()
const coverCounts = new Map()
const mainCounts = new Map()
let piecesWithoutMedia = 0

for (const entry of manifest) {
  increment(categoryCounts, entry.category)
  increment(formatCounts, entry.format)
  if (!entry.media) {
    piecesWithoutMedia++
    continue
  }
  increment(coverCounts, entry.media.cover.type)
  increment(mainCounts, entry.media.main.type)
  for (const media of [entry.media.cover, entry.media.main]) {
    referencedAssets.add(resolvePublicAsset(media.src))
  }
}

const mediaFiles = collectFiles(mediaRoot).map((file) => path.normalize(file))
const orphanAssets = mediaFiles.filter((file) => !referencedAssets.has(file))
const showTechnical = process.argv.includes('--technical')
const edit = process.argv.includes('--edit') && !process.argv.includes('--simulate')
const editor = edit || process.argv.includes('--simulate')
const totalFreeEntries = manifest.filter((entry) => !entry?.media).length
const canInteract = Boolean(process.stdin.isTTY && process.stdout.isTTY && !showTechnical)

function getCategoryEntries(category) {
  return manifest
    .filter((entry) => entry?.category === category)
    .sort((first, second) => (first.slotIndex ?? 0) - (second.slotIndex ?? 0))
}

function getFormatLabel(format) {
  return {
    horizontal: 'Horizontal',
    vertical: 'Vertical',
    square: 'Cuadrado',
  }[format] || format || 'Sin formato'
}

function getModalFormat(entry) {
  if (entry.orientation === 'landscape') return 'Horizontal'
  if (entry.orientation === 'portrait') return 'Vertical'
  if (entry.orientation === 'square') return 'Cuadrado'
  if (entry.format === 'vertical') return 'Horizontal'
  return getFormatLabel(entry.format)
}

function printMediaDetail(label, media, expectedFormat) {
  const expectedType = expectedFormat === 'Horizontal'
    ? 'vídeo o imagen horizontal'
    : expectedFormat === 'Vertical'
      ? 'vídeo o imagen vertical'
      : 'vídeo o imagen cuadrada'

  console.log(`  ${label} (${expectedFormat})`)
  console.log(`    Recomendado: ${expectedType}`)
  if (media?.type && media?.src) {
    console.log(`    Actual      : ${media.type} · ${media.src}`)
  } else {
    console.log('    Actual      : sin archivo configurado')
  }
  console.log('    Se puede cambiar: tipo y archivo')
}

function printSelectedPosition(entry, category, position) {
  const isOccupied = Boolean(entry.media)
  const coverFormat = getFormatLabel(entry.format)
  const mainFormat = getModalFormat(entry)
  const link = entry.link?.href

  console.log('\n============================================================')
  console.log(isOccupied ? ' OBRA SELECCIONADA · CONTENIDO ACTUAL' : ' POSICIÓN SELECCIONADA · LIBRE')
  console.log('============================================================')
  console.log(`  Categoría : ${CATEGORY_LABELS[category]}`)
  console.log(`  Posición  : ${String(position).padStart(2, '0')}`)
  console.log(`  ID        : ${entry.id}`)
  console.log(`  Formato del contenedor: ${getFormatLabel(entry.format)}`)
  console.log('------------------------------------------------------------')
  printMediaDetail('PORTADA · se ve en el lienzo', entry.media?.cover, coverFormat)
  console.log('------------------------------------------------------------')
  printMediaDetail('AL ENTRAR · ventana multimedia', entry.media?.main, mainFormat)
  console.log('------------------------------------------------------------')
  console.log('  LECTURA')
  console.log(`    Actual      : ${link || 'sin enlace'}`)
  console.log('    Se puede cambiar: dirección web o dejar sin enlace')
  console.log('------------------------------------------------------------')
  console.log('Esta ficha solo informa. No se ha cambiado ningún archivo.')
  console.log('============================================================')
}

function printCategoryGrid(category, entries) {
  const entriesBySlot = new Map(
    entries.map((entry) => [entry.slotIndex, entry])
  )
  const border = `+${Array.from(
    { length: GRID_COLUMNS },
    () => '-'.repeat(GRID_CELL_WIDTH)
  ).join('+')}+`

  console.log(`\n${CATEGORY_LABELS[category]} · POSICIONES DEL LIENZO`)
  console.log('Orden: izquierda a derecha y de arriba hacia abajo')
  console.log('')
  console.log(border)

  for (let row = 0; row < GRID_ROWS; row += 1) {
    const cells = []

    for (let column = 0; column < GRID_COLUMNS; column += 1) {
      const position = row * GRID_COLUMNS + column + 1
      const entry = entriesBySlot.get(position - 1)
      const status = entry?.media ? 'OCUPADA' : entry ? 'LIBRE' : 'SIN REGISTRO'
      const id = entry?.id || 'sin posición'
      const format = entry ? getFormatCode(entry.format) : '-'
      cells.push([
        `${String(position).padStart(2, '0')}  ${status}`,
        `${id}  ${format}`,
      ])
    }

    for (let line = 0; line < 2; line += 1) {
      console.log(
        cells
          .map((cell) => `|${cell[line].padEnd(GRID_CELL_WIDTH)}`)
          .join('') + '|'
      )
    }

    console.log(border)
  }

  console.log('  LIBRE = disponible para una obra · OCUPADA = ya tiene contenido')
  console.log('  H = horizontal · V = vertical · C = cuadrado')
}

function printCompactDashboard() {
  console.log('============================================================')
  console.log(' DÓNDE PUBLICAR UNA OBRA')
  console.log('============================================================')
  console.log(`Hay ${totalFreeEntries} posiciones libres de ${manifest.length}.`)
  console.log('Formato: [slot id H/V/C] · H horizontal · V vertical · C cuadrado\n')

  for (const category of CATEGORY_ORDER) {
    const entries = getCategoryEntries(category)
    const freeEntries = entries.filter((entry) => !entry?.media)
    const occupiedEntries = entries.filter((entry) => Boolean(entry?.media))
    const freeLabels = freeEntries.map((entry) => (
      `[${String(entry.slotIndex).padStart(2, '0')} ${entry.id} ${getFormatCode(entry.format)}]`
    ))
    const occupiedLabels = occupiedEntries.map((entry) => (
      `[${String(entry.slotIndex).padStart(2, '0')} ${entry.id} ${getFormatCode(entry.format)}]`
    ))

    console.log(
      `${CATEGORY_LABELS[category].padEnd(19)} ${freeEntries.length} libres / ${entries.length} · ${freeLabels.join(' ') || 'ninguna'}`
    )
    console.log(
      `${''.padEnd(19)} ocupadas: ${occupiedLabels.join(' ') || 'ninguna'}`
    )
  }

  console.log('\nPara empezar: elige una posición libre y conserva su id, categoría y slotIndex.')
}

function printTechnicalReport() {
  console.log('\n------------------------------------------------------------')
  console.log(' DIAGNÓSTICO TÉCNICO')
  console.log('------------------------------------------------------------')
  console.log(`Piezas: ${manifest.length}`)
  console.log(`IDs únicos: ${manifest.length}`)
  console.log(`Slots únicos: ${manifest.length}`)
  console.log(`Piezas sin multimedia: ${piecesWithoutMedia}`)
  console.log(`Assets referenciados: ${referencedAssets.size}`)
  console.log(`Archivos encontrados en public/media: ${mediaFiles.length}`)
  console.log(`Assets no referenciados: ${orphanAssets.length}`)
  printCounts('Piezas por categoría:', categoryCounts)
  printCounts('Piezas por formato:', formatCounts)
  printCounts('Portadas:', coverCounts)
  printCounts('Contenido principal:', mainCounts)
}

if (orphanAssets.length > 0) {
  console.log('\n[AVISO] Archivos multimedia no referenciados:')
  for (const file of orphanAssets) {
    console.log(`  - /${path.relative(publicRoot, file).replaceAll(path.sep, '/')}`)
  }
}

async function openSelectionMenu() {
  const readline = createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  try {
    while (true) {
      console.log('\n============================================================')
      console.log(editor ? ' ELIGE UNA CATEGORÍA PARA CREAR O MODIFICAR UNA OBRA' : ' ELIGE DÓNDE PUBLICAR')
      console.log('============================================================')
      console.log(edit ? 'Edición local de las 60 posiciones. Confirma con GUARDAR.' :
        editor ? 'Solo lectura. Los cambios se descartan al salir.' :
        `Hay ${totalFreeEntries} posiciones libres de ${manifest.length}.\n`)

      CATEGORY_ORDER.forEach((category, index) => {
        const entries = getCategoryEntries(category)
        const freeCount = entries.filter((entry) => !entry?.media).length
        const count = editor ? `${freeCount} libres · ${entries.length - freeCount} ocupadas` : `${freeCount} posiciones libres`
        console.log(`  ${index + 1}) ${CATEGORY_LABELS[category]} — ${count}`)
      })
      console.log('  0) Salir')
      console.log('------------------------------------------------------------')

      const categoryAnswer = (await readline.question('Escribe el número de la categoría: ')).trim()
      if (categoryAnswer === '0' || categoryAnswer.toLowerCase() === 'q') return

      const categoryIndex = Number(categoryAnswer) - 1
      if (!Number.isInteger(categoryIndex) || !CATEGORY_ORDER[categoryIndex]) {
        console.log('Opción no válida. Elige un número del 1 al 5.')
        continue
      }

      const category = CATEGORY_ORDER[categoryIndex]
      const categoryEntries = getCategoryEntries(category)
      const entriesByPosition = new Map(
        categoryEntries.map((entry) => [entry.slotIndex + 1, entry])
      )

      while (true) {
        printCategoryGrid(category, categoryEntries)
        console.log('  0) Volver a las categorías')
        console.log('------------------------------------------------------------')

        const positionAnswer = (await readline.question('Elige una posición del 1 al 12: ')).trim()
        if (positionAnswer === '0') break

        const position = Number(positionAnswer)
        const selected = entriesByPosition.get(position)
        if (!Number.isInteger(position) || position < 1 || position > 12 || !selected) {
          console.log('Opción no válida. Elige una posición del 1 al 12.')
          continue
        }

        if (editor) {
          const { previewChanges } = await import('./preview-content.mjs')
          const exit = await previewChanges(readline, selected, {
            writable: edit,
            name: `${CATEGORY_LABELS[category]} · ${String(position).padStart(2, '0')}`,
            cover: getFormatLabel(selected.format),
            main: getModalFormat(selected),
            extensions: { video: VIDEO_EXTENSIONS, image: IMAGE_EXTENSIONS },
          })
          if (exit) return
          continue
        }
        printSelectedPosition(selected, category, position)

        const again = (await readline.question('\n¿Quieres elegir otra posición? [S/n]: ')).trim().toLowerCase()
        if (again === 'n' || again === 'no') return
        break
      }
    }
  } finally {
    readline.close()
    process.stdin.pause()
  }
}

if (editor && !canInteract) {
  console.error('Abre PowerShell en el proyecto y ejecuta npm run content:edit directamente.')
  process.exitCode = 1
} else if (canInteract) {
  console.log('[CONTENT CHECK] Estructura correcta.\n')
  await openSelectionMenu()
} else {
  printCompactDashboard()
  if (showTechnical) printTechnicalReport()
  console.log('\n[CONTENT CHECK] No se encontraron errores estructurales')
}
