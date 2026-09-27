# Lienzo Infinito — Specification

## SPEC v1.0 — Baseline funcional de producción

Estado: aprobado para mantenimiento y evolución incremental.

Este documento define el comportamiento que debe conservarse cuando se modifique el proyecto. Describe requisitos funcionales, visuales y técnicos; no prescribe una implementación concreta de cada componente.

Terraform, AWS, GitHub Actions y los procedimientos de despliegue quedan fuera de este documento y se mantienen en `FLUJO.txt` y `README.md`.

---

## 1. Propósito

Lienzo Infinito es un espacio 3D interactivo para presentar prototipos y obras multimedia como piezas distribuidas en un lienzo navegable.

La experiencia debe sentirse como la exploración de un mundo visual, no como una cuadrícula plana de tarjetas HTML.

El sistema debe permitir añadir o sustituir contenido mediante un manifiesto estable sin modificar los componentes 3D para cada nueva obra.

## 2. Principios no negociables

1. La escena principal es 3D real y se construye con Three.js/React Three Fiber.
2. La arquitectura debe permanecer modular; no se permite concentrar toda la escena en un componente monolítico.
3. El comportamiento existente debe conservarse al añadir una función nueva.
4. El contenido se configura mediante datos, no mediante condiciones específicas repartidas por los componentes.
5. El rendimiento es una restricción de diseño desde el primer momento.
6. La composición debe seguir siendo limpia y legible; no se añadirán luces, efectos o adornos que oculten piezas, textos o contenedores.
7. Las decisiones visuales aprobadas no se sustituyen por una interpretación genérica del agente.

## 3. Escena y lienzo

### 3.1 Escena 3D

- La cámara observa un conjunto de piezas colocadas en el espacio 3D.
- Las piezas deben conservar su orientación, escala relativa y distribución al mover la cámara.
- La escena no debe convertirse en un fondo 2D con elementos superpuestos.
- Los objetos mantienen una relación espacial coherente con la cámara: el movimiento permite percibir distancia, escala y profundidad.

### 3.2 Vista inicial

- La carga inicial muestra el lienzo completo y varias piezas a la vez.
- La vista no debe comenzar excesivamente acercada.
- La composición debe conservar espacio respirable y evitar colisiones entre piezas.
- Las categorías principales deben poder identificarse desde la vista general.

### 3.3 Navegación

- El arrastre mueve la cámara o el punto de observación de forma controlada.
- El zoom debe ser progresivo y estar amortiguado.
- La cámara no debe saltar, girar de forma brusca ni producir una sensación mareante.
- Los límites de navegación deben impedir perder la escena sin ofrecer una salida clara.
- La navegación y la selección de piezas son interacciones distintas.

## 4. Campo de puntos inmersivo

El campo de puntos forma parte de la escena 3D y debe producir la sensación de mirar a través de una película o visor integrado en el casco.

Requisitos:

- Debe utilizar un único campo eficiente basado en `THREE.Points`.
- La geometría debe organizar los puntos en una retícula regular, no en una dispersión aleatoria.
- Los puntos deben cubrir el campo visual definido sin convertirse en una textura plana de fondo.
- La retícula permanece estable respecto a la cámara mientras los objetos del mundo muestran su propio movimiento espacial.
- El movimiento de los puntos es leve, coordinado y continuo; no debe parecer ruido ni interferir con la lectura.
- El shader puede controlar animación, tamaño, opacidad y respuesta, pero no debe saturar la imagen.
- El efecto debe mantener un coste bajo y evitar múltiples draw calls innecesarias.

## 5. Categorías y tipografía

- Las categorías visibles identifican grupos de piezas, por ejemplo `WEBS`, `ANDROID`, `WINDOWS`, `3D` y `LIENZO`.
- Las letras de categoría son geometría 3D personalizada y modular.
- No se debe sustituir automáticamente la tipografía por una fuente 3D genérica si eso altera la identidad visual.
- El texto 2D de interfaz utiliza la fuente configurada por el proyecto y mantiene la jerarquía visual aprobada.
- Los títulos reales solo se muestran cuando existen en el manifiesto.
- `legacyId` es un identificador técnico y no debe aparecer visualmente por defecto.

## 6. Contenedores 3D

El sistema admite tres formatos de contenedor:

- horizontal;
- vertical;
- cuadrado.

Todos deben compartir el mismo contrato de contenido y comportamiento, aunque cada formato pueda conservar una geometría visual propia.

Requisitos:

- El contenedor debe mantener personalidad 3D y volumen visible.
- El contenido multimedia debe estar integrado dentro de su superficie correspondiente.
- La selección principal se produce mediante una zona central aproximada del contenedor.
- Hacer clic fuera de esa zona no debe abrir accidentalmente el visor.
- Al pasar sobre la zona seleccionable, el cursor cambia a mano.
- El resto de la escena conserva el cursor reticular personalizado.
- La interacción de selección no debe impedir arrastrar la cámara cuando el usuario no está seleccionando una pieza.

## 7. Contrato de contenido

La fuente de verdad de las piezas es:

`src/content/contentManifest.json`

Cada pieza debe tener un `id` estable y único, una categoría, un `slotIndex`, un formato, un tipo y sus datos multimedia.

La estructura multimedia separa la previsualización del contenido principal:

```json
{
  "media": {
    "cover": {
      "type": "image|video",
      "src": "/media/obra/cover.ext"
    },
    "main": {
      "type": "image|video",
      "src": "/media/obra/main.ext"
    }
  }
}
```

