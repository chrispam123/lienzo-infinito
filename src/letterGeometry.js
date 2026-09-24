import * as THREE from 'three'

const RIB_WIDTH = 0.46
const RIB_DEPTH = 0.22
const LETTER_EXTRUSION = new THREE.Vector3(0.78, 0.45, -0.95)
const HATCH_COUNT = 16

function textureUv(point) {
  return [
    THREE.MathUtils.clamp(point[0] / 7 + 0.5, 0, 1),
    THREE.MathUtils.clamp(point[1] / 7 + 0.5, 0, 1),
  ]
}

function addBox(vertices, indices, uvs, a, b, z, width = RIB_WIDTH, depth = RIB_DEPTH) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const length = Math.hypot(dx, dy)
  if (length < 0.0001) return

  const nx = (-dy / length) * width * 0.5
  const ny = (dx / length) * width * 0.5
  const halfDepth = depth * 0.5
  const points = [
    [a[0] + nx, a[1] + ny, z + halfDepth],
    [b[0] + nx, b[1] + ny, z + halfDepth],
    [b[0] - nx, b[1] - ny, z + halfDepth],
    [a[0] - nx, a[1] - ny, z + halfDepth],
    [a[0] + nx, a[1] + ny, z - halfDepth],
    [b[0] + nx, b[1] + ny, z - halfDepth],
    [b[0] - nx, b[1] - ny, z - halfDepth],
    [a[0] - nx, a[1] - ny, z - halfDepth],
  ]

  const base = vertices.length / 3
  points.forEach((point) => {
    vertices.push(...point)
    uvs.push(...textureUv(point))
  })
  indices.push(
    base, base + 2, base + 1,
    base, base + 3, base + 2,
    base + 4, base + 5, base + 6,
    base + 4, base + 6, base + 7,
    base, base + 1, base + 5,
    base, base + 5, base + 4,
    base + 1, base + 2, base + 6,
    base + 1, base + 6, base + 5,
    base + 2, base + 3, base + 7,
    base + 2, base + 7, base + 6,
    base + 3, base, base + 4,
    base + 3, base + 4, base + 7,
  )
}

function addPath(vertices, indices, uvs, path, z, options = {}) {
  const width = options.width || RIB_WIDTH
  const depth = options.depth || RIB_DEPTH
  for (let i = 0; i < path.length - 1; i += 1) {
    addBox(vertices, indices, uvs, path[i], path[i + 1], z, width, depth)
  }
}

function cubic(a, b, c, d, steps = 18) {
  const points = []
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const u = 1 - t
    points.push([
      u ** 3 * a[0] + 3 * u ** 2 * t * b[0] + 3 * u * t ** 2 * c[0] + t ** 3 * d[0],
      u ** 3 * a[1] + 3 * u ** 2 * t * b[1] + 3 * u * t ** 2 * c[1] + t ** 3 * d[1],
    ])
  }
  return points
}

function dCurve(radiusX, radiusY, steps = 28) {
  const points = []
  for (let i = 0; i <= steps; i += 1) {
    const theta = Math.PI * 0.5 - (i / steps) * Math.PI
    points.push([-1.65 + Math.cos(theta) * radiusX, Math.sin(theta) * radiusY])
  }
  return points
}

function makeGeometry(vertices, indices, uvs) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.center()
  return geometry
}

function makeLineGeometry(vertices) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.center()
  return geometry
}

