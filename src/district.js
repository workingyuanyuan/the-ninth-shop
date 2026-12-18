import { commons } from './commons'
import { crossesTransit } from './layout'
import * as T from 'three'
import { batch } from './street'
export function district({
  scene,
  animations,
  plantBed,
  add,
  box,
  post,
  line,
  span,
  panel,
  label,
  block,
  mat,
  steel,
  ink,
  wood,
  cream,
  rust,
  tile,
  dark,
  white,
  red,
  glow,
  upper,
  random,
}) {
  const pi = Math.PI
  const teal = mat(0x285c5d),
    granite = mat(0x777478, { roughness: 0.52 })
  const lightGlass = mat(0xf8d997, { emissive: 0xffcc7b, emissiveIntensity: 1.2 })
  const coolGlass = mat(0x374657, { metalness: 0.34, roughness: 0.26 })
  const concrete = [tile, dark, white, granite, steel, wood]
  // Deep city blocks. Windows, penthouses and service cores break the rooflines.
  function tower(x, z, w, h, d, style) {
    const shade = concrete[style % 6],
      face = z > 0 ? -1 : 1,
      y = z + face * d * 0.5
    box(x, h / 2, z, w, h, d, shade)
    box(x + w * 0.21, h + 0.75, z, w * 0.36, 1.5, d * 0.44, steel)
    if (style % 3 === 0) post(x + w * 0.18, h + 2.8, z, 0.068, 5, steel)
    if (style % 3 === 1 && z !== 49) {
      for (let k = 0; k < h - 1; k += 6) {
        const tall = Math.min(5.9, h - k)
        panel(x, k + tall * 0.5, y + face * 0.024, w, tall, upper[style % 6], face === 1 ? 0 : pi)
      }
    } else {
      for (let k = 1; k < h - 1.3; k += 3.13) {
        box(x, k + 0.58, y, w * 0.96, 1.57, 0.14, coolGlass)
        if (style % 2 === 0) box(x, k - 0.32, y, w, 0.18, 0.68, tile)
        for (let j = 0; j < Math.floor(w / 2); j++) {
          if (random() < 0.15)
            box(x - w / 2 + j * 2 + 1, k + 0.58, y + face * 0.08, 1.68, 1.28, 0.051, lightGlass)
        }
      }
      for (let a = -w / 2 + 0.2; a <= w / 2; a += 2) box(x + a, h * 0.5, y, 0.16, h, 0.22, shade)
    }
    if (h > 21) post(x, h + 1.69, z, 0.073, 0.24, red)
  }
  for (let i = 0; i < 27; i++) {
    const x = -140 + i * 10.8 + random() * 2,
      h = (8 + random() * 40) * (Math.abs(x) < 14 ? 0.28 : 1)
    tower(x, -117 - random() * 21, 9 + random() * 6, h, 14, i)
    if (i < 19) tower(-91 + i * 10, 58 + random() * 16, 10, 9 + random() * 28, 12, i + 4)
  }
  for (let i = 0; i < 24; i++) {
    const x = i * 17 - 197
    tower(x, -101, 14, 3.8 + random() * 6, 9, i + 1)
  }
  for (let j = -10; j < 21; j++) {
    const x = j * 10 - 50
    if (j === 3 || j === 6 || j === 9) continue
    const height = 6 + random() * 14
    tower(x, 49, 9.94, height, 9, j + 14)
    box(x, 3.31, 43.72, 9.92, 0.34, 2.13, concrete[(j + 10) % 5])
    box(x, 1.46, 44.25, 9.83, 2.92, 0.18, ink)
    for (let i = -2; i <= 2; i++) {
      box(x + i * 1.81, 1.42, 44.12, 1.69, 2.54, 0.16, coolGlass)
      box(x + i * 1.81, 2.54, 43.94, 1.68, 0.16, 0.21, lightGlass)
    }
    box(x, 1.5, 42.88, 0.4, 3, 0.42, white)
  }
  // Low residences on the side lanes, separated by paths into distant blocks.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const z = -36 + j * 8.6,
        w = 6 + random() * 2
      const a = j + (s > 0 ? 1 : 0)
      const x = s * (32 + random() * 6),
        h = (a % 3 === 0 ? 10.6 : 6.5) + random() * 0.8
      const shade = [white, tile, wood, dark, granite][a % 5]
      if (j === 4 || j === 8 || z > 30 || crossesTransit(z, w * 0.64)) continue
      block(x + s * 4, z, 8, w)
      block(x - s * 0.53, z, 1.22, 2.24)
      block(x - s * 2.9, z + w * 0.29, 0.29, 0.37 * w)
      box(x + s * 4, h * 0.5, z, 8, h, w, shade)
      const floors = h > 10 ? 3 : 2
      for (let k = 0; k < floors; k++) {
        const b = k * 3.24
        box(x, b + 3.14, z, 1.52, 0.16, w + 0.21, steel)
        for (let f = -1; f <= 1; f++) {
          const wz = z + f * w * 0.31
          if (!k && f === 0) {
            box(x, 1.24, z, 0.21, 2.48, 1.65, wood)
            for (let l = 0; l < 9; l++) box(x - s * 0.128, 1.24, z + l * 0.18 - 0.72, 0.064, 2.42, 0.04, ink)
            box(x - s * 0.52, 2.55, z, 1.19, 0.11, 2.18, steel)
            box(x - s * 0.14, 2.12, z + 0.98, 0.14, 0.36, 0.18, lightGlass)
          } else {
            const window = (j + k + f) % 4 === 0 ? lightGlass : coolGlass
            box(x, b + 1.68, wz, 0.13, 1.77, 1.98, ink)
            for (const t of [-1, 1]) box(x - s * 0.083, b + 1.68, wz + t * 0.47, 0.057, 1.62, 0.89, window)
            box(x - s * 0.18, b + 0.83, wz, 0.39, 0.064, 2.06, white)
          }
        }
        if (k === 1 && a % 2 === 0) {
          box(x - s * 0.54, b + 0.1, z, 1.26, 0.17, w - 0.4, dark)
          for (let f = 0; f < 22; f++)
            box(x - s * 1.12, b + 0.69, z + ((f - 10.5) * (w - 0.47)) / 21, 0.035, 1.02, 0.033, steel)
          box(x - s * 1.12, b + 1.2, z, 0.053, 0.05, w - 0.38, ink)
        }
      }
      if (a % 2 === 1) {
        const rise = Math.tan(0.41) * w * 0.5
        const gable = new T.Shape()
        gable.moveTo(-w / 2, 0)
        gable.lineTo(0, rise)
        gable.lineTo(w / 2, 0)
        gable.closePath()
        const attic = new T.ExtrudeGeometry(gable, { depth: 8, bevelEnabled: false })
        add(attic, shade, x, h, z, (s * pi) / 2)
        for (const t of [-1, 1]) {
          box(x + s * 4, h + rise * 0.48 + 0.07, z + t * w * 0.26, 9, 0.157, w * 0.575, ink).rotation.x =
            t * 0.41
          box(x + s * 4, h - 0.039, z + t * w * 0.526, 9, 0.119, 0.116, steel)
        }
        box(x + s * 4, h + rise + 0.142, z, 9.08, 0.147, 0.214, steel)
        for (let slat = 0; slat < 6; slat++)
          box(x - s * 0.026, h + rise * 0.25 + slat * 0.063, z, 0.059, 0.037, 0.63, ink)
      } else box(x + s * 3, h + 0.51, z, 2.71, 1.04, 2.1, tile)
      // Exterior meter, downpipe and entry landing.
      const corner = z + w * 0.469
      post(x - s * 0.123, h * 0.5, corner, 0.057, h, steel)
      box(x - s * 0.23, 0.094, z, 1.17, 0.188, 2.12, granite)
      box(x - s * 0.655, 0.052, z, 0.891, 0.104, 2.22, tile)
      box(x - s * 0.131, 1.23, corner - 0.221, 0.188, 0.371, 0.292, steel)
      for (const dy of [0.41, 2.83, 5.86]) box(x - s * 0.118, dy, corner, 0.251, 0.048, 0.151, ink)
      box(x - s * 2.9, 0.49, z + w * 0.29, 0.29, 0.98, w * 0.37, granite)
    }
    for (let j = 0; j < 13; j++) {
      const z = -35 + j * 7.7,
        x = s * (154 + random() * 16),
        h = 10 + random() * 30
      if (j === 4 || crossesTransit(z, 3.85)) continue
      box(x, h / 2, z, 13, h, 7.7, concrete[j % 4])
      for (let k = 0; k < h - 3; k += 6)
        panel(x - s * 6.51, k + 3, z, 7.64, 5.94, upper[(j + 2) % 6], (-s * pi) / 2)
    }
  }
  // Lattice communications tower above the far bank.
  const tx = 32,
    tz = -125
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * pi) / 3,
      b = a + (2 * pi) / 3
    const pt = (theta, y) => [
      tx + Math.cos(theta) * (4.95 - y * 0.075),
      y,
      tz + Math.sin(theta) * (4.95 - y * 0.075),
    ]
    line(pt(a, 0), pt(a, 59), 0.29, white, 8)
    for (let j = 0; j < 58; j += 3) {
      line(pt(a, j), pt(b, j + 3), 0.089, cream)
      line(pt(b, j), pt(a, j + 3), 0.089, cream)
    }
  }
  for (const [y, r, h, m] of [
    [41, 3.52, 2.42, steel],
    [42, 3.61, 0.33, glow],
    [43.6, 2.92, 1.6, white],
    [53, 1.98, 2.54, dark],
    [54, 2.13, 0.36, glow],
    [61, 1, 10, tile],
    [70, 0.29, 13, white],
    [76.59, 0.24, 0.45, red],
  ])
    post(tx, y, tz, r, h, m, 22)
  // Broad vermilion tied arch, off-axis to leave a sunset corridor.
  const bridge = mat(0x9d3f27, { metalness: 0.24 })
  for (const z of [-72, -78]) {
    box(-43, 3.12, z, 67, 0.81, 0.48, bridge)
    for (let i = 0; i < 32; i++) {
      const curve = (j) => [-75 + j * 2, 3.34 + 10.8 * Math.sin((pi * j) / 32), z]
      line(curve(i), curve(i + 1), 0.26, bridge, 9)
      if (i > 0) line(curve(i), [-75 + 2 * i, 3.4, z], 0.047, bridge)
      if (i % 3 === 0) line(curve(i), [...curve(i).slice(0, 2), z === -72 ? -78 : -72], 0.094, bridge)
    }
  }
  box(-43, 3.35, -75, 67, 0.46, 6, dark)
  for (const [x, w] of [
    [-148, 143.5],
    [165, 113],
  ]) {
    box(x, 3.35, -75, w, 0.55, 6, steel)
    for (let j = 6; j < w; j += 22) box(x - w / 2 + j, 1.38, -75, 1.98, 3.21, 5.94, granite)
  }
  for (const x of [-74, -44, -12]) box(x, 1.2, -75, 2.19, 3.43, 6.6, granite)
  for (let i = 0; i < 24; i++) {
    const x = -9 + 5 * i
    box(x, 3.36, -75, 5, 0.58, 6, steel)
    if (i % 5 === 0) box(x, 1.2, -75, 1.68, 3.66, 5.91, tile)
    if (i % 2 === 0) {
      post(x, 4.9, -72.26, 0.042, 2.85, ink)
      box(x, 6.33, -72.26, 0.25, 0.13, 0.26, glow)
    }
  }
  // Riverside boardwalk, stair rail, pilings, marker lights and mooring rings.
  for (let j = 0; j < 280; j++) {
    const x = j - 139.5
    box(x, 0.001, -43.29, 0.99, 0.064, 5.39, j % 7 ? tile : dark)
    box(x, 0.047, -45.83, 0.995, 0.136, 0.39, dark)
    if (j % 2 === 0) {
      post(x, 0.62, -45.73, 0.054, 1.12, teal)
      box(x, 0.136, -45.73, 0.231, 0.047, 0.239, steel)
      for (const t of [-1, 1]) post(x + t * 0.082, 0.164, -45.666, 0.014, 0.019, ink, 6)
      post(x, 1.184, -45.73, 0.059, 0.022, steel)
    }
    if (j % 6 === 0) {
      post(x, 0.73, -45.73, 0.104, 1.34, steel)
      post(x, 1.29, -45.73, 0.112, 0.19, glow)
      post(x, 1.43, -45.73, 0.123, 0.088, ink)
    }
  }
  for (const y of [0.31, 0.56, 0.81, 1.11]) box(0, y, -45.73, 280, 0.041, 0.05, teal)
  block(0, -45.73, 280, 0.2)
  // Permanent edge rails leave views into neighboring avenues.
  for (const s of [-1, 1]) {
    const x = 138 * s
    for (let z = -45; z < 34; z += 2) {
      post(x, 0.49, z, 0.055, 0.98, steel)
      if (z % 8 === -1 || z % 8 === 7) post(x, 0.93, z, 0.068, 0.084, rust)
    }
    for (const y of [0.3, 0.91]) box(x, y, -6, 0.078, 0.091, 80, steel)
    block(x, -6, 0.23, 80)
  }
  for (let x = -139; x < 140; x += 2) {
    if (x === -7) continue
    post(x, 0.46, 34.25, 0.06, 0.96, cream)
    post(x, 0.936, 34.25, 0.062, 0.048, rust)
  }
  for (const y of [0.46, 0.84]) {
    box(-74.5, y, 34.25, 131, 0.115, 0.083, cream)
    box(67.5, y, 34.25, 145, 0.115, 0.083, cream)
  }
  block(0, 34.25, 280, 0.16)
  // The water and shelter have opposite sight lines. Construct in the
  // local seat frame so the back, supports and collider rotate together.
  const iroko = mat(0x9c633b, { map: tile.map, roughness: 0.42 })
  function bench(x, z, turn = 0) {
    const c = Math.round(Math.cos(turn)),
      s = Math.round(Math.sin(turn))
    const part = (u, y, v, w, h, d, m) => box(x + c * u + s * v, y, z - s * u + c * v, w, h, d, m, turn)
    for (let j = 0; j < 6; j++)
      part(0, 0.477 + 0.01 * Math.abs(j - 2), (j - 2.5) * 0.084, 1.91, 0.046, 0.076, iroko)
    for (const a of [-1, 1]) {
      const u = a * 0.74
      part(u, 0.064, 0, 0.114, 0.051, 0.49, teal)
      part(u, 0.44, 0, 0.065, 0.051, 0.53, teal)
      for (const t of [-1, 1]) {
        part(u, 0.259, t * 0.16, 0.064, 0.338, 0.065, teal)
        part(u, 0.093, t * 0.21, 0.041, 0.028, 0.031, steel)
      }
      part(u, 0.73, 0.256, 0.05, 0.665, 0.048, teal).rotateX(0.14)
      part(u, 0.575, -0.136, 0.046, 0.208, 0.048, teal)
      part(u, 0.691, 0.047, 0.064, 0.045, 0.398, teal)
      for (let j = 0; j < 3; j++) part(u, 0.68 + j * 0.133, 0.206 + j * 0.019, 0.023, 0.023, 0.026, steel)
    }
    for (let j = 0; j < 3; j++)
      part(0, 0.68 + j * 0.133, 0.225 + j * 0.019, 1.91, 0.107, 0.036, iroko).rotateX(0.14)
    block(x, z, s ? 0.66 : 1.91, s ? 1.91 : 0.66)
  }
  bench(-17, -41.48)
  bench(16.8, -41.48)
  bench(8.94, -10.82)
  bench(11.21, -19.04, -pi / 2)
  bench(-18, 15.95)
  // Paved apron abutting the neighborhood planting bed.
  for (let i = -4; i <= 4; i++) box(-18 + i * 0.571, 0.006, 15.06, 0.564, 0.054, 2.58, tile)
  for (const [x, z, w, d] of [
    [9, -9.35, 3.1, 1.8],
    [8.52, -14, 3.37, 2.81],
    [9, -19.1, 3.25, 2.3],
    [9, -25, 2.9, 2.9],
    [-18, 18, 5.2, 3.2],
    [-18, -18.5, 3.3, 6.8],
  ]) {
    box(x, 0.17, z, w, 0.34, d, granite)
    box(x, 0.358, z, w + 0.125, 0.075, d + 0.125, tile)
    box(x, 0.405, z, w - 0.32, 0.039, d - 0.32, wood)
    block(x, z, w + 0.12, d + 0.12)
    plantBed(x, z, w, d)
  }
  commons({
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
  })
  const stone = mat(0x918f85, { map: tile.map }),
    verm = mat(0xc04a21, { map: tile.map, roughness: 0.44 })
  granite.userData.surface = 'stone'
  iroko.userData.surface = 'plank'
  stone.userData.surface = 'stone'
  verm.userData.surface = 'paint'
  const porcelain = new T.Color(0xd9e9df)
  const shrineLamp = lightGlass.clone()
  const gatePaint = verm.color.clone()
  let drained = 0
  animations.push((time, story, dt) => {
    if (drained === Number(story.taken[0])) return
    drained = T.MathUtils.clamp(drained + dt * (story.taken[0] ? 0.55 : -1), 0, 1)
    verm.color.lerpColors(gatePaint, porcelain, drained)
    shrineLamp.emissiveIntensity = lightGlass.emissiveIntensity * (1 - drained)
    shrineLamp.color.copy(lightGlass.color).multiplyScalar(1 - drained)
  })
  const sx = 17.65,
    sz = -13
  for (let j = 0; j < 4; j++) box(sx, 0.085 + j * 0.17, sz, 7 - j * 0.56, 0.17, 7 - j * 0.57, stone)
  block(sx, sz, 7, 7)
  box(sx, 2, sz, 4, 2.74, 3.65, wood)
  for (let i = 0; i < 18; i++)
    box(sx, 3.4 + i * 0.087, sz, Math.min(5.08, 7.24 - i * 0.41), 0.091, 4.04, i % 3 === 2 ? verm : wood)
  box(sx, 5.13, sz, 0.276, 0.24, 6.11, ink)
  for (const s of [-1, 1]) {
    box(sx, 3.71, sz + s * 2.39, 5.65, 0.14, 0.18, verm)
    for (let j = -2; j <= 2; j++) box(sx + j * 0.88, 3.54, sz + s * 2.17, 0.14, 0.31, 1.13, verm)
    box(sx + s * 1.62, 4.33, sz + 2.59, 3.63, 0.14, 0.16, cream).rotation.z = -s * 0.407
  }

  box(sx, 1.07, sz + 2.51, 1.32, 0.72, 0.64, wood)
  for (let i = 0; i < 11; i++) box(sx + (i - 5) * 0.117, 1.446, sz + 2.51, 0.056, 0.063, 0.66, ink)
  for (const s of [-1, 1]) {
    box(sx + s * 1.33, 2.53, sz + 2.39, 0.32, 0.62, 0.32, shrineLamp)
    for (let i = 0; i < 2; i++) box(sx + s * 1.33, 2.19 + i * 0.68, sz + 2.39, 0.39, 0.077, 0.39, ink)
  }
  for (let i = -3; i <= 3; i++) {
    box(sx + i * 0.6, 2.05, sz + 1.89, 0.14, 2.76, 0.157, verm)
    for (let j = 0; j < 4; j++) box(sx + i * 0.6 + 0.121 * j, 2.1, sz + 1.857, 0.035, 1.9, 0.069, ink)
  }
  for (const s of [-1, 1]) {
    post(sx + 2.2 * s, 1.99, sz + 2.17, 0.146, 2.79, verm)
    if (s === 1)
      for (let j = 0; j < 4; j++) box(sx, 3.34 + j * 0.087, sz + 2.15, 5 + j * 0.52, 0.081, 0.23, verm)
    box(sx + s * 1.72, 4.34, sz, 3.93, 0.2, 5.88, ink).rotation.z = -s * 0.407
    for (let j = 0; j < 50; j++)
      box(sx + s * 1.72, 4.45, sz - 2.9 + 0.118 * j, 3.97, 0.074, 0.042, dark).rotation.z = -s * 0.407
    post(sx + s * 1.74, 1.97, -6.53, 0.17, 3.94, verm)
    post(sx + s * 1.74, 0.36, -6.53, 0.192, 0.71, ink)
    block(sx + s * 1.74, -6.53, 0.39, 0.39)
  }
  box(sx, 3.21, -6.53, 4.84, 0.18, 0.17, verm)
  box(sx, 3.96, -6.53, 5.31, 0.25, 0.28, verm)
  box(sx, 4.14, -6.53, 5.78, 0.14, 0.37, ink)
  box(sx, 3.56, -6.53, 0.46, 0.75, 0.24, ink)
  for (let j = 0; j < 9; j++) box(sx, 0.014, -8.92 + j * 1.05, 2.23, 0.043, 1.02, tile)
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const x = sx + s * 2.8,
        z = -8 + j * 3.4
      post(x, 0.65, z, 0.081, 1.3, stone)
      box(x, 1.36, z, 0.34, 0.39, 0.34, shrineLamp)
      box(x, 1.62, z, 0.57, 0.13, 0.57, ink)
      block(x, z, 0.28, 0.28)
    }
  // Braided rice straw, folded paper streamers and a bellpull.
  const straw = mat(0xc5975c, { map: tile.map }),
    brass = mat(0xbc9352, { roughness: 0.32, metalness: 0.42 })
  const nameplate = label('夕凪稲荷', '#251d15', '#f9da8d', 0.14)
  panel(sx, 3.56, -6.406, 0.318, 0.645, nameplate)
  for (const a of [-1, 1]) {
    post(sx + a * 1.74, 0.736, -6.53, 0.191, 0.056, brass)
    post(sx + a * 1.74, 0.094, -6.53, 0.289, 0.172, stone)
    for (const y of [2.99, 3.79]) post(sx + a * 1.74, y, -6.53, 0.19, 0.052, ink)
  }
  const sag = (u) => 2.84 + 0.227 * u * u
  for (let j = 0; j < 60; j++) {
    const u = j / 30 - 1
    line(
      [sx + u * 1.763, sag(u), -6.383],
      [sx + (u + 1 / 30) * 1.763, sag(u + 1 / 30), -6.383],
      j % 2 ? 0.039 : 0.043,
      straw,
      8,
    )
  }
  for (let j = -3; j <= 3; j++) {
    const u = j * 0.246
    for (let k = 0; k < 5; k++)
      box(
        sx + u * 1.763 + 0.039 * (k % 2),
        sag(u) - 0.059 - 0.075 * k,
        -6.375 + k * 0.005,
        0.096,
        0.128,
        0.007,
        white,
      ).rotation.z = k % 2 ? 0.43 : -0.43
  }
  for (let i = 0; i < 2; i++) {
    const a = i ? 1 : -1
    for (let j = 0; j < 31; j++) {
      const x = (k) => sx + a * 0.019 * Math.sin(k * 0.75),
        z = (k) => sz + 2.604 + a * 0.019 * Math.cos(k * 0.75)
      line([x(j), 3.36 - 0.051 * j, z(j)], [x(j + 1), 3.309 - 0.051 * j, z(j + 1)], 0.024, i ? cream : verm)
    }
  }
  post(sx, 3.185, sz + 2.606, 0.132, 0.196, brass)
  post(sx, 3.097, sz + 2.606, 0.155, 0.039, ink)
  post(sx, 1.803, sz + 2.606, 0.071, 0.112, brass)
  for (let i = -5; i <= 5; i++)
    line([sx, 1.756, sz + 2.61], [sx + i * 0.021, 1.58 + 0.012 * Math.cos(i), sz + 2.69], 0.015, straw)
  for (let j = 0; j < 7; j++) box(sx, 0.798 + j * 0.094, sz + 2.84, 1.347, 0.074, 0.015, wood)
  const offertory = label('奉　納', '#613723', '#f5d69e', 0.09, false)
  panel(sx, 1.079, sz + 2.851, 0.652, 0.215, offertory)
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      box(sx + a * 0.594, 0.785 + b * 0.037, sz + 2.852, 0.11, 0.069, 0.019, brass)
      box(sx + a * 1.33 + b * 0.142, 2.53, sz + 2.555, 0.031, 0.66, 0.021, ink)
    }
    box(sx + a * 1.33, 3.135, sz + 2.39, 0.021, 0.468, 0.021, ink)
    for (let j = 0; j < 6; j++) box(sx + a * 1.33, 2.29 + 0.095 * j, sz + 2.555, 0.314, 0.012, 0.023, wood)
    for (let j = 0; j < 3; j++) {
      const x = sx + 2.8 * a,
        z = -8 + j * 3.4
      post(x, 0.151, z, 0.216, 0.278, stone, 8)
      post(x, 0.29, z, 0.154, 0.076, granite, 8)
      box(x, 1.149, z, 0.476, 0.073, 0.476, stone)
      for (const dx of [-0.159, 0.159])
        for (const dz of [-0.159, 0.159]) box(x + dx, 1.36, z + dz, 0.039, 0.411, 0.039, ink)
      post(x, 1.75, z, 0.19, 0.165, ink, 8)
      post(x, 1.879, z, 0.044, 0.107, brass)
    }
  }
  // Ema rack at the edge of the forecourt.
  const ex = 12.7,
    ez = -11
  for (const t of [-1, 1]) {
    box(ex + t * 0.926, 0.893, ez, 0.093, 1.78, 0.119, wood)
    box(ex, 1.846, ez + t * 0.161, 2.298, 0.093, 0.416, ink).rotation.x = 0.485 * t
  }
  box(ex, 1.955, ez, 2.32, 0.073, 0.082, dark)
  for (let row = 0; row < 4; row++) {
    const y = 1.62 - row * 0.302
    box(ex, y, ez, 1.84, 0.04, 0.037, wood)
    for (let i = 0; i < 9; i++) {
      if ((row * 5 + i) % 7 === 0) continue
      const x = ex - 0.784 + i * 0.193
      line([x, y, ez + 0.02], [x - 0.04, y - 0.096, ez + 0.085], 0.005, verm)
      line([x, y, ez + 0.02], [x + 0.04, y - 0.096, ez + 0.085], 0.005, verm)
      box(x, y - 0.15, ez + 0.084, 0.166, 0.129, 0.019, straw).rotation.z = 0.11 * Math.cos(i + row)
      for (let j = 0; j < 4; j++)
        box(x - 0.046 + j * 0.03, y - 0.145, ez + 0.095, 0.007, 0.045 + 0.019 * Math.sin(i * j), 0.004, wood)
    }
  }
  block(ex, ez, 1.99, 0.276)
  // Covered stop facing the bus lane, with posted departures.
  const stop = label('夕凪橋前', '#11493b', '#fffce2', 0.25, false)
  const timetable = label('東 ０８　東京駅北口', '#ece6c9', '#173935', 0.06, false)
  for (const x of [-10, -4]) {
    post(x, 1.48, 32.76, 0.078, 2.96, teal)
    block(x, 32.76, 0.19, 0.19)
    line([x, 2.17, 32.76], [x, 2.94, 31.53], 0.057, teal)
  }
  box(-7, 2.99, 32.09, 6.56, 0.148, 2.56, teal)
  box(-7, 2.903, 31.17, 3.73, 0.048, 0.15, glow)
  box(-8.3, 2.68, 30.97, 2.46, 0.56, 0.135, cream)
  panel(-8.3, 2.68, 30.899, 2.41, 0.51, stop, pi)
  for (const x of [-5.59, -4.67]) {
    post(x, 1.19, 32.57, 0.04, 2.32, teal)
    post(x, 0.092, 32.57, 0.084, 0.098, steel)
  }
  box(-5.13, 1.61, 32.57, 1.16, 1.65, 0.105, cream)
  panel(-5.13, 2.24, 32.511, 1.09, 0.29, timetable, pi)
  for (let j = 0; j < 13; j++) {
    box(-5.13, 1.99 - 0.084 * j, 32.507, 0.98, 0.012, 0.016, teal)
    box(-5.53, 1.95 - 0.084 * j, 32.502, 0.12, 0.051, 0.013, j % 3 ? teal : rust)
    for (let k = 0; k < 7; k++)
      box(-5.38 + k * 0.12, 1.95 - 0.084 * j, 32.502, 0.04 + random() * 0.06, 0.019, 0.013, ink)
  }
  block(-5.13, 32.57, 1.16, 0.11)
  bench(-8, 31.3, pi)
  const ochre = mat(0xcf9032)
  // Kerbs and tactile safety stripes run along the actual bus lane.
  for (let j = -92; j <= 92; j++) {
    const x = j * 1.8
    box(x, 0.004, 32.44, 1.79, 0.072, 3.79, tile)
    box(x, 0.039, 34.47, 1.79, 0.092, 0.266, granite)
    box(x, 0.014, 43.48, 1.798, 0.09, 1.95, tile)
    box(x, 0.009, 42.47, 1.797, 0.073, 0.19, granite)
    if (j % 3 === 0) box(x, 0.008, 39.12, 2.82, 0.014, 0.113, cream)
    if (Math.abs(j) < 14) {
      box(x, 0.045, 33.81, 1.79, 0.015, 0.288, ochre)
      for (let f = 0; f < 4; f++) box(x, 0.061, 33.711 + f * 0.064, 1.78, 0.017, 0.025, ochre)
    }
  }
  for (const z of [34.94, 42.18]) box(0, 0.008, z, 334, 0.014, 0.105, cream)
  // Box girders at the ends of the avenues hide distant route wraps.
  for (const s of [-1, 1]) {
    for (const z of [33.78, 43.61]) box(s * 159, 2.85, z, 20, 5.7, 0.73, dark)
    box(s * 159, 5.82, 38.73, 20, 0.94, 10.9, granite)
    for (let j = 0; j < 5; j++) box(s * (150 + j * 4), 5.32, 38.73, 0.32, 0.082, 6.9, glow)
    for (const z of [-37.62, -32.38]) box(s * 168, 5.38, z, 34, 5.56, 0.53, dark)
    box(s * 168, 8.68, -35, 34, 0.63, 5.86, tile)
  }
  // The crossings terminate at the boarding pavement.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 10; j++) box(s * 16, 0.009, 23.85 + j * 0.717, 3.1, 0.012, 0.43, white)
    for (let j = 0; j < 6; j++) box(s * (j * 5 + 2), 0.009, 27.4, 2.7, 0.012, 0.105, cream)
  }
  for (const [x, z] of [
    [-14, 22],
    [14, 22],
    [-19, -12],
    [17, 13],
    [22, -24],
    [-21, -30],
    [-12, -40],
    [18, -39],
    [5, -18],
  ]) {
    post(x, 2.76, z, 0.06, 5.52, ink)
    line([x, 5.21, z], [x + 1, 5.6, z], 0.045, ink)
    box(x + 1, 5.6, z, 0.79, 0.17, 0.25, steel)
    box(x + 1, 5.5, z, 0.68, 0.044, 0.21, glow)
    block(x, z, 0.13, 0.13)
  }
  for (let j = 0; j < 3; j++) {
    span([-14, 5.28 + j * 0.14, 22], [14, 5.28 + j * 0.14, 22], 0.92, 0.018)
  }
  const direction = label('隅田川 →', '#1d5066', '#ffffff', 0.34, false)
  box(14, 4.64, 22, 2.2, 0.74, 0.1, steel)
  panel(14, 4.64, 21.944, 2.1, 0.66, direction, pi)
  // A low roofed excursion boat moves across the reflected skyline.
  const ferry = new T.Group()
  const part = (x, y, z, w, h, d, m) => box(x, y, z, w, h, d, m, 0, ferry)
  ferry.name = 'ferry'
  const hull = new T.Shape()
  hull.moveTo(-6.56, -1.43)
  hull.quadraticCurveTo(-6.6, -1.77, -5.54, -1.78)
  hull.lineTo(3.29, -1.78)
  hull.quadraticCurveTo(5.98, -1.71, 7.47, 0)
  hull.quadraticCurveTo(5.98, 1.71, 3.29, 1.78)
  hull.lineTo(-5.54, 1.78)
  hull.quadraticCurveTo(-6.6, 1.77, -6.56, 1.43)
  hull.closePath()
  for (const [height, depth, color] of [
    [0.4, 0.71, teal],
    [0.49, 0.085, cream],
    [0.55, 0.061, wood],
  ]) {
    const geo = new T.ExtrudeGeometry(hull, { depth, bevelEnabled: false, curveSegments: 9 })
    geo.rotateX(pi / 2)
    ferry.add(new T.Mesh(geo.translate(0, height, 0), color))
  }
  part(-0.927, 1.315, 0, 9.94, 1.54, 3.048, wood)
  part(-0.92, 2.244, 0, 10.58, 0.193, 3.49, ink)
  part(-0.92, 2.337, 0, 10.53, 0.038, 3.46, teal)
  const lantern = new T.SphereGeometry(1, 12, 8)
  const shoji = [0x987445, 0x836447, 0x79584a].map((color) =>
    mat(color, { emissive: 0xfcb461, emissiveIntensity: 0.46 }),
  )
  const paper = mat(0xe94423, { emissive: 0xff2913, emissiveIntensity: 1.24 })
  const floatGeo = new T.TorusGeometry(0.208, 0.064, 8, 22)
  const sailName = label('屋形船　夕凪丸', '#271b17', '#ffe9af', 1.1, false)
  for (const a of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const u = j * 0.807 - 5.36
      part(u, 1.415, a * 1.54, 0.744, 1.086, 0.044, shoji[j % 3])
      part(u, 1.405, a * 1.582, 0.021, 1.083, 0.028, wood)
      for (let k = 0; k < 4; k++) part(u, 1.051 + k * 0.219, a * 1.588, 0.746, 0.025, 0.026, wood)
      for (const t of [-1, 1]) part(u + t * 0.201, 1.41, a * 1.588, 0.021, 1.083, 0.03, wood)
      const bulb = new T.Mesh(lantern, paper)
      bulb.scale.set(0.126, 0.189, 0.125)
      bulb.position.set(u, 1.962, a * 1.684)
      ferry.add(bulb)
      for (const t of [-1, 1]) part(u, 1.968 + t * 0.171, a * 1.684, 0.131, 0.044, 0.121, ink)
    }
    const name = new T.Mesh(new T.PlaneGeometry(1.626, 0.366), sailName)
    name.position.set(-0.912, 2.466, 1.553 * a)
    name.rotation.y = a < 0 ? pi : 0
    ferry.add(name)
    for (const u of [-5.24, 3.17]) {
      const ring = new T.Mesh(floatGeo, rust)
      ring.position.set(u, 0.822, a * 1.674)
      ferry.add(ring)
      for (const b of [-1, 1]) part(u + b * 0.205, 0.821, a * 1.674, 0.126, 0.084, 0.141, cream)
    }
    for (let j = 0; j < 4; j++)
      part(4.32 + 0.48 * j, 0.938, a * (1.358 - 0.19 * j), 0.038, 0.78, 0.038, steel)
    part(5.04, 1.289, a * 1.071, 1.68, 0.052, 0.05, cream).rotation.y = a * 0.377
    part(4.58, 1.955, a * 0.978, 1.21, 0.639, 0.057, coolGlass)
    for (const j of [4, 4.6, 5.17]) part(j, 1.968, a * 0.98, 0.048, 0.678, 0.071, cream)
  }
  part(4.59, 1.096, 0, 1.264, 1.079, 2.024, white)
  part(5.196, 1.954, 0, 0.062, 0.64, 1.982, coolGlass)
  part(4.581, 2.314, 0, 1.51, 0.107, 2.258, cream)
  part(4.57, 2.921, 0, 0.056, 1.188, 0.078, steel)
  part(4.57, 3.531, 0, 0.14, 0.124, 0.139, glow)
  batch(ferry)
  ferry.traverse((o) => (o.castShadow = false))
  return {
    ferry,
    update(time) {
      ferry.position.set(((time * 2.25 + 189) % 442) - 221, -0.09 + 0.04 * Math.sin(time * 1.2), -59.5)
      ferry.rotation.z = 0.008 * Math.sin(time)
    },
  }
}
