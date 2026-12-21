#!/usr/bin/env node

import { validateContent } from './content-rules.mjs'
import fs from 'node:fs'
import path from 'node:path'

const projectRoot = process.cwd()
const manifestPath = path.join(
  projectRoot,
  'src',
  'content',
  'contentManifest.json',
)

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

const errors = validateContent(manifest)

if (errors.length > 0) {
  console.error('[CONTENT] Validación fallida')
  errors.forEach((error) => console.error(`- ${error}`))
  process.exit(1)
}

console.log(`[CONTENT] OK — ${manifest.length} registros, ${manifest.length} IDs únicos`)