function addAxonometricBlock(vertices, indices, uvs, hatchVertices, p0, p1, width, extrusion) {
  const dx = p1[0] - p0[0]
  const dy = p1[1] - p0[1]
  const length = Math.hypot(dx, dy)
  if (length < 0.0001) return

  const nx = (-dy / length) * width * 0.5
  const ny = (dx / length) * width * 0.5
  const front = [
    [p0[0] + nx, p0[1] + ny, 0],
    [p1[0] + nx, p1[1] + ny, 0],
    [p1[0] - nx, p1[1] - ny, 0],
    [p0[0] - nx, p0[1] - ny, 0],
  ]
  const back = front.map(([x, y, z]) => [x + extrusion.x, y + extrusion.y, z + extrusion.z])
  const points = [...front, ...back]
  const base = vertices.length / 3

  points.forEach((point) => {
    vertices.push(...point)
    uvs.push(...textureUv(point))
  })
  indices.push(
    base, base + 2, base + 1,
    base, base + 3, base + 2,
    base + 4, base + 5, base + 6,
    base + 4, base + 6, base + 7,
    base, base + 1, base + 5,
    base, base + 5, base + 4,
    base + 1, base + 2, base + 6,
    base + 1, base + 6, base + 5,
    base + 2, base + 3, base + 7,
    base + 2, base + 7, base + 6,
    base + 3, base, base + 4,
    base + 3, base + 4, base + 7,
  )

  const sideEdges = [[0, 1], [1, 2], [2, 3], [3, 0]]
  sideEdges.forEach(([start, end]) => {
    for (let i = 1; i < HATCH_COUNT; i += 1) {
      const t = i / HATCH_COUNT
      const a = [
        front[start][0] + (front[end][0] - front[start][0]) * t,
        front[start][1] + (front[end][1] - front[start][1]) * t,
        front[start][2] + (front[end][2] - front[start][2]) * t,
      ]
      hatchVertices.push(...a, a[0] + extrusion.x, a[1] + extrusion.y, a[2] + extrusion.z)
    }
  })
}

function addAxonometricPath(vertices, indices, uvs, hatchVertices, path, width, extrusion, closed = false) {
  const points = closed ? [...path, path[0]] : path
  for (let i = 0; i < points.length - 1; i += 1) {
    addAxonometricBlock(vertices, indices, uvs, hatchVertices, points[i], points[i + 1], width, extrusion)
  }
}

function translatePath(path, x, y) {
  return path.map(([px, py]) => [px + x, py + y])
}

function buildModularStroke(paths, ribs = 5, options = {}) {
  const vertices = []
  const indices = []
  const uvs = []
  const ribOffset = options.ribOffset || 0.16
  const width = options.width || 0.38
  const depth = options.depth || 0.2

  for (let rib = 0; rib < ribs; rib += 1) {
    const offset = (rib - (ribs - 1) * 0.5) * ribOffset
    paths.forEach((path) => {
      addPath(
        vertices,
        indices,
        uvs,
        translatePath(path, options.offsetX ? offset * options.offsetX : 0, options.offsetY ? offset * options.offsetY : 0),
        (rib - (ribs - 1) * 0.5) * 0.25,
        { width, depth },
      )
    })
  }
  return makeGeometry(vertices, indices, uvs)
}

function buildD() {
  const vertices = []
  const indices = []
  const uvs = []
  for (let rib = 0; rib < 6; rib += 1) {
    addPath(vertices, indices, uvs, dCurve(2.05 + rib * 0.34, 2.18 + rib * 0.15), (rib - 2.5) * 0.28, { width: 0.38, depth: 0.2 })
  }
  for (let rib = 0; rib < 5; rib += 1) {
    addPath(vertices, indices, uvs, [[-2.05 + rib * 0.18, -2.45], [-2.05 + rib * 0.18, 2.45]], (rib - 2) * 0.25, { width: 0.42, depth: 0.24 })
  }
  return makeGeometry(vertices, indices, uvs)
}

function buildE() {
  const vertices = []
  const indices = []
  const uvs = []
  for (let rib = 0; rib < 6; rib += 1) {
    addPath(vertices, indices, uvs, [[-2.05 + rib * 0.2, -2.75], [-2.05 + rib * 0.2, 2.75]], (rib - 2.5) * 0.25, { width: 0.4, depth: 0.2 })
  }
  const arms = [
    { y: 2.6, count: 6, length: 4.25, step: 0.2 },
    { y: 0, count: 4, length: 3.25, step: 0.18 },
    { y: -2.6, count: 6, length: 4.25, step: 0.2 },
  ]
  arms.forEach((arm, familyIndex) => {
    for (let rib = 0; rib < arm.count; rib += 1) {
      const y = arm.y + (rib - (arm.count - 1) * 0.5) * arm.step
      addPath(vertices, indices, uvs, [[-2.05, y], [-2.05 + arm.length - rib * 0.06, y]], (rib - (arm.count - 1) * 0.5) * 0.25 + familyIndex * 0.04, { width: 0.38, depth: 0.2 })
    }
  })
  for (let rib = 0; rib < 3; rib += 1) {
    addPath(vertices, indices, uvs, [[-1.92, 0.8 - rib * 0.28], [0.9, 0.8 - rib * 0.28]], -0.5 + rib * 0.22, { width: 0.32, depth: 0.18 })
  }
  return makeGeometry(vertices, indices, uvs)
}

