import * as T from 'three'

// Small public spaces between the shopping street and the two residential lanes.
export function commons({
  scene,
  box,
  block,
  line,
  post,
  mat,
  add,
  tile,
  white,
  wood,
  dark,
  steel,
  ink,
  red,
  cream,
  plantBed,
  animations,
  bench,
  teal,
  glow,
}) {
  function hedge(x, z, w, d) {
    box(x, 0.15, z, w, 0.3, d, dark)
    box(x, 0.315, z, w + 0.08, 0.055, d + 0.08, tile)
    box(x, 0.348, z, w - 0.14, 0.025, d - 0.14, wood)
    plantBed(x, z, w - 0.12, d - 0.12)
    block(x, z, w + 0.08, d + 0.08)
  }
  // A neighbourhood play lot. Each seat and its cables pivot together.
  const ochre = mat(0xd89c32, { roughness: 0.45 })
  const rubber = mat(0x41504b, { map: tile.map })
  const x = 24.3,
    z = 10.2
  for (let k = -3; k <= 3; k++)
    for (let j = -3; j <= 3; j++)
      box(
        x + k * 0.82,
        0.014,
        z + j * 0.82,
        0.815,
        0.028,
        0.815,
        Math.abs(k) === 3 || Math.abs(j) === 3 ? teal : rubber,
      )
  line([x - 2.57, 2.57, z], [x + 2.57, 2.57, z], 0.078, ochre, 12)
  for (const s of [-1, 1]) {
    const u = x + s * 2.21
    for (const a of [-1, 1]) {
      line([u, 0.04, z + a * 1.21], [u, 2.57, z], 0.061, teal, 10)
      post(u, 0.105, z + a * 1.21, 0.116, 0.17, steel)
      post(u, 0.173, z + a * 1.21, 0.127, 0.036, ochre)
    }
    line([u, 1.18, z - 0.66], [u, 1.18, z + 0.66], 0.042, teal)
    block(u, z, 0.24, 2.64)
    const hinge = new T.Group()
    hinge.position.set(x + s * 0.92, 2.57, z)
    const panel = (m, a, b, c, w, h, d) => {
      const o = box(a, b, c, w, h, d, m, 0, hinge)
      o.userData.moving = true
      return o
    }
    panel(ink, 0, -2.05, 0, 0.62, 0.079, 0.27)
    for (const t of [-1, 1]) {
      const X = x + s * 0.92 + t * 0.261
      line([X - 0.061, 2.57, z], [X + 0.061, 2.57, z], 0.099, steel, 12)
      panel(steel, t * 0.261, -1.03, 0, 0.018, 2.05, 0.018)
      panel(ochre, t * 0.261, -1.38, 0, 0.038, 0.74, 0.038)
      panel(steel, t * 0.261, -2.002, 0, 0.062, 0.038, 0.076)
    }
    scene.add(hinge)
    block(x + s * 0.92, z, 0.65, s < 0 ? 1.42 : 0.37)
    if (s < 0)
      animations.push((time) => {
        hinge.rotation.x = 0.229 * Math.sin(2.18 * time) * (0.68 + 0.32 * Math.cos(0.54 * time))
      })
  }
  hedge(24.1, 5, 6.3, 1.15)
  hedge(27.63, 9.8, 1.16, 8.4)
  bench(21.03, 12.61, -Math.PI / 2)
  const ball = add(new T.SphereGeometry(0.146, 24, 12), red, 23.4, 0.15, 14.52)
  for (let k = 0; k < 3; k++) {
    const seam = add(new T.TorusGeometry(0.145, 0.004, 5, 36), cream, ...ball.position)
    seam.rotation.set(0.7, (k * Math.PI) / 3, 0.3)
  }
  // A slatted trellis by the cycle shelter, with rain-darkened paving.
  for (let i = -5; i <= 5; i++)
    for (let j = -3; j <= 3; j++)
      box(-25 + i * 0.702, 0.015, 15 + j * 0.71, 0.695, 0.03, 0.702, (i + j) % 4 ? tile : dark)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const X = -25 + 3.19 * t,
        Z = 15 + s * 1.79
      post(X, 1.54, Z, 0.127, 3.08, wood, 8)
      post(X, 0.22, Z, 0.184, 0.44, dark, 8)
      post(X, 0.44, Z, 0.17, 0.08, steel, 8)
      block(X, Z, 0.35, 0.35)
      line([X, 2.17, Z], [X - t * 0.74, 2.88, Z], 0.068, wood)
    }
    box(-25, 2.93, 15 + s * 1.79, 7.69, 0.22, 0.2, wood)
    box(-25, 2.79, 15 + s * 1.79, 1.12, 0.05, 0.097, glow)
    bench(-25 + s * 1.63, 16.32)
  }
  for (let i = -10; i <= 10; i++) box(-25 + i * 0.358, 3.13, 15, 0.098, 0.207, 4.7, wood)
  hedge(-25, 18.22, 7.1, 1.42)
  hedge(-24, 23.6, 5.4, 1.28)
  // Roadside edge lines stop at the openings to the shopping street.
  for (const sign of [-1, 1]) {
    for (const [Z, length] of [
      [-19.5, 21],
      [15, 25],
    ]) {
      const X = sign * 30.15
      box(X, 0.006, Z, 0.086, 0.012, length, white)
      for (let k = 0; k < length; k += 5)
        box(X - sign * 3.87, 0.005, Z - length / 2 + k + 1.04, 0.068, 0.01, 2.08, cream)
    }
  }
  // Rescue rings are attached to the landward face of the boardwalk railing.
  for (const X of [-113, -53, 49, 111]) {
    post(X, 0.76, -45.3, 0.046, 1.52, steel)
    box(X, 1.05, -45.23, 0.69, 0.79, 0.057, white)
    const ring = add(new T.TorusGeometry(0.272, 0.06, 10, 36), red, X, 1.06, -45.13)
    for (let j = 0; j < 4; j++)
      add(new T.TorusGeometry(0.272, 0.063, 8, 5, 0.31), cream, ...ring.position).rotation.z =
        (j * Math.PI) / 2 + 0.63
    block(X, -45.2, 0.7, 0.26)
  }
}
