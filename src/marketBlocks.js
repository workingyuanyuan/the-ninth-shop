// Frontages are measured along the street, with positive depth toward the customer.
export function marketBlocks({
  box,
  post,
  line,
  span,
  panel,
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
  upper,
  blue,
  jade,
  honey,
  ivory,
  lantern,
}) {
  const glass = mat(0x263848, { metalness: 0.38, roughness: 0.23 })
  const paper = mat(0xedd5a6, { emissive: 0xffac5b, emissiveIntensity: 0.59 })
  const half = Math.PI / 2
  function house(x, z, side, i, floors) {
    const yaw = side * half,
      h = 3.25 + floors * 2.85
    const pos = (u, y, v) => [x + (side ? side * v : u), y, z + (side ? -side * u : v)]
    const part = (u, y, v, w, t, d, m) => box(...pos(u, y, v), w, t, d, m, yaw)
    const face = (u, y, v, w, t, m, angle = 0) => panel(...pos(u, y, v), w, t, m, yaw + angle)
    const wall = [tile, wood, white, dark, white, rust][i % 6],
      trim = [jade, wood, red, blue, honey, ink][i % 6]
    const width = 5.94,
      depth = 4
    block(x, z, side ? depth : width, side ? width : depth)
    part(0, h / 2, 0, width, h, depth, wall)
    part(0, 0.18, 0, 5.97, 0.36, 4.03, dark)
    part(0, h, 0, 6, 0.19, 4.48, ink)
    part(0, 3.15, 0, 5.98, 0.23, 4.17, steel)
    for (let k = 0; k < floors; k++) {
      const b = 3.23 + k * 2.85
      face(0, b + 1.36, -2.025, 5.84, 2.69, upper[(i + k) % 6], Math.PI)
      for (const t of [-1, 1]) {
        face(t * 2.982, b + 1.36, 0, 3.91, 2.69, upper[(i + k + 1) % 6], t * half)
        const u = t * 1.23
        part(u, b + 1.34, 2.04, 2.23, 1.79, 0.12, ink)
        part(u, b + 1.34, 2.12, 2.05, 1.62, 0.05, (i * 7 + k + t) % 4 === 0 ? paper : glass)
        part(u, b + 1.34, 2.16, 0.055, 1.7, 0.04, steel)
        part(u, b + 1.83, 2.16, 2.11, 0.045, 0.04, steel)
      }
      if ((i + k) % 3 !== 0 && i !== 13) {
        part(0, b + 0.14, 2.45, 5.38, 0.19, 1.01, dark)
        part(0, b + 0.56, 2.89, 5.32, 0.69, 0.09, wall)
        for (const t of [-1, 1]) part(t * 2.62, b + 0.7, 2.45, 0.08, 1, 0.92, steel)
        part(0, b + 1.21, 2.9, 5.35, 0.067, 0.07, steel)
        for (let a = -2; a <= 2; a++) part(a, b + 1.04, 2.9, 0.044, 0.34, 0.044, ink)
        if ((i + k) % 4 === 1) {
          part(0, b + 1.98, 2.61, 5.27, 0.037, 0.04, steel)
          for (const t of [-1, 1]) part(t * 2.6, b + 1.96, 2.33, 0.067, 0.09, 0.64, steel)
          for (let a = 0; a < 4; a++)
            part(a * 0.67 - 1.68, b + 1.65, 2.61, 0.58, 0.71 + a * 0.037, 0.05, [white, blue, cream, trim][a])
        }
      } else part(0, b + 2.32, 2.17, 5.15, 0.11, 0.43, steel)
    }
    // Piped service side, with outdoor condenser and an inset kitchen window.
    post(...pos(2.66, h / 2, -2.1), 0.076, h, steel)
    part(-1.3, 1.91, -2.06, 2.12, 0.77, 0.13, ink)
    for (const t of [-1, 1]) part(-1.3 + t * 0.49, 1.91, -2.15, 0.934, 0.62, 0.055, i % 3 ? glass : paper)
    const [ax, , az] = pos(1.19, 0, -2.21)
    block(ax, az, side ? 0.42 : 1.04, side ? 1.04 : 0.42)
    part(1.19, 1.86, -2.19, 1.03, 0.71, 0.4, tile)
    for (let a = 0; a < 8; a++) part(1.29, 1.6 + 0.071 * a, -2.4, 0.69, 0.034, 0.034, dark)
    part(0.96, 1.49, -2.08, 0.06, 2.98, 0.11, steel)
    for (const t of [-1, 1]) {
      if (t !== (side || 1) && ![3, 6, 9, 12, 15].includes(i)) continue
      if (t === (side || 1) && ![0, 4, 7, 10, 13].includes(i)) continue
      part(2.99 * t, 1.67, 0, 0.08, 1.08, 2.64, ink)
      for (const j of [-1, 0, 1]) part(3.043 * t, 1.67, j * 0.84, 0.05, 0.93, 0.77, i % 3 ? glass : paper)
      part(3.09 * t, 2.34, 0, 0.29, 0.1, 2.83, steel)
    }
    // Sliding shop doors, a separate residential entry and the evening shutter.
    part(2.04, 1.19, 2.038, 1.21, 2.38, 0.09, ink)
    part(2.04, 1.2, 2.094, 1.05, 2.22, 0.05, wood)
    part(2.04, 1.78, 2.13, 0.73, 0.54, 0.05, glass)
    part(1.68, 1, 2.17, 0.05, 0.32, 0.07, steel)
    part(2.04, 2.54, 2.13, 0.56, 0.13, 0.19, ivory)
    part(-0.7, 1.26, 2.04, 4.07, 2.52, 0.1, ink)
    if (i % 3 === 0) {
      part(-0.7, 1.23, 2.1, 3.84, 2.37, 0.07, dark)
      for (let j = 0; j < 19; j++) part(-0.7, 0.09 + j * 0.124, 2.15, 3.81, 0.028, 0.044, steel)
      part(-0.7, 0.76, 2.2, 0.43, 0.08, 0.09, ink)
    } else {
      for (let j = 0; j < 4; j++) {
        const u = -2.14 + j * 0.96
        part(u, 1.36, 2.1, 0.89, 1.89, 0.055, i % 2 ? paper : glass)
        part(u, 1.38, 2.16, 0.033, 1.92, 0.06, wood)
        part(u, 0.34, 2.13, 0.91, 0.61, 0.1, wood)
      }
      for (const y of [0.91, 1.8]) part(-0.7, y, 2.17, 3.92, 0.052, 0.054, wood)
      for (let a = -2; a <= 2; a++) part(-0.7 + a * 0.76, 2.14, 2.37, 0.736, 0.65, 0.062, trim)
      lantern(...pos(-2.65, 2.59, 2.62), 0.232, ivory)
    }
    for (let a = -3; a <= 3; a++) {
      const cloth = a % 2 || i % 2 ? trim : cream
      part(-0.7 + a * 0.641, 2.74, 2.5, 0.64, 0.102, 1.15, cloth).rotateX(0.25)
      part(-0.7 + a * 0.641, 2.51, 3.03, 0.64, 0.21, 0.061, cloth)
    }
    part(0, 0.016, 2.5, 5.96, 0.032, 0.97, tile)
    if (i === 13) {
      part(0, 4.86, 2.59, 0.25, 0.27, 1.01, steel)
      // Steam rising over a bath, inlaid into the projecting roundel.
      const disc = (x, r, d, m) => (post(x, 4.86, 9, r, d, m, 32).rotation.z = half)
      disc(-128.93, 1.02, 0.19, blue)
      disc(-128.81, 0.94, 0.075, ivory)
      disc(-128.75, 0.87, 0.06, blue)
      for (const t of [-1, 0, 1]) {
        const point = (j) => [-128.69, 4.68 + j * 0.11, 9 + 0.32 * t + Math.sin(j) * 0.052]
        for (let j = 0; j < 7; j++) line(point(j), point(j + 1), 0.046, ivory)
      }
      const arc = (j) => [
        -128.69,
        4.55 - 0.23 * Math.sin((Math.PI * j) / 10),
        9 + 0.61 * Math.cos((Math.PI * j) / 10),
      ]
      for (let j = 0; j < 10; j++) line(arc(j), arc(j + 1), 0.047, ivory)
    } else if (i % 2) {
      part(1, h + 0.61, -0.45, 2.2, 1.13, 2.17, wall)
      part(1, h + 1.2, -0.45, 2.37, 0.13, 2.34, dark)
      post(...pos(1.4, h + 2, -0.3), 0.04, 2.8, steel)
      for (let j = 0; j < 4; j++) part(1.4, h + 2.8 + j * 0.16, -0.3, 1.35 - 0.18 * j, 0.035, 0.045, steel)
    }
  }
  // Narrow lane leading out to the bus road.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      house(
        -87 - side * 5.15,
        8 + j * 6,
        side,
        (side > 0 ? 4 : 7) + j,
        [2, 1, 3, 1, 2, 1][j + (side > 0 ? 0 : 3)],
      )
    box(-87 + 2 * side, 0.012, 14, 0.15, 0.024, 18, steel)
  }
  for (let j = 0; j < 18; j++) box(-87, 0.009, 5.5 + j, 1.12, 0.018, 0.979, dark)
  for (const z of [6, 12, 18, 22]) {
    span([-90.16, 5.73, z], [-83.84, 5.73, z], 0.75, 0.025)
    lantern(-87, 4.98, z, 0.3, ivory)
  }
  for (let j = 0; j < 4; j++) house(-54 - j * 6, -15.8, 0, j, [1, 2, 1, 3][j])
  for (let j = 0; j < 3; j++) {
    house(-96 - j * 6, -16.65, 0, j + 10, [1, 2, 2][j])
    house(-132, 9 + j * 6, 1, j + 13, [2, 1, 1][j])
  }
  // Feeder cables and striped pole guards along the service road.
  const poles = [-128, -112, -93, -76, -59, -48]
  for (const [i, x] of poles.entries()) {
    const z = -28.84
    post(x, 4.69, z, 0.132, 9.38, dark)
    block(x, z, 0.32, 0.32)
    for (let j = 0; j < 7; j++) post(x, 0.48 + j * 0.149, z, 0.157, 0.15, j % 2 ? ink : honey)
    box(x, 8.69, z, 0.116, 0.16, 2.15, steel)
    post(x + 0.34, 7.74, z, 0.274, 0.93, steel)
    box(x + 0.23, 7.24, z, 0.79, 0.094, 0.44, ink)
    for (const off of [-0.93, 0, 0.93]) {
      post(x, 8.88, z + off, 0.076, 0.26, cream)
      if (i) span([poles[i - 1], 9, z + off], [x, 9, z + off], 0.56, 0.021)
    }
    if (i) span([poles[i - 1], 6.59, z], [x, 6.59, z], 0.63, 0.045)
  }
  for (const z of [-26.15, -29.68]) {
    box(-91, 0.007, z, 84, 0.014, 0.088, tile)
    for (let x = -130; x < -49; x += 10) {
      box(x, 0.012, z, 0.77, 0.023, 0.37, ink)
      for (let j = -4; j <= 4; j++) box(x + 0.08 * j, 0.025, z, 0.044, 0.013, 0.34, steel)
    }
  }
  // Bathhouse stack, steel reinforcement bands and a service ladder.
  post(-133, 11.28, 9, 0.68, 10.5, tile)
  for (let j = 0; j < 8; j++) post(-133, 6.44 + j * 1.32, 9, 0.709, 0.1, steel)
  post(-133, 16.38, 9, 0.76, 0.37, rust)
  post(-133, 16.61, 9, 0.8, 0.09, ink)
  for (const s of [-1, 1]) post(-132.26, 11.31, 9 + s * 0.23, 0.032, 10.5, steel)
  for (let j = 0; j < 30; j++) box(-132.25, 6.31 + j * 0.34, 9, 0.047, 0.045, 0.5, steel)
}
