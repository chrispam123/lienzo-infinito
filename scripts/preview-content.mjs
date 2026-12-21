import { execFileSync } from 'node:child_process'
import { statSync, existsSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'

const divider = '─'.repeat(60)
const labels = { cover: 'Portada', main: 'Al entrar' }
const ask = async (rl, prompt) => (await rl.question(prompt)).trim()

function chooseFile() {
  const command = `
    $ErrorActionPreference = 'Stop'
    [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
    Add-Type -AssemblyName System.Windows.Forms
    $dialog = New-Object System.Windows.Forms.OpenFileDialog
    $dialog.Filter = 'Multimedia|*.mp4;*.webm;*.jpg;*.jpeg;*.png;*.webp;*.avif'
    if ($dialog.ShowDialog() -eq 'OK') { [Console]::Write($dialog.FileName) }
    $dialog.Dispose()
  `
  return execFileSync('powershell.exe', ['-NoProfile', '-STA', '-Command', command],
    { encoding: 'utf8', windowsHide: true }).trim()
}

const limits = {
  cover: { mb: 5, pixels: 720 },
  main: { mb: 50, pixels: 1080 },
}

function inspect(file, extensions, role) {
  const ext = path.extname(file).toLowerCase()
  const type = Object.keys(extensions).find(key => extensions[key].has(ext))
  if (!type || ext === '.mov') throw Error('Elige MP4, WebM, JPG, PNG, WebP o AVIF.')
  const info = statSync(file, { throwIfNoEntry: false })
  if (!info?.isFile() || !info.size) throw Error('No encuentro el archivo o está vacío.')
  const { mb, pixels } = limits[role]
  if (type === 'video' && info.size > mb * 1_000_000) {
    throw Error(`${labels[role]} admite hasta ${mb} MB. El vídeo pesa ${(info.size / 1e6).toFixed(2)} MB.`)
  }
  if (info.size > 100 * 1024 ** 2) throw Error('Supera los 100 MiB por archivo del flujo con GitHub.')
  const fingerprint = createHash('sha256').update(readFileSync(file)).digest('hex')
  let container
  let stream
  try {
    const data = execFileSync('ffprobe', [
      '-v', 'error', '-protocol_whitelist', 'file', '-select_streams', 'V:0',
      '-show_entries', 'format=format_name,duration:format_tags=major_brand:stream=width,height,duration,codec_name:stream_tags=rotate:stream_side_data=rotation',
      '-of', 'json', file,
    ], { encoding: 'utf8', timeout: 15000, windowsHide: true })
    const probe = JSON.parse(data)
    container = probe.format
    stream = probe.streams[0]
  } catch (error) {
    if (error.code === 'ENOENT') throw Error('Se necesita ffprobe para leer las dimensiones.')
  }
  if (!stream?.width || !stream.height) throw Error('No se pudo leer la imagen o el vídeo.')
  const rotation = stream.side_data_list?.find(item => item.rotation != null)?.rotation
    ?? stream.tags?.rotate ?? 0
  const [w, h] = Math.abs(Number(rotation)) % 180 === 90
    ? [stream.height, stream.width] : [stream.width, stream.height]
  const format = w === h ? 'Cuadrado' : w > h ? 'Horizontal' : 'Vertical'
  const warnings = []
  let details = `${type === 'video' ? 'Vídeo' : 'Imagen'} · ${w} × ${h} · ${format} · ${(info.size / 1e6).toFixed(2)} MB`
  if (type === 'video') {
    const formats = container.format_name.split(',')
    if (ext === '.mp4' ? !formats.includes('mp4') || /^(qt|avif)/.test(container.tags?.major_brand)
      : !formats.includes('webm') || !['vp8', 'vp9', 'av1'].includes(stream.codec_name)) {
      throw Error('El contenido no coincide con el formato de vídeo seleccionado.')
    }
    const seconds = Number(stream.duration || container.duration)
    if (!Number.isFinite(seconds) || seconds <= 0) throw Error('Duración de vídeo inválida.')
    details += ` · ${seconds.toFixed(1)} s`
    if (Math.min(w, h) > pixels) warnings.push(`Resolución superior a ${pixels}p.`)
    if (role === 'cover' && (seconds < 5 || seconds > 15)) {
      warnings.push('Para la portada se recomiendan entre 5 y 15 segundos.')
    }
    console.log('Comprobando la reproducción del vídeo…')
    try {
      execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-protocol_whitelist', 'file',
        '-i', file, '-map', '0:V:0', '-map', '0:a?', '-abort_on', 'empty_output_stream',
        '-f', 'null', '-'], { windowsHide: true, timeout: 120000, stdio: 'pipe' })
    } catch (error) {
      if (error.code === 'ENOENT') throw Error('Se necesita FFmpeg para comprobar el vídeo.')
      throw Error('No se pudo completar la reproducción de prueba. Revisa el archivo o vuelve a exportarlo.')
    }
  }
  return { ext, type, format, ratio: w / h, details, warnings, fingerprint }
}

