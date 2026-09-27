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

## Automatización

- Un `push` a `main` que modifica la aplicación valida el manifiesto, genera `dist/`, publica el resultado en S3 e invalida CloudFront.
- Un Pull Request que modifica `infra/` ejecuta `terraform plan`.
- El cambio de infraestructura se aplica desde GitHub Actions mediante el workflow manual y la confirmación `APPLY_PRODUCTION`.

## Regla operativa importante

El estado de producción de Terraform está en S3. No debe ejecutarse un `terraform apply` local contra producción salvo una intervención controlada y documentada. Las modificaciones normales de infraestructura pasan por Pull Request y GitHub Actions.

Para añadir contenido nuevo, consultar `flujocontenido.txt`. Para infraestructura, consultar `FLUJO.txt`.
