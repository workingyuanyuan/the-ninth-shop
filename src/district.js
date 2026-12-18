import * as T from 'three'
import { batch } from './street'
export function district({
  plantBed,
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
  for (let i = 0; i < 14; i++) {
    const x = i * 17 - 112
    tower(x, -101, 14, 3.8 + random() * 6, 9, i + 1)
  }
  for (let j = 0; j < 11; j++) {
    const x = j * 10 - 50
    if (j === 3 || j === 6 || j === 9) continue
    const height = 6 + random() * 14
    tower(x, 49, 9.94, height, 9, j + 2)
    box(x, 3.31, 43.72, 9.92, 0.34, 2.13, concrete[j % 5])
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
      if (j === 0 || j === 4 || j === 8) continue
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
      if (a % 2 === 1)
        for (const t of [-1, 1])
          box(x + s * 4, h + 0.78, z + t * w * 0.26, 9, 0.22, w * 0.59, ink).rotation.x = t * 0.41
      else box(x + s * 3, h + 0.51, z, 2.71, 1.04, 2.1, tile)
      box(x - s * 2.9, 0.49, z + w * 0.29, 0.29, 0.98, w * 0.37, granite)
    }
    for (let j = 0; j < 13; j++) {
      const z = -35 + j * 7.7,
        x = s * (62 + random() * 16),
        h = 10 + random() * 30
      if (j === 4 || j === 10) continue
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
  for (let j = 0; j < 68; j++) {
    const x = j - 33.5
    box(x, 0.001, -43.29, 0.99, 0.064, 5.39, j % 7 ? tile : dark)
    box(x, 0.047, -45.83, 0.995, 0.136, 0.39, dark)
    if (j % 2 === 0) post(x, 0.62, -45.73, 0.054, 1.12, teal)
    if (j % 6 === 0) {
      post(x, 0.73, -45.73, 0.104, 1.34, steel)
      post(x, 1.29, -45.73, 0.112, 0.19, glow)
      post(x, 1.43, -45.73, 0.123, 0.088, ink)
    }
  }
  for (const y of [0.31, 0.56, 0.81, 1.11]) box(0, y, -45.73, 68, 0.041, 0.05, teal)
  block(0, -45.73, 65, 0.2)
  // Permanent edge rails leave views into neighboring avenues.
  for (const s of [-1, 1]) {
    const x = 25 * s
    for (let z = -45; z < 34; z += 2) {
      post(x, 0.49, z, 0.055, 0.98, steel)
      if (z % 8 === -1 || z % 8 === 7) post(x, 0.93, z, 0.068, 0.084, rust)
    }
    for (const y of [0.3, 0.91]) box(x, y, -6, 0.078, 0.091, 80, steel)
    block(x, -6, 0.23, 80)
  }
  for (let x = -31; x < 32; x += 2) post(x, 0.46, 33, 0.06, 0.96, cream)
  for (const y of [0.46, 0.84]) box(0, y, 33, 64, 0.115, 0.083, cream)
  block(0, 33, 60, 0.16)
  // Paths run through a grove and around the shrine, not just past the fence.
  function bench(x, z, yaw = 0) {
    for (let j = 0; j < 6; j++) box(x, 0.49, z + (j - 2.5) * 0.084, 2.12, 0.068, 0.076, wood, yaw)
    for (const s of [-1, 1]) {
      box(x + s * 0.81, 0.27, z, 0.066, 0.47, 0.46, ink)
      box(x + s * 0.81, 0.68, z + 0.21, 0.048, 0.71, 0.059, ink)
    }
    for (let j = 0; j < 3; j++) box(x, 0.68 + j * 0.124, z + 0.204, 2.12, 0.097, 0.062, wood)
    block(x, z, 2.14, 0.58)
  }
  for (const [x, z] of [
    [-17, -42],
    [16.8, -42],
    [5.76, -9.6],
    [12.46, -20],
    [-18, 14.86],
  ])
    bench(x, z)
  for (const [x, z, w, d] of [
    [9, -8.3, 3.1, 1.8],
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
  const stone = mat(0x7b7972),
    verm = mat(0xb03d19)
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
  for (let i = -2; i <= 2; i++) post(sx + i * 0.23, 2.61, sz + 2.51, 0.021, 1.88, cream)
  box(sx, 1.07, sz + 2.51, 1.32, 0.72, 0.64, wood)
  for (let i = 0; i < 11; i++) box(sx + (i - 5) * 0.117, 1.446, sz + 2.51, 0.056, 0.063, 0.66, ink)
  for (const s of [-1, 1]) {
    box(sx + s * 1.33, 2.53, sz + 2.39, 0.32, 0.62, 0.32, lightGlass)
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
      box(x, 1.36, z, 0.34, 0.39, 0.34, lightGlass)
      box(x, 1.62, z, 0.57, 0.13, 0.57, ink)
      block(x, z, 0.28, 0.28)
    }
  // Covered stop facing the bus lane, with posted departures.
  const stop = label('夕凪橋前', '#11493b', '#fffce2', 0.25, false)
  const timetable = label('都 ０７　錦糸町駅前', '#ece6c9', '#173935', 0.06, false)
  for (const x of [-10, -4]) {
    post(x, 1.48, 32.76, 0.078, 2.96, teal)
    block(x, 32.76, 0.19, 0.19)
    line([x, 2.17, 32.76], [x, 2.94, 31.53], 0.057, teal)
  }
  box(-7, 2.99, 32.09, 6.56, 0.148, 2.56, teal)
  box(-7, 2.903, 31.17, 3.73, 0.048, 0.15, glow)
  box(-8.3, 2.68, 30.97, 2.46, 0.56, 0.135, cream)
  panel(-8.3, 2.68, 30.899, 2.41, 0.51, stop, pi)
  box(-5.13, 1.61, 32.57, 1.16, 1.65, 0.105, cream)
  panel(-5.13, 2.24, 32.511, 1.09, 0.29, timetable, pi)
  for (let j = 0; j < 13; j++) {
    box(-5.13, 1.99 - 0.084 * j, 32.507, 0.98, 0.012, 0.016, teal)
    box(-5.53, 1.95 - 0.084 * j, 32.502, 0.12, 0.051, 0.013, j % 3 ? teal : rust)
    for (let k = 0; k < 7; k++)
      box(-5.38 + k * 0.12, 1.95 - 0.084 * j, 32.502, 0.04 + random() * 0.06, 0.019, 0.013, ink)
  }
  block(-5.13, 32.57, 1.16, 0.11)
  bench(-8, 32.15)
  // Painted crossings and street furniture on the south boulevard.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 10; j++) box(s * 16, 0.009, 24.1 + j * 0.78, 3.1, 0.012, 0.43, white)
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
  part(0, 0.18, 0, 13, 0.64, 3.33, teal)
  part(0, 0.47, 0, 13.23, 0.17, 3.49, white)
  part(-0.6, 1.29, 0, 10.65, 1.48, 3.04, wood)
  for (let j = 0; j < 12; j++) {
    part(j * 0.84 - 5.3, 1.4, 0.02, 0.729, 1.02, 3.15, j % 5 === 2 ? coolGlass : lightGlass)
    part(j * 0.84 - 5.3, 1.94, 1.62, 0.24, 0.3, 0.23, red)
  }
  part(-0.65, 2.19, 0, 11.65, 0.24, 3.61, ink)
  part(4.77, 2.4, 0, 0.069, 2.65, 0.069, cream)
  part(4.77, 3.74, 0, 0.19, 0.144, 0.19, glow)
  batch(ferry)
  ferry.traverse((o) => (o.castShadow = false))
  return {
    ferry,
    update(time) {
      ferry.position.set(((time * 2.25 + 71) % 206) - 103, -0.09 + 0.04 * Math.sin(time * 1.2), -59.5)
      ferry.rotation.z = 0.008 * Math.sin(time)
    },
  }
}