`cover` y `main` son independientes. Deben admitirse estas combinaciones:

1. Imagen en miniatura → imagen principal.
2. Imagen en miniatura → vídeo principal.
3. Reel en miniatura → vídeo principal.
4. Reel en miniatura → imagen principal.

Cuando `cover.type` es `video`:

- se reproduce en bucle;
- se reproduce sin sonido en miniatura;
- no debe bloquear la interacción ni el movimiento de la cámara.

Cuando `main.type` es `video`:

- el visor debe mostrar el reproductor multimedia correcto;
- el vídeo debe comenzar automáticamente al abrirse cuando las políticas del navegador lo permitan;
- debe mantenerse en bucle cuando así lo defina el contrato de la pieza;
- si el navegador bloquea el autoplay con sonido, el contenido debe seguir siendo accesible mediante los controles del vídeo.

Si una pieza no tiene contenido válido, debe conservar un estado visual estable y no romper el resto de la escena.

## 8. Visor y modal

- Al seleccionar una pieza se abre un visor/modal separado de la escena general.
- El contenido principal se muestra con prioridad visual.
- El botón de cierre permanece en la esquina superior derecha.
- El enlace de lectura se coloca en la esquina superior izquierda del visor, alineado con el margen del contenido multimedia.
- El enlace no debe quedar oculto detrás del vídeo ni desplazarse a una zona difícil de identificar.
- El modal debe cerrarse sin dejar reproducción, listeners o recursos activos innecesarios.

## 9. Categoría y enlace de lectura

La identificación de la categoría y el enlace son dos conceptos distintos.

- La categoría visible permanece, por ejemplo `WEBS`.
- Debajo aparece `LECTURA` como texto de acceso cuando el diseño del visor lo permite.
- Si `link` es `null`, `LECTURA` permanece estático y no parece interactivo.
- Si existe `link.href`, `LECTURA` se convierte en un enlace funcional.
- El estado activo debe tener un movimiento suficientemente visible para comunicar que se puede pulsar, sin convertirse en una animación agresiva.
- El color activo de `LECTURA` es `#CEFF00`.
- No se debe mostrar subrayado al pasar el cursor ni al seleccionar el enlace.
- El enlace debe respetar `target` y abrir la URL concreta definida por el manifiesto.

## 10. Cursor e interacción

- El cursor general es una retícula circular personalizada.
- El cursor debe permanecer visible durante la exploración normal.
- Sobre la zona central seleccionable de una pieza debe aparecer el cursor de mano.
- La mano comunica una acción de selección; no debe aparecer sobre todo el contenedor ni durante el arrastre general.
- El cambio de cursor no debe modificar la geometría ni el layout de la escena.

## 11. Rendimiento

- La escena debe evitar geometría duplicada cuando pueda reutilizarse.
- El campo de puntos debe resolverse con una única representación eficiente.
- Los vídeos en miniatura deben utilizar reproducción silenciosa y en bucle, evitando iniciar recursos innecesarios fuera del campo visible cuando sea viable.
- Los recursos deben liberarse al cerrar visores y desmontar piezas.
- No añadir postprocesado, luces o shaders costosos sin justificar su impacto.
- Un cambio visual no se considera correcto si mejora la apariencia pero degrada claramente la navegación, la carga o la estabilidad.

## 12. Modularidad

La solución debe mantener separadas estas responsabilidades:

- escena y composición;
- cámara y navegación;
- geometría de categorías;
- geometría de contenedores;
- superficie multimedia;
- cursor y estados de interacción;
- modal/visor;
- enlace de lectura;
- proveedor y validación del manifiesto.

Una nueva pieza o medio debe poder añadirse modificando datos y recursos, sin duplicar componentes ni añadir lógica específica para un `id` concreto.

## 13. Criterios de aceptación

Una modificación cumple esta especificación cuando:

1. La escena sigue siendo 3D y navegable.
2. La vista inicial mantiene composición, legibilidad y espacio respirable.
3. Los puntos conservan una retícula organizada y un movimiento inmersivo controlado.
4. Los tres formatos de contenedor aceptan el mismo contrato multimedia.
5. Las cuatro combinaciones de `cover` y `main` funcionan sin lógica específica por pieza.
6. La selección solo se produce desde la zona central prevista.
7. El modal muestra correctamente imagen o vídeo principal.
8. `WEBS` y las demás categorías siguen identificando la pieza.
9. `LECTURA` distingue claramente entre estado estático y enlace activo.
10. Los títulos se muestran solo cuando existe un título real.
11. No aparecen `legacyId` ni textos técnicos como contenido visual accidental.
12. No se introducen errores de consola, fugas de recursos ni degradación perceptible del rendimiento.
13. La validación del contenido y el build continúan funcionando.

## 14. Cambios y versionado del spec

Este documento es actualizable.

Antes de modificar una regla aprobada:

1. Identificar qué requisito cambia.
2. Explicar el motivo del cambio.
3. Evaluar qué comportamiento existente puede verse afectado.
4. Actualizar los criterios de aceptación relacionados.
5. Incrementar la versión del spec.
6. Registrar el cambio en el historial.

No se debe editar silenciosamente una regla para justificar una implementación que ya rompe el comportamiento anterior.

## 15. Historial

### v1.0

- Define el baseline funcional de producción.
- Formaliza la escena 3D, la retícula inmersiva, los tres formatos de contenedor y el contrato multimedia.
- Formaliza el visor, `LECTURA`, los enlaces y los estados del cursor.
- Establece modularidad, rendimiento y criterios de aceptación.