function buildM() {
  const vertices = []
  const indices = []
  const uvs = []
  for (let rib = 0; rib < 6; rib += 1) {
    const offset = (rib - 2.5) * 0.17
    const z = (rib - 2.5) * 0.25
    addPath(vertices, indices, uvs, [[-2.2 + offset, -2.8], [-2.2 + offset, 2.8]], z, { width: 0.4, depth: 0.2 })
    addPath(vertices, indices, uvs, [[2.2 - offset, -2.8], [2.2 - offset, 2.8]], z, { width: 0.4, depth: 0.2 })
  }
  for (let rib = 0; rib < 6; rib += 1) {
    const offset = (rib - 2.5) * 0.14
    const z = (rib - 2.5) * 0.25
    addPath(vertices, indices, uvs, [[-2.05 + offset, 2.8], [offset, -2.1]], z, { width: 0.38, depth: 0.2 })
    addPath(vertices, indices, uvs, [[offset, -2.1], [2.05 - offset, 2.8]], z, { width: 0.38, depth: 0.2 })
  }
  return makeGeometry(vertices, indices, uvs)
}

function buildW() {
  return buildModularStroke([[[-2.25, 2.75], [-1.15, -2.75], [0, 0.15], [1.15, -2.75], [2.25, 2.75]]], 6, { width: 0.62, depth: 0.28 })
}

function buildV() {
  return buildModularStroke([[[-2.2, 2.75], [0, -2.75], [2.2, 2.75]]], 6, { width: 0.62, depth: 0.28 })
}

function buildN() {
  return buildModularStroke([
    [[-2.15, -2.75], [-2.15, 2.75]],
    [[-2.15, 2.75], [2.15, -2.75]],
    [[2.15, -2.75], [2.15, 2.75]],
  ], 6, { width: 0.9, depth: 0.2 })
}

// Letras nuevas: se construyen con las mismas primitivas modulares que las
// letras aprobadas. No usan TextGeometry ni generan objetos por frame.
function buildA() {
  return buildModularStroke([
    [[-2.2, -2.75], [0, 2.75], [2.2, -2.75]],
    [[-1.18, -0.35], [1.18, -0.35]],
  ], 6, { width: 0.56, depth: 0.22 })
}

function buildC() {
  const upper = cubic([2.0, 2.35], [0.3, 3.0], [-2.1, 2.1], [-2.1, 0], 14)
  const lower = cubic([-2.1, 0], [-2.1, -2.1], [0.3, -3.0], [2.0, -2.35], 14).slice(1)
  return buildModularStroke([[...upper, ...lower]], 6, { width: 0.58, depth: 0.22 })
}

function buildF() {
  return buildModularStroke([
    [[-1.9, -2.75], [-1.9, 2.75]],
    [[-1.9, 2.55], [2.15, 2.55]],
    [[-1.9, 0.15], [1.35, 0.15]],
  ], 6, { width: 0.54, depth: 0.22 })
}

function buildG() {
  const upper = cubic([2.0, 2.35], [0.3, 3.0], [-2.1, 2.1], [-2.1, 0], 14)
  const lower = cubic([-2.1, 0], [-2.1, -2.1], [0.3, -3.0], [2.0, -2.35], 14).slice(1)
  return buildModularStroke([
    [...upper, ...lower],
    [[0.15, -0.05], [2.0, -0.05], [2.0, -0.85]],
  ], 6, { width: 0.56, depth: 0.22 })
}

function buildH() {
  return buildModularStroke([
    [[-2.0, -2.75], [-2.0, 2.75]],
    [[2.0, -2.75], [2.0, 2.75]],
    [[-2.0, 0], [2.0, 0]],
  ], 6, { width: 0.58, depth: 0.22 })
}

function buildJ() {
  const curve = cubic([1.75, -1.55], [1.75, -3.0], [-1.6, -3.15], [-1.6, -1.75], 14)
  return buildModularStroke([
    [[1.75, 2.75], [1.75, -1.55]],
    curve,
    [[0.25, 2.75], [2.25, 2.75]],
  ], 6, { width: 0.56, depth: 0.22 })
}

