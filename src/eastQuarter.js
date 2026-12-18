// Two offset lanes meet at the middle row of utility poles.
export function eastQuarter({
  plantBed,
  white,
  box,
  post,
  line,
  span,
  block,
  mat,
  steel,
  ink,
  wood,
  cream,
  tile,
  dark,
  red,
  glow,
  glass,
  sea,
  lemon,
  ball,
  fence,
  footing,
}) {
  const clay = mat(0xa57259, { map: tile.map }),
    moss = mat(0x869588, { map: tile.map }),
    paper = mat(0xffdeb0, { emissive: 0xffaf63, emissiveIntensity: 0.63 })

  clay.userData.surface = 'brick'
  moss.userData.surface = 'plaster'
  function bed(x, z, w, d) {
    footing(x, z, w, 0.34, d, dark)
    box(x, 0.33, z, w + 0.04, 0.09, d + 0.04, tile)
    box(x, 0.38, z, w - 0.16, 0.04, d - 0.16, wood)
    plantBed(x, z, w - 0.1, d - 0.1)
  }
  // Opposite facades use the same dimensions for their steps and colliders.
  function residence(x, z, w, d, levels, wall, front, trim) {
    const h = levels * 3.08
    footing(x, z, w, h, d, wall)
    box(x, 0.21, z, w + 0.1, 0.42, d + 0.1, dark)
    box(x, h, z, w + 0.45, 0.21, d + 0.45, trim)
    box(x, h + 0.17, z, w + 0.13, 0.18, d + 0.13, tile)
    if (levels >= 4) {
      box(x + 1.5, h + 1.44, z, 3.4, 2.4, 3, wall)
      box(x + 1.5, h + 2.7, z, 3.7, 0.17, 3.3, steel)
      for (const s of [-1, 1])
        for (const t of [-1, 1]) box(x - 2 + 0.81 * s, h + 0.78, z + 0.81 * t, 0.12, 1.12, 0.12, steel)
      post(x - 2, h + 2.25, z, 1.23, 1.95, cream, 16)
      for (const y of [1.38, 2.24, 3.18]) post(x - 2, h + y, z, 1.25, 0.085, steel, 16)
      post(x - 2, h + 3.26, z, 0.32, 0.12, dark)
    } else {
      box(x, h + 0.55, z, 2.2, 0.65, 1.3, dark)
      for (const t of [-1, 1]) post(x + t * 0.57, h + 0.91, z, 0.43, 0.09, steel)
    }
    for (const face of ['W', 'E', 'N', 'S']) {
      const side = face === 'W' || face === 'E',
        sign = face === 'W' || face === 'N' ? -1 : 1
      const width = side ? d : w,
        depth = side ? w : d
      const X = (u, v) => x + (side ? sign * (depth / 2 + v) : u)
      const Z = (u, v) => z + (side ? u : sign * (depth / 2 + v))
      const part = (u, y, v, a, b, c, m) => box(X(u, v), y, Z(u, v), side ? c : a, b, side ? a : c, m)
      const entry = face === front
      const edge = width / 2 - 0.32
      if (side) {
        post(X(edge, 0.14), h / 2, Z(edge, 0.14), 0.061, h, steel)
        for (let j = 0; j < levels; j++) part(edge, 0.74 + j * 3.08, 0.1, 0.17, 0.07, 0.28, trim)
      }
      const bays = width >= 9 ? 3 : 2,
        step = (width - 0.8) / bays
      for (let j = 0; j < levels; j++) {
        const base = j * 3.08,
          balcony = entry && j > 0
        for (let i = 0; i < bays; i++) {
          const u = (i - (bays - 1) / 2) * step
          if (entry && !j && i === 0) {
            part(u, 1.23, 0.06, 1.66, 2.46, 0.16, ink)
            part(u, 1.23, 0.15, 1.45, 2.23, 0.07, wood)
            for (let k = -3; k <= 3; k++) part(u + k * 0.18, 1.31, 0.19, 0.125, 1.85, 0.026, glass)
            part(u + 0.52, 1.04, 0.25, 0.046, 0.57, 0.11, cream)
            part(u, 0.08, 0.5, 2.14, 0.16, 1, tile)
            block(X(u, 0.5), Z(u, 0.5), side ? 1 : 2.14, side ? 2.14 : 1)
            part(u, 2.58, 0.55, 2.48, 0.14, 1.23, trim)
            part(u, 2.495, 0.61, 0.88, 0.04, 0.19, glow)
            for (let k = 0; k < levels; k++) {
              part(u + 1.14, 0.8 + 0.21 * k, 0.104, 0.48, 0.2, 0.24, steel)
              part(u + 1.14, 0.84 + 0.21 * k, 0.232, 0.36, 0.045, 0.018, ink)
            }
            continue
          }
          const height = balcony ? 2.03 : entry ? 1.52 : 1.21
          const y = base + 2.39 - height / 2,
            a = step * (entry ? 0.78 : 0.62)
          const lit = (x + z + i * 3 + j + (side ? 1 : 0) + sign) % 5 === 0
          part(u, y, 0.035, a, height, 0.104, ink)
          for (const s of [-1, 1])
            part(u + s * a * 0.24, y, 0.09, a * 0.45, height - 0.11, 0.036, lit ? paper : glass)
          part(u, base + 2.38 - height, 0.14, a + 0.13, 0.078, 0.29, trim)
          if (!j || lit) part(u, base + 2.04, 0.12, a, 0.042, 0.055, steel)
          if (!j && !entry && i === 0) {
            part(u, 0.68, 0.21, 0.94, 0.67, 0.42, cream)
            for (let k = -3; k <= 3; k++) part(u, 0.68 + k * 0.074, 0.43, 0.73, 0.027, 0.025, steel)
            block(X(u, 0.21), Z(u, 0.21), side ? 0.42 : 0.94, side ? 0.94 : 0.42)
          }
        }
        if (balcony) {
          part(0, base + 0.15, 0.54, width - 0.4, 0.18, 1.19, tile)
          part(0, base + 0.64, 1.08, width - 0.45, 0.84, 0.113, wall)
          part(0, base + 1.33, 1.08, width - 0.41, 0.067, 0.089, trim)
          for (let k = 0; k <= bays * 2; k++)
            part((width - 0.55) * (k / (bays * 2) - 0.5), base + 1.18, 1.08, 0.053, 0.34, 0.06, steel)
          for (const s of [-1, 1]) part(s * (width / 2 - 0.29), base + 0.79, 0.58, 0.12, 1.14, 1.13, tile)
          if (j % 2) {
            for (const s of [-1, 1]) part(s * 1.8, base + 2.67, 0.76, 0.041, 0.92, 0.04, steel)
            part(0, base + 2.23, 0.76, 3.76, 0.044, 0.044, steel)
            for (let k = 0; k < 4; k++) {
              const len = 0.72 + 0.16 * ((j + k) % 3)
              part(
                k * 0.72 - 1.12,
                base + 2.24 - len / 2,
                0.76,
                0.55,
                len,
                0.072,
                [cream, trim, white, moss][k],
              )
              part(k * 0.72 - 1.12, base + 2.35 - len, 0.76, 0.56, 0.045, 0.08, tile)
            }
          }
        }
      }
      if (entry) {
        const u = width * 0.24
        bed(X(u, 0.49), Z(u, 0.49), side ? 0.82 : width * 0.36, side ? width * 0.36 : 0.82)
        part(0, 0.025, 0.74, width, 0.05, 1.48, tile)
        part(0, 0.014, 1.59, width, 0.028, 0.18, dark)
        for (let k = -4; k <= 4; k++) part(u + k * 0.064, 0.03, 1.59, 0.029, 0.015, 0.17, ink)
      }
    }
  }
  residence(53, -23, 9, 12, 3, moss, 'E', ink)
  residence(53, -10, 9, 10, 4, clay, 'S', wood)
  residence(53, 7, 9, 10, 2, tile, 'N', sea)
  residence(53, 22, 9, 14, 3, white, 'E', steel)
  residence(69, -25, 9, 9, 3, tile, 'W', sea)
  residence(69, -16, 9, 7, 2, clay, 'S', ink)
  residence(69, 0, 9, 12, 5, white, 'W', sea)
  residence(69, 13, 9, 10, 3, moss, 'E', steel)
  residence(69, 25, 9, 10, 2, tile, 'W', wood)

  for (const z of [-25, -9, 7, 23]) {
    post(59.65, 4.35, z, 0.135, 8.7, tile)
    block(59.65, z, 0.28, 0.28)
    post(59.65, 1, z, 0.142, 1.08, ink)
    for (let i = 0; i < 4; i++) post(59.65, 0.52 + i * 0.26, z, 0.145, 0.11, lemon)
    box(59.65, 8.26, z, 1.49, 0.11, 0.11, steel)
    for (const u of [-0.59, 0, 0.59]) {
      post(59.65 + u, 8.44, z, 0.056, 0.29, ink)
      if (z < 23) span([59.65 + u, 8.56, z], [59.65 + u, 8.56, z + 16], 0.39, 0.016)
    }
    if (z < 23) span([59.65, 5.98, z], [59.65, 5.98, z + 16], 0.63, 0.032)
    line([59.65, 4.36, z], [60.58, 4.71, z], 0.054, steel)
    box(60.59, 4.7, z, 0.82, 0.14, 0.34, ink)
    box(60.59, 4.62, z, 0.68, 0.05, 0.26, glow)
  }
  // Orange roadside convex mirror opposite the approach.
  post(62.27, 1.63, -3.96, 0.062, 3.26, red)
  block(62.27, -3.96, 0.14, 0.14)
  ball(62.27, 3.15, -3.96, 0.41, red, 0.41, 0.1).rotation.y = -1
  ball(62.2, 3.15, -3.915, 0.36, glass, 0.36, 0.1).rotation.y = -1

  // Continuous perimeter with the only break between the two gate piers.
  function boundary(x, z, len, side) {
    fence(x, z, len, side, 1.84)
    box(x, 0.37, z, side ? 0.23 : len, 0.74, side ? len : 0.23, dark)
    box(x, 0.76, z, side ? 0.26 : len, 0.09, side ? len : 0.26, tile)
    const n = Math.ceil(len / 0.29)
    for (let i = 0; i < n; i++) {
      const t = len * ((i + 0.5) / n - 0.5)
      box(x + (side ? 0 : t), 1.33, z + (side ? t : 0), 0.036, 1.08, 0.036, sea)
    }
  }
  boundary(80, -19.7, 20.6, true)
  boundary(80, 15.25, 29.5, true)
  boundary(135, 0, 60, true)
  for (const z of [-30, 30]) boundary(107.5, z, 55, false)
  for (const z of [-21, -14, 6, 15, 24]) bed(79.25, z, 1, 5)
  for (const z of [-16, -6, 4, 14, 24]) bed(134, z, 1.4, 7)
  for (const x of [87, 100, 114, 126]) bed(x, 28.8, 8, 1.4)
  for (const x of [88, 104]) {
    fence(x - 4.6, 7.95, 5.8)
    fence(x + 4.6, 7.95, 5.8)
    for (const s of [-1, 1]) {
      post(x + 1.7 * s, 1.42, 7.95, 0.071, 2.84, sea)
      ball(x + 1.7 * s, 2.93, 7.95, 0.2, glow)
    }
  }
}
