import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { validateContent } from './content-rules.mjs'
import { isDeepStrictEqual } from 'node:util'

export function saveChanges(entry, draft) {
  const file = 'src/content/contentManifest.json'
  const original = fs.readFileSync(file, 'utf8')
  const catalog = JSON.parse(original)
  const current = catalog.find(item => item.id === entry.id)
  if (!/^[a-z0-9-]+$/.test(entry.id) || !isDeepStrictEqual(current, entry)) {
    throw Error('La obra ha cambiado. Vuelve a abrir el asistente.')
  }

  if (!current.media) {
    if (!draft.cover || !draft.main) throw Error('Se requieren portada e interior.')
    current.media = { cover: {}, main: {} }
  }
  const folder = 'public/media/' + entry.id
  const copies = []
  for (const role of ['cover', 'main']) {
    const change = draft[role]
    if (!change) continue
    const prefix = role === 'cover' ? 'portada' : 'interior'
    if (!change.target.startsWith('/media/' + entry.id + '/' + prefix + '-v') ||
        !/^\/media\/[a-z0-9-]+\/[a-z]+-v\d+\.[a-z0-9]+$/.test(change.target)) {
      throw Error('Destino multimedia inválido.')
    }
    copies.push([change.file, path.join('public', change.target), change.fingerprint])
    Object.assign(current.media[role], { type: change.type, src: change.target })
  }
  if ('link' in draft) {
    current.link = draft.link === 'Sin enlace' ? null :
      { target: '_blank', ...current.link, href: draft.link }
  }

  // Mantener intacto el resto del catálogo, incluidos los saltos de línea.
  const records = [...original.matchAll(/^  \{\r?\n[\s\S]*?^  \}(?=,?\s*$)/gm)]
  const record = records[catalog.indexOf(current)]
  if (!record || !isDeepStrictEqual(JSON.parse(record[0]), entry)) {
    throw Error('No se pudo aislar la obra seleccionada.')
  }
  const newline = original.includes('\r\n') ? '\r\n' : '\n'
  const updated = '  ' + JSON.stringify(current, null, 2).replaceAll('\n', newline + '  ')
  const next = original.slice(0, record.index) + updated + original.slice(record.index + record[0].length)
  if (!isDeepStrictEqual(JSON.parse(next), catalog)) throw Error('No se pudo verificar el cambio.')

  const temporary = file + '.' + randomUUID() + '.tmp'
  const created = []
  let directory
  try {
    if (copies.length) directory = fs.mkdirSync(folder, { recursive: true })
    for (const [source, target, fingerprint] of copies) {
      fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL)
      created.push(target)
      if (createHash('sha256').update(fs.readFileSync(target)).digest('hex') !== fingerprint) {
        throw Error('El archivo cambió tras la revisión. Vuelve a seleccionarlo.')
      }
    }
    const errors = validateContent(catalog)
    if (errors.length) throw Error(errors.join('\n'))
    fs.writeFileSync(temporary, next, { flag: 'wx' })
    if (fs.readFileSync(file, 'utf8') !== original) throw Error('El catálogo cambió durante el guardado.')
    fs.renameSync(temporary, file)
  } catch (error) {
    fs.rmSync(temporary, { force: true })
    for (const target of created) fs.unlinkSync(target)
    if (directory) fs.rmdirSync(folder)
    throw error
  }
}