function buildK() {
  return buildModularStroke([
    [[-2.0, -2.75], [-2.0, 2.75]],
    [[-1.9, 0], [2.15, 2.75]],
    [[-1.9, 0], [2.15, -2.75]],
  ], 6, { width: 0.56, depth: 0.22 })
}

function buildP() {
  const bowl = cubic([-1.9, 2.55], [1.8, 2.75], [1.8, 0.05], [-1.9, 0.05], 16)
  return buildModularStroke([
    [[-1.9, -2.75], [-1.9, 2.55]],
    bowl,
  ], 6, { width: 0.54, depth: 0.22 })
}

function buildQ() {
  const vertices = []
  const indices = []
  const uvs = []
  const hatchVertices = []
  const oval = []
  for (let i = 0; i < 32; i += 1) {
    const theta = (i / 32) * Math.PI * 2
    oval.push([Math.cos(theta) * 2.05, Math.sin(theta) * 2.6])
  }
  addAxonometricPath(vertices, indices, uvs, hatchVertices, oval, 0.62, LETTER_EXTRUSION, true)
  addAxonometricPath(
    vertices,
    indices,
    uvs,
    hatchVertices,
    [[0.45, -1.0], [2.35, -2.85]],
    0.62,
    LETTER_EXTRUSION,
  )
  return { geometry: makeGeometry(vertices, indices, uvs), hatchGeometry: makeLineGeometry(hatchVertices) }
}

function buildR() {
  const bowl = cubic([-1.9, 2.55], [1.8, 2.75], [1.8, 0.05], [-1.9, 0.05], 16)
  return buildModularStroke([
    [[-1.9, -2.75], [-1.9, 2.55]],
    bowl,
    [[-0.25, 0.05], [2.2, -2.75]],
  ], 6, { width: 0.54, depth: 0.22 })
}

function buildT() {
  return buildModularStroke([
    [[-2.25, 2.55], [2.25, 2.55]],
    [[0, 2.55], [0, -2.75]],
  ], 6, { width: 0.58, depth: 0.22 })
}

function buildU() {
  const bottom = cubic([-2.0, -1.35], [-2.0, -3.0], [2.0, -3.0], [2.0, -1.35], 14)
  return buildModularStroke([
    [[-2.0, 2.75], [-2.0, -1.35]],
    bottom,
    [[2.0, -1.35], [2.0, 2.75]],
  ], 6, { width: 0.58, depth: 0.22 })
}

function buildX() {
  return buildModularStroke([
    [[-2.15, 2.75], [2.15, -2.75]],
    [[-2.15, -2.75], [2.15, 2.75]],
  ], 6, { width: 0.58, depth: 0.22 })
}

function buildY() {
  return buildModularStroke([
    [[-2.1, 2.75], [0, 0.25], [2.1, 2.75]],
    [[0, 0.25], [0, -2.75]],
  ], 6, { width: 0.58, depth: 0.22 })
}

function buildEnye() {
  const vertices = []
  const indices = []
  const uvs = []
  const nPaths = [
    [[-2.15, -2.75], [-2.15, 2.75]],
    [[-2.15, 2.75], [2.15, -2.75]],
    [[2.15, -2.75], [2.15, 2.75]],
  ]
  for (let rib = 0; rib < 6; rib += 1) {
    const offset = (rib - 2.5) * 0.16
    nPaths.forEach((path) => addPath(
      vertices,
      indices,
      uvs,
      translatePath(path, offset * 0.12, 0),
      (rib - 2.5) * 0.25,
      { width: 0.9, depth: 0.2 },
    ))
  }
  const tilde = [[-1.45, 3.35], [-0.72, 3.7], [0, 3.35], [0.72, 3.7], [1.45, 3.35]]
  for (let rib = 0; rib < 5; rib += 1) {
    addPath(
      vertices,
      indices,
      uvs,
      translatePath(tilde, 0, (rib - 2) * 0.12),
      (rib - 2) * 0.22,
      { width: 0.36, depth: 0.18 },
    )
  }
  return makeGeometry(vertices, indices, uvs)
}