async function pickMedia(rl, entry, role, config) {
  const expected = config[role]
  console.log(`\n${labels[role]} · ${expected}`)
  console.log(`Vídeo MP4 o WebM · máximo ${limits[role].mb} MB · recomendado ${limits[role].pixels}p`)
  console.log(role === 'cover' ? '5–15 s · automático, en bucle y sin sonido' :
    'Duración libre · inicio automático silenciado, con control de sonido')
  const choice = await ask(rl, '1 Abrir selector de Windows   2 Pegar ruta   0 Volver > ')
  let file
  if (choice === '1') {
    try { file = chooseFile() } catch {
      console.log('No se pudo abrir la ventana. Usa la opción 2 para pegar la ruta.')
      return
    }
  } else if (choice === '2') {
    file = (await ask(rl, 'Pega la ruta del archivo y pulsa Enter > ')).replace(/^"|"$/g, '')
  } else return
  if (!file) return
  file = path.resolve(file)
  const media = inspect(file, config.extensions, role)
  console.log(path.basename(file), '·', media.details)
  if (media.format !== expected) {
    console.log(`Esta superficie requiere formato ${expected.toLowerCase()}. Elige otro archivo.`)
    return
  }
  const ratio = expected === 'Vertical' ? 9 / 16 : expected === 'Cuadrado' ? 1 :
    role === 'cover' ? 6.86 / 4.16 : 16 / 10
  const ratioWarning = Math.abs(media.ratio / ratio - 1) > 0.01
    ? role === 'cover' ? 'La portada puede verse deformada.' : 'El visor puede recortar la imagen.'
    : ''
  const warning = [...media.warnings, ratioWarning].filter(Boolean).join(' ')
  if (warning) console.log('AVISO ·', warning)
  if (!/^(s|sí|si)$/i.test(await ask(rl, '¿Añadir este archivo a la propuesta? [s/N] '))) return
  const base = role === 'cover' ? 'portada' : 'interior'
  let version = entry.media ? 2 : 1
  let target
  do {
    target = `/media/${entry.id}/${base}-v${version++}${media.ext}`
  } while (existsSync(path.join('public', target)))
  return { file, target, type: media.type, details: media.details, warning, fingerprint: media.fingerprint }
}

export async function previewChanges(rl, entry, config) {
  const draft = {}
  const isNew = !entry.media
  const link = entry.link?.href || 'Sin enlace'
  while (true) {
    const mode = config.writable ? 'EDICIÓN LOCAL' : 'SIMULACIÓN · SOLO LECTURA'
    console.log(`\n${divider}\n ${config.name}  |  ${mode}\n${divider}`)
    if (isNew) {
      const missing = Object.keys(labels).filter(role => !draft[role])
      console.log('NUEVA OBRA · POSICIÓN LIBRE')
      console.log(missing.length ? 'Pendiente · ' + missing.map(role => labels[role]).join(' y ') :
        config.writable ? 'Propuesta completa. Pulsa 5 para guardar.' :
          'Propuesta completa. Al salir se descartará la simulación.')
      console.log(divider)
    }
    for (const role of ['cover', 'main']) {
      const change = draft[role]
      console.log(`${labels[role]} · ${config[role]}`)
      if (!isNew) console.log('  Actual      ', entry.media[role].src)
      else if (!change) console.log('  Elige una imagen o un vídeo.')
      if (change) {
        console.log('  Propuesta   ', change.file)
        console.log('              ', change.details)
        if (change.warning) console.log('              ', change.warning)
        console.log('  Se copiaría a public' + change.target)
      }
    }
    console.log(isNew ? 'LECTURA · Opcional' : 'LECTURA')
    if (!isNew || !('link' in draft)) console.log('  Actual      ', link)
    if ('link' in draft) console.log('  Propuesta   ', draft.link)
    console.log(divider)
    console.log('1 Elegir portada        2 Elegir contenido al entrar')
    console.log('3 Enlace LECTURA        4 Descartar propuesta')
    if (config.writable) console.log('5 Guardar cambios en este ordenador')
    console.log('0 Volver al lienzo      Q Salir')
    const action = (await ask(rl, 'Elige una opción > ')).toLowerCase()
    if (action === '5' && config.writable) {
      if (!Object.keys(draft).length) {
        console.log('No hay cambios pendientes.')
        continue
      }
      if (isNew && (!draft.cover || !draft.main)) {
        console.log('Elige la portada y el contenido al entrar antes de guardar.')
        continue
      }
      const answer = await ask(rl, `Para confirmar los cambios de ${config.name} escribe GUARDAR > `)
      if (answer !== 'GUARDAR') {
        console.log('Guardado cancelado. La propuesta sigue disponible.')
        continue
      }
      try {
        const { saveChanges } = await import('./save-content.mjs')
        saveChanges(entry, draft)
        console.log(`${config.name} guardada y validada en local.`)
        return true
      } catch (error) {
        console.log('No se pudo guardar.', error.message)
      }
    } else if (action === '0' || action === 'q' || action === '4') {
      if (Object.keys(draft).length &&
          !/^(s|sí|si)$/i.test(await ask(rl, '¿Descartar la propuesta? [s/N] '))) continue
      if (action !== '4') return action === 'q'
      for (const key of Object.keys(draft)) delete draft[key]
    } else if (action === '1' || action === '2') {
      const role = action === '1' ? 'cover' : 'main'
      try {
        const change = await pickMedia(rl, entry, role, config)
        if (change) draft[role] = change
      } catch (error) {
        console.log(error.message)
      }
    } else if (action === '3') {
      const value = await ask(rl, 'Pega la URL, escribe QUITAR o pulsa Enter para volver > ')
      if (!value) continue
      if (value.toUpperCase() === 'QUITAR') draft.link = 'Sin enlace'
      else if (/^https?:\/\//i.test(value) && URL.canParse(value)) draft.link = value
      else console.log('Dirección inválida. Usa https:// o http://')
      if (draft.link === link) delete draft.link
    } else console.log('Elige una opción del menú.')
  }
}
