# lienzo-infinito

Lienzo 3D interactivo construido con React, Vite y Three.js. La escena presenta prototipos multimedia organizados por categorías. Cada pieza puede mostrar una imagen o un reel en miniatura y abrir una imagen o vídeo principal mediante un manifiesto de contenido.

## Stack

- React + Vite
- Three.js / React Three Fiber
- Terraform para AWS
- Amazon S3 privado como almacenamiento
- CloudFront como CDN y acceso HTTPS
- GitHub Actions para validación, build y despliegue

## Estructura principal

```text
public/media/                 imágenes, reels y vídeos
public/fonts/                 fuentes y recursos tipográficos
public/textures/              texturas del lienzo
src/content/contentManifest.json  catálogo de piezas
scripts/validate-content.mjs  validación del contenido
infra/bootstrap/              creación inicial del bucket de estado
infra/production/             infraestructura de producción
.github/workflows/            CI/CD de contenido e infraestructura
FLUJO.txt                     infraestructura y despliegue
flujocontenido.txt            procedimiento para publicar obras
```

## Desarrollo local

```bash
npm ci
npm run validate:content
npm run dev
```

Antes de hacer push, comprobar también el build:

```bash
npm run build
```

## Gestionar obras en local

- `npm run content:check` consulta las 60 posiciones. Añade `-- --technical` para ver el diagnóstico.
- `npm run content:edit` permite crear o modificar una obra. Añade `-- --simulate` para practicar sin guardar.

Elige categoría y posición (01–12, de izquierda a derecha). En una posición libre añade portada e interior. LECTURA es opcional. Revisa la propuesta, pulsa 5 y escribe `GUARDAR`. El asistente copia los archivos en `public/media/<id>/` y valida el catálogo antes de sustituirlo.

Para multimedia necesitas FFmpeg y ffprobe en el PATH. Vídeos MP4 o WebM de hasta 5 MB en portada (720p, 5–15 s recomendados) y 50 MB en el interior (1080p recomendado). Revisa los cambios en local antes de hacer commit.

## Automatización

- Un `push` a `main` que modifica la aplicación valida el manifiesto, genera `dist/`, publica el resultado en S3 e invalida CloudFront.
- Un Pull Request que modifica `infra/` ejecuta `terraform plan`.
- El cambio de infraestructura se aplica desde GitHub Actions mediante el workflow manual y la confirmación `APPLY_PRODUCTION`.

## Regla operativa importante

El estado de producción de Terraform está en S3. No debe ejecutarse un `terraform apply` local contra producción salvo una intervención controlada y documentada. Las modificaciones normales de infraestructura pasan por Pull Request y GitHub Actions.

Para añadir contenido nuevo, consultar `flujocontenido.txt`. Para infraestructura, consultar `FLUJO.txt`.
