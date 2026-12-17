import * as T from 'three'
// Compound sprays, with a different silhouette on each twig.
export function trees(scene, line, random) {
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
    emissiveMap: map,
    emissive: 0x7a561c,
  })
  const bark = new T.MeshStandardMaterial({ color: 0x493831 })
  const geo = new T.PlaneGeometry(),
    spray = new T.Object3D()
  const locs = [
    [8.9, -8, 1.15],
    [8.5, -14, 1.1],
    [9, -19, 1.29],
    [8.95, -25, 1.12],
    [-5.7, -30, 1.16],
    [12, -30, 1.3],
    [12, -42, 1.6],
    [-10, -44, 1.45],
  ]
  const leaves = new T.InstancedMesh(geo, mat, locs.length * 12 * 36)
  let index = 0
  for (const [x, z, k] of locs) {
    line([x, 0, z], [x + 0.13, 2.5 * k, z - 0.1], 0.139 * k, bark, 9)
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        r = (0.85 + random()) * k * (1 - i * 0.05)
      const X = x + r * Math.sin(a),
        Z = z + r * Math.cos(a),
        y = (2.7 + i * 0.255 + random() * 0.56) * k
      line([x + 0.13, 2 * k, z - 0.1], [X, y, Z], 0.049 * k, bark)
      for (let j = 0; j < 36; j++) {
        const b = random() * 6.28,
          d = Math.sqrt(random()) * k
        spray.position.set(X + d * Math.cos(b), y + (random() - 0.4) * k, Z + d * Math.sin(b))
        spray.rotation.set(random() * 6, random() * 6, random() * 6)
        spray.scale.setScalar((0.67 + random() * 0.75) * k)
        spray.updateMatrix()
        leaves.setMatrixAt(index++, spray.matrix)
      }
    }
  }
  leaves.castShadow = leaves.receiveShadow = true
  leaves.userData.skipGI = true
  scene.add(leaves)
}
