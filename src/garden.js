import * as T from 'three'
// Compound sprays, with a different silhouette on each twig.
export function trees(scene, line, random, block, box, post) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4,
      b = 68 + random() * 42,
      dx = Math.sin(a),
      dy = Math.cos(a)
    g.strokeStyle = '#5b5023'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(128, 128)
    g.lineTo(128 + dx * b, 128 + dy * b)
    g.stroke()
    for (let j = 0; j < 14; j++) {
      const t = random() * b
      g.save()
      g.translate(128 + dx * t, 128 + dy * t)
      g.rotate(-a + (j % 2 ? 1 : -1) * (0.52 + random()))
      g.fillStyle = 'hsl(' + (54 + random() * 37) + ' 47% ' + (20 + random() * 35) + '%)'
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(-13, 14, 0, 29)
      g.quadraticCurveTo(12, 15, 0, 0)
      g.fill()
      g.restore()
    }
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshStandardMaterial({
    map,
    alphaTest: 0.36,
    side: T.DoubleSide,
    alphaToCoverage: true,
    emissiveMap: map,
    emissive: 0x7a561c,
  })
  const bark = new T.MeshStandardMaterial({ color: 0x493831 })
  const geo = new T.PlaneGeometry(),
    spray = new T.Object3D()
  const locs = [
    [8.9, -9.35, 1.15, true],
    [8.5, -14, 1.1, true],
    [9, -19, 1.29, true],
    [8.95, -25, 1.12, true],
    [-5.7, -28.4, 1.12],
    [12, -27.9, 1.22],
    [12, -43.1, 1.42],
    [-18, 18, 1.32, true],
    [-18, -18, 1.58, true],
    [-18, -21, 1.13, true],
    [22.25, -13, 1.47],
    [21, -17.46, 1.2],
    [14, -17.46, 1.25],
    [20, 7, 1.1],
    [-21, 5, 1.4],
    [16, 20, 1.6],
    [19, 20, 1.14],
    [-22, -43.9, 1.22],
    [22, -43.2, 1.16],
    [-19, 30, 1.18],
    [14, 30, 1.52],
    [-22, -11, 1.33],
    [-19, -26, 1.34],
    [21, -27, 1.23],
    [-10, -44, 1.45],
  ]
  const extra = [
    [24.1, 5, 1.12, true],
    [27.63, 11.7, 1.32, true],
    [25.6, 22.4, 1.23],
    [25.6, -18.9, 1.47],
    [26, -25, 1.22],
    [-25, 18.22, 1.41, true],
    [-23.3, 23.6, 1.29, true],
    [-26, -14, 1.39],
    [-26, -23.2, 1.14],
    [-46, 17.2, 1.16],
    [-46, 24.6, 1.24],
    [-116, 17, 1.5],
    [-107, 29.5, 1.34],
    [-96.4, 24.8, 1.32],
    ...[-128, -116, -93, -85, -71, -54, -43, 43, 54, 66, 82, 95, 109, 125].map((x, i) => [
      x,
      -41.85,
      1.1 + 0.11 * (i % 4),
    ]),
  ]
  const leaves = new T.InstancedMesh(geo, mat, (locs.length + extra.length) * 12 * 22)
  let index = 0
  const castIron = new T.MeshStandardMaterial({ color: 0x434549, metalness: 0.41, roughness: 0.52 })
  const soil = new T.MeshStandardMaterial({ color: 0x251c17 })
  // Keep new trees independent from the seeded house and prop layout.
  let seed = 177
  const variation = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (const [i, [x, z, k, inBed]] of [...locs, ...extra].entries()) {
    const sample = i < locs.length ? random : variation
    // Slotted tree grates sit flush with the higher riverside paving.
    if (!inBed) {
      const level = z < -40.6 ? 0.033 : 0
      post(x, level + 0.005, z, 0.656, 0.019, soil, 32)
      for (let j = 0; j < 32; j++) {
        const theta = (j * Math.PI) / 16
        const at = (r) => [x + r * Math.sin(theta), level + 0.023, z + r * Math.cos(theta)]
        box(...at(0.463), 0.034, 0.021, 0.37, castIron, theta)
        for (const radius of [0.28, 0.456, 0.645]) {
          const angle = theta + Math.PI / 32
          box(
            x + radius * Math.sin(angle),
            level + 0.022,
            z + radius * Math.cos(angle),
            radius * 0.2,
            0.026,
            0.029,
            castIron,
            angle,
          )
        }
      }
    }
    block(x, z, 0.32 * k, 0.32 * k)
    line([x, 0, z], [x + 0.13, 2.5 * k, z - 0.1], 0.139 * k, bark, 9)
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        r = (0.85 + sample()) * k * (1 - i * 0.05)
      const X = x + r * Math.sin(a),
        Z = z + r * Math.cos(a),
        y = (2.7 + i * 0.255 + sample() * 0.56) * k
      line([x + 0.13, 2 * k, z - 0.1], [X, y, Z], 0.049 * k, bark)
      for (let j = 0; j < 22; j++) {
        const b = sample() * 6.28,
          d = Math.sqrt(sample()) * k
        spray.position.set(X + d * Math.cos(b), y + (sample() - 0.4) * k, Z + d * Math.sin(b))
        spray.rotation.set(sample() * 6, sample() * 6, sample() * 6)
        spray.scale.setScalar((0.81 + sample() * 0.75) * k)
        spray.updateMatrix()
        leaves.setMatrixAt(index++, spray.matrix)
      }
    }
  }
  leaves.castShadow = leaves.receiveShadow = true
  leaves.userData.skipGI = true
  scene.add(leaves)
  return function plantBed(x, z, w, d) {
    const count = Math.ceil(28 * w * d)
    const shrubs = new T.InstancedMesh(geo, mat, count)
    shrubs.userData.skipGI = true
    shrubs.castShadow = shrubs.receiveShadow = true
    for (let i = 0; i < count; i++) {
      const u = (random() - 0.5) * (w - 0.46),
        v = (random() - 0.5) * (d - 0.46)
      const size = 0.34 + random() * 0.44
      spray.position.set(x + u, 0.43 + random() * 0.21 + 0.056 * Math.sin(u * 4 + v * 2), z + v)
      spray.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI)
      spray.scale.set(size, size, 0.5)
      spray.updateMatrix()
      shrubs.setMatrixAt(i, spray.matrix)
      shrubs.setColorAt(i, new T.Color().setHSL(0.16 + random() * 0.09, 0.36, 0.24 + 0.28 * random()))
    }
    scene.add(shrubs)
  }
}