function buildL() {
  return buildModularStroke([[[-1.75, 2.75], [-1.75, -2.7], [2.2, -2.7]]], 6, { width: 0.9, depth: 0.28 })
}

function buildZ() {
  return buildModularStroke([
    [[-2.2, 2.55], [2.2, 2.55]],
    [[2.2, 2.55], [-2.2, -2.55]],
    [[-2.2, -2.55], [2.2, -2.55]],
  ], 6, { width: 0.4, depth: 0.2 })
}

function buildB() {
  const spine = [[-1.9, -2.75], [-1.9, 2.75]]
  const upper = cubic([-1.9, 2.55], [1.75, 2.65], [1.75, 0.15], [-1.9, 0.05], 16)
  const lower = cubic([-1.9, 0.05], [1.65, 0], [1.65, -2.65], [-1.9, -2.55], 16)
  return buildModularStroke([spine, upper, lower], 5, { width: 0.38, depth: 0.2, offsetX: 0.4 })
}

function buildO() {
  const vertices = []
  const indices = []
  const uvs = []
  const hatchVertices = []
  const path = []
  for (let i = 0; i < 32; i += 1) {
    const theta = (i / 32) * Math.PI * 2
    path.push([Math.cos(theta) * 2.05, Math.sin(theta) * 2.6])
  }
  addAxonometricPath(vertices, indices, uvs, hatchVertices, path, 0.62, LETTER_EXTRUSION, true)
  return { geometry: makeGeometry(vertices, indices, uvs), hatchGeometry: makeLineGeometry(hatchVertices) }
}

function buildS() {
  const vertices = []
  const indices = []
  const uvs = []
  const hatchVertices = []
  const upper = cubic([1.45, 2.45], [-1.75, 2.95], [-1.75, 0.35], [0, 0], 14)
  const lower = cubic([0, 0], [1.75, -0.35], [1.75, -2.95], [-1.45, -2.45], 14).slice(1)
  addAxonometricPath(vertices, indices, uvs, hatchVertices, [...upper, ...lower], 0.62, LETTER_EXTRUSION)
  return { geometry: makeGeometry(vertices, indices, uvs), hatchGeometry: makeLineGeometry(hatchVertices) }
}

function buildI() {
  const vertices = []
  const indices = []
  const uvs = []
  const hatchVertices = []
  const blocks = [
    { p0: [-2.05, 2.45], p1: [2.05, 2.45], width: 0.72 },
    { p0: [0, 2.45], p1: [0, -2.45], width: 0.78 },
    { p0: [-2.05, -2.45], p1: [2.05, -2.45], width: 0.72 },
  ]
  blocks.forEach((block) => addAxonometricBlock(vertices, indices, uvs, hatchVertices, block.p0, block.p1, block.width, LETTER_EXTRUSION))
  return { geometry: makeGeometry(vertices, indices, uvs), hatchGeometry: makeLineGeometry(hatchVertices) }
}

function buildThree() {
  const top = cubic([-1.65, 2.35], [1.6, 2.95], [1.75, 0.8], [0, 0.15], 12)
  const bottom = cubic([0, 0.15], [1.8, -0.55], [1.5, -2.95], [-1.65, -2.35], 12)
  return buildModularStroke([[...top, ...bottom.slice(1)]], 5, { width: 0.62, depth: 0.2 })
}

const BUILDERS = {
  A: buildA,
  B: buildB,
  C: buildC,
  D: buildD,
  E: buildE,
  F: buildF,
  G: buildG,
  H: buildH,
  I: buildI,
  J: buildJ,
  K: buildK,
  L: buildL,
  M: buildM,
  N: buildN,
  Ñ: buildEnye,
  O: buildO,
  P: buildP,
  Q: buildQ,
  R: buildR,
  S: buildS,
  T: buildT,
  U: buildU,
  V: buildV,
  W: buildW,
  X: buildX,
  Y: buildY,
  Z: buildZ,
  '3': buildThree,
}
const cache = new Map()

export function getLetterData(letter) {
  if (!cache.has(letter)) {
    const builder = BUILDERS[letter]
    if (!builder) {
      throw new Error(`[letterGeometry] No existe un builder modular para: "${letter}"`)
    }
    const result = builder()
    cache.set(letter, result.geometry ? result : { geometry: result })
  }
  return cache.get(letter)
}
