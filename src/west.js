import { marketBlocks } from './marketBlocks.js'
import * as T from 'three'

export function west({
  animations,
  box,
  post,
  line,
  span,
  block,
  mat,
  steel,
  tile,
  dark,
  white,
  upper,
  ink,
  wood,
  cream,
  rust,
  red,
  glow,
  panel,
  label,
  add,
}) {
  let seed = 873
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const pi = Math.PI
  const silk = mat(0xa20825, { emissive: 0xff2311, emissiveIntensity: 1.5 }),
    ivory = mat(0xffebc3, { emissive: 0xffa541, emissiveIntensity: 2.4 }),
    blue = mat(0x18365b),
    jade = mat(0x0e7577),
    rose = mat(0xd85986),
    honey = mat(0xe2962a),
    purple = mat(0x53265e),
    gold = mat(0xffb94f, { metalness: 0.45, roughness: 0.3 }),
    glaze = mat(0xa01110, { roughness: 0.14 }),
    pool = mat(0x32c7d9, {
      roughness: 0.1,
      emissive: 0x087787,
      emissiveIntensity: 0.55,
    })
  const colors = [red, jade, blue, honey, purple, rose]
  const orb = new T.SphereGeometry(1, 10, 7)
  const oval = (x, y, z, w, h, d, m) => add(orb, m, x, y, z).scale.set(w, h, d)
  // A pleated paper shade with lacquered collars.
  const lamp = new T.LatheGeometry(
    Array.from(
      { length: 17 },
      (_, i) =>
        new T.Vector2(0.59 + 0.41 * Math.sin((pi * i) / 16) ** 0.63 - 0.055 * (i % 2), (i - 8) * 0.144),
    ),
    12,
  )
  function lantern(x, top, z, r, m) {
    add(lamp, m, x, top - 1.35 * r, z).scale.setScalar(r)
    for (const y of [0.12, 2.58]) post(x, top - y * r, z, r * 0.64, 0.26 * r, ink)
  }
  function column(x, z, h, r = 0.13) {
    post(x, h / 2, z, r, h, rust)
    post(x, 0.18, z, r * 1.35, 0.36, ink)
    post(x, h - 0.33, z, r * 1.12, 0.14, gold)
    block(x, z, r * 2.7, r * 2.7)
  }
  // Sagging light strands follow the same quadratic as the cable.
  function garland(x, z, X, Z, h, count, sag, r) {
    span([x, h, z], [X, h, Z], sag, 0.023)
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count
      lantern(x + (X - x) * t, h - 4 * t * (1 - t) * sag, z + (Z - z) * t, r, i % 3 === 1 ? ivory : silk)
    }
  }
  // Ribbed arcade, with an open clerestory down its spine.
  const axis = -4.5
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const a = (k * pi) / 14,
        b = ((k + 1) * pi) / 14
      const y = 4 + (3.7 * (Math.sin(a) + Math.sin(b))) / 2,
        z = axis + (s * 3.7 * (Math.cos(a) + Math.cos(b))) / 2
      box(-66, y, z, 31, 0.07, 0.84, k % 2 ? blue : jade).rotation.x = s * (pi / 2 - (a + b) / 2)
      for (let j = 0; j <= 6; j++) {
        const x = -81 + 5 * j
        line(
          [x, 4 + 3.59 * Math.sin(a), axis + s * 3.59 * Math.cos(a)],
          [x, 4 + 3.59 * Math.sin(b), axis + s * 3.59 * Math.cos(b)],
          0.087,
          wood,
        )
      }
    }
    for (let j = 0; j <= 6; j++) {
      const x = -81 + j * 5
      column(x, axis + s * 3.6, 4.25)
      line([x, 2.99, axis + s * 3.6], [x, 4.07, axis + s * 2.51], 0.083, wood)
      if (s === 1) {
        box(x, 4.1, axis, 0.17, 0.2, 8, red)
        garland(x, axis - 3.3, x, axis + 3.3, 4.03, 9, 0.57, 0.221)
      }
    }
    box(-66, 3.89, axis + s * 3.61, 31, 0.2, 0.21, wood)
    box(-66, 7.57, axis + s * 0.83, 31, 0.14, 0.21, ivory)
  }
  const gate = label('宵 市', '#161e36', '#ffdb90', 1.1, false)
  for (const s of [-1, 1]) {
    const x = -66 + s * 15
    box(x, 5.13, axis, 0.22, 1.89, 4.3, wood)
    panel(x + 0.12 * s, 5.13, axis, 4, 1.64, gate, (s * pi) / 2)
    for (const t of [-1, 1]) {
      box(x, 5.13, axis + t * 2.13, 0.32, 2.5, 0.16, gold)
      lantern(x, 5.39, axis + t * 2.8, 0.38, ivory)
      box(x, 5.43, axis + t * 2.8, 0.13, 0.1, 1.46, wood)
    }
  }

  const names = ['りんご飴', 'かき氷', '焼き鳥', '三色団子', '綿あめ', 'たこ焼き']
  const signs = names.map((n, i) =>
    label(n, ['#ad2126', '#006068', '#18244a', '#9b4813', '#59174d', '#a6214d'][i], '#fff3bc', 0.82, false),
  )
  function stall(x, z, s, i) {
    const m = colors[i]
    const Z = (d) => z + s * d
    // Counters, corner posts and the rear cabinet leave the side doorways open.
    for (const t of [-1, 1]) {
      box(x, 0.46, Z(t * 0.99), 4.2, 0.92, 0.64, t === 1 ? m : wood)
      box(x, 0.955, Z(t * 0.99), 4.32, 0.07, 0.74, wood)
      block(x, Z(t * 0.99), 4.32, 0.74)
      for (const u of [-2, 2]) box(x + u, 1.37, Z(t * 1.2), 0.09, 2.74, 0.09, wood)
      box(x, 2.84, Z(t * 0.8), 4.64, 0.083, 1.73, m).rotation.x = s * t * 0.34
      box(x, 2.47, Z(t * 1.57), 4.64, 0.24, 0.064, m)
      box(x, 2.36, Z(t * 1.57), 4.64, 0.048, 0.071, cream)
      lantern(x + t * 1.83, 2.49, Z(1.51), 0.21, i % 2 ? silk : ivory)
    }
    box(x, 1.65, Z(-1.27), 4, 1.86, 0.064, m)
    box(x, 1.48, Z(-1), 3.96, 0.067, 0.5, wood)
    for (let k = 0; k < 9; k++) {
      const u = x - 1.72 + k * 0.42
      const height = 0.22 + rand() * 0.2
      post(u, 1.51 + height / 2, Z(-1), 0.11, height, k % 2 ? cream : jade)
      post(u, 1.55 + height, Z(-1), 0.055, 0.08, k % 2 ? red : gold)
    }
    box(x, 2.27, Z(1.57), 2.82, 0.73, 0.06, wood)
    panel(x, 2.27, Z(1.61), 2.74, 0.66, signs[i], s > 0 ? 0 : pi)
    box(x, 2.45, z, 3.2, 0.064, 0.092, glow)
    for (let k = -3; k <= 3; k++) box(x + k * 0.52, 0.44, Z(1.32), 0.48, 0.78, 0.038, k % 2 ? wood : m)
    box(x, 1.02, Z(1), 3, 0.06, 0.56, i % 2 ? steel : ink)
    for (let k = 0; k < 9; k++) {
      const u = x + (k - 4) * 0.316
      if (i === 0 || i === 4) {
        post(u, 1.27, Z(1), 0.015, 0.46, cream, 6)
        oval(
          u,
          1.46 + rand() * 0.08,
          Z(1),
          0.135,
          i === 0 ? 0.13 : 0.21,
          0.135,
          i === 0 ? glaze : k % 2 ? cream : rose,
        )
      } else if (i === 1) {
        post(u, 1.16, Z(1), 0.096, 0.22, k % 2 ? red : blue)
        oval(u, 1.26, Z(1), 0.12, 0.15, 0.12, [pool, rose, honey][k % 3])
      } else if (i === 5) {
        for (let j = -1; j <= 1; j++) oval(u, 1.07, Z(1 + j * 0.163), 0.083, 0.073, 0.083, honey)
      } else {
        line([u, 1.11, Z(0.75)], [u, 1.11, Z(1.37)], 0.012, cream)
        for (let j = 0; j < 3; j++)
          oval(
            u,
            1.11,
            Z(0.84 + j * 0.144),
            0.078,
            0.076,
            0.076,
            i === 3 ? [jade, cream, rose][j] : j % 2 ? honey : rust,
          )
      }
    }
  }
  for (const s of [-1, 1]) {
    const xs = [-53.5, -58.5, -63.5, -68.5, -73.5, -78.5, -95, -102, -110, -118, -126]
    xs.forEach((x, i) => stall(x, axis - s * (i < 6 ? 5.23 : 5.9 + rand()), s, (i + (s > 0 ? 0 : 3)) % 6))
  }
  for (const x of [-92, -106, -121, -131]) {
    for (const s of [-1, 1]) column(x, axis + s * 4, 5)
    garland(x, axis - 4, x, axis + 4, 4.87, 11, 1.05, 0.23)
  }

  // Moonlit taiko stage. The drums face the alley; studded hoops project
  // beyond curved wooden shells on trestles of three different heights.
  const moon = ivory.clone()
  const skin = cream.clone()
  const eclipse = new T.Color(0x31090a)
  let darken = 0
  animations.push((time, story, dt) => {
    if (darken === Number(story.taken[1])) return
    darken = T.MathUtils.clamp(darken + dt * (story.taken[1] ? 0.68 : -1), 0, 1)
    moon.emissive.setHex(0xff0d02)
    moon.emissiveIntensity = 1.45 + Math.sin(time * 15) * (1 - darken)
    if (!darken) {
      moon.emissive.copy(ivory.emissive)
      moon.emissiveIntensity = 2.4
    }
    skin.color.lerpColors(cream.color, eclipse, darken)
    ivory.emissiveIntensity = 2.4 * (1 - darken)
    silk.emissiveIntensity = 1.5 * (1 - darken)
    ivory.color.setHex(0xffebc3).lerp(eclipse, darken)
  })
  const sx = -105
  box(sx, 0.58, 22, 14, 1.16, 7, wood)
  block(sx, 22, 14, 7)
  for (let j = 0; j < 28; j++) box(sx - 6.75 + 0.5 * j, 0.57, 18.48, 0.49, 1.13, 0.06, j % 2 ? red : cream)
  for (let j = 0; j < 35; j++) box(sx - 6.8 + 0.4 * j, 1.17, 22, 0.394, 0.04, 7.04, honey)
  box(sx, 3.97, 25, 13.6, 5.74, 0.2, blue)
  const disc = (x, y, z, r, d, m) => {
    post(x, y, z, r, d, m, 40).rotation.x = pi / 2
  }
  disc(sx, 4.42, 24.84, 2.12, 0.08, moon)
  for (let j = 0; j < 14; j++) {
    const x = sx + (j % 2 ? -1 : 1) * (1.18 + rand() * 4.2)
    box(x, 2.8 + rand() * 2.62, 24.7 - j * 0.01, 1.5 + rand() * 2.5, 0.08 + rand() * 0.13, 0.08, gold)
  }
  for (const side of [-1, 1]) {
    const x = sx + side * 6.63
    for (const z of [18.91, 24.96]) {
      box(x, 4, z, 0.36, 5.68, 0.36, rust)
      box(x, 6.61, z, 1.22, 0.24, 1.24, gold)
      box(x, 6.33, z, 0.78, 0.32, 0.78, wood)
    }
    box(sx, 7.55, 22 + side * 2.02, 15.84, 0.32, 4.28, ink).rotation.x = side * 0.31
    box(sx, 6.84, 22 + side * 4.04, 16, 0.24, 0.35, gold)
    box(x, 6.42, 22, 0.23, 0.31, 7.7, wood)
    for (let k = 0; k < 6; k++) box(x, 4, 19.62 + k * 0.91, 0.13, 5.61, 0.88, k % 2 ? purple : blue)
    for (let j = 0; j < 4; j++) lantern(x, 6.25 - j * 1.22, 18.56, 0.42, j % 2 ? silk : ivory)
  }
  box(sx, 8.2, 22, 16, 0.36, 0.37, wood)
  garland(sx - 6.6, 18.17, sx + 6.6, 18.17, 6.73, 17, 0.48, 0.26)
  for (let j = -2; j <= 2; j++) {
    const x = sx + 2.39 * j,
      r = [1.13, 0.79, 0.56][Math.abs(j)],
      y = 1.64 + r
    const z = 21.6 - Math.abs(j) * 0.76
    oval(x, y, z, r, r, 1.27 * r, glaze)
    for (const s of [-1, 1]) {
      line([x + s * r * 0.81, 1.18, z - 0.45 * r], [x - s * r * 0.88, y - 0.31 * r, z - 0.45 * r], 0.075, ink)
      line([x + s * r * 0.81, 1.18, z + 0.45 * r], [x - s * r * 0.88, y - 0.31 * r, z + 0.45 * r], 0.075, ink)
      disc(x, y, z + s * r * 0.79, r * 0.88, 0.124, ink)
      disc(x, y, z + s * r * 0.83, r * 0.8, 0.129, skin)
    }
    for (let k = 0; k < 20; k++) {
      const a = (pi * k) / 10
      oval(
        x + r * 0.84 * Math.cos(a),
        y + r * 0.84 * Math.sin(a),
        z - r * 0.79 - 0.064,
        0.029,
        0.029,
        0.029,
        gold,
      )
    }
  }
  function bench(x, z, w) {
    box(x, 0.45, z, w, 0.093, 0.49, wood)
    box(x, 0.51, z, w * 0.96, 0.045, 0.48, red)
    for (const t of [-1, 1]) box(x + t * w * 0.39, 0.21, z, 0.18, 0.42, 0.44, ink)
    block(x, z, w, 0.49)
  }
  for (const z of [8, 11, 14]) for (const x of [-111, -107, -103, -99]) bench(x, z, 3.25)
  // Folded-paper parasols mark small seating islands.
  const fabric = colors.map((m) => {
    const both = m.clone()
    both.side = T.DoubleSide
    return both
  })
  const canopy = new T.CylinderGeometry(0.34, 2.5, 0.86, 20, 1, true)
  const peak = new T.ConeGeometry(0.41, 0.26, 20)
  function tea(x, z, m) {
    post(x, 1.79, z, 0.055, 3.58, wood)
    add(canopy, m, x, 2.89, z)
    add(peak, ink, x, 3.42, z)
    for (let k = 0; k < 20; k++) {
      const a = (k * pi) / 10,
        u = Math.cos(a),
        v = Math.sin(a)
      line([x + 0.34 * u, 3.32, z + 0.34 * v], [x + 2.53 * u, 2.43, z + 2.53 * v], 0.018, cream)
      if (k % 2 === 0) line([x, 2.41, z], [x + 1.36 * u, 2.91, z + 1.36 * v], 0.018, wood)
    }
    box(x, 0.75, z, 2.56, 0.1, 0.94, wood)
    block(x, z, 2.56, 0.94)
    for (const t of [-1, 1]) {
      box(x + t * 0.97, 0.36, z, 0.16, 0.72, 0.73, wood)
      bench(x, z + t * 1.16, 2.38)
      post(x + 0.67 * t, 0.882, z + 0.18 * t, 0.066, 0.164, cream)
      lantern(x + t * 1.56, 2.82, z, 0.214, ivory)
    }
  }
  for (const [x, z, i] of [
    [-56, 9, 2],
    [-67, 12, 0],
    [-76.4, 8, 4],
    [-56, 21, 0],
    [-74, 23, 1],
    [-121, 10, 1],
    [-126, 22, 0],
    [-116, -20, 2],
    [-125, -23, 0],
    [-57, -22, 5],
    [-80, -21, 1],
  ])
    tea(x, z, fabric[i])

  const games = [
    label('金魚すくい', '#192859', '#fbe1a0', 0.85, false),
    label('ヨーヨー釣り', '#b71b3d', '#ffeac4', 0.78, false),
  ]
  function booth(x, z, i) {
    const m = i ? rose : blue
    box(x, 0.32, z, 6, 0.64, 2.05, m)
    block(x, z, 6, 2.05)
    box(x, 0.65, z, 5.79, 0.042, 1.84, pool)
    for (const t of [-1, 1]) {
      box(x, 0.665, z + 0.97 * t, 6, 0.14, 0.117, cream)
      box(x + t * 2.94, 0.665, z, 0.12, 0.14, 1.93, cream)
      box(x + t * 2.87, 1.68, z - 0.86, 0.13, 3.32, 0.13, wood)
      lantern(x + t * 2.57, 3.32, z - 0.84, 0.24, ivory)
    }
    box(x, 3.39, z - 0.85, 6.54, 0.15, 0.35, wood)
    box(x, 2.86, z - 0.86, 4.25, 1, 0.065, m)
    for (const t of [-1, 1]) panel(x, 2.86, z - 0.86 + t * 0.04, 4.17, 0.94, games[i], t === 1 ? 0 : pi)
    for (let k = 0; k < 36; k++) {
      const u = x + ((k % 12) - 5.5) * 0.45 + rand() * 0.11,
        v = z + (Math.floor(k / 12) - 1) * 0.47 + rand() * 0.12
      if (i) {
        oval(u, 0.8, v, 0.17, 0.194, 0.17, colors[k % 6])
        post(u, 1.01, v, 0.023, 0.076, cream, 6)
        post(u, 0.796, v, 0.173, 0.017, cream)
      } else {
        const a = rand() * pi * 2
        add(orb, k % 3 ? red : honey, u, 0.68, v, a).scale.set(0.11, 0.037, 0.047)
        const tail = post(u - 0.13 * Math.cos(a), 0.68, v + 0.13 * Math.sin(a), 0.069, 0.012, red, 3)
        tail.rotation.y = a - pi / 2
        oval(u + 0.055 * Math.cos(a), 0.713, v - 0.055 * Math.sin(a), 0.013, 0.012, 0.013, ink)
      }
    }
  }
  booth(-68, -21, 0)
  booth(-97, -23, 1)
  booth(-107, -23, 0)
  // Tiers of paper lanterns on timber frames at the perimeter.
  for (const [x, z] of [
    [-68, -27],
    [-102, -27],
    [-65, 26],
    [-119, 27],
  ]) {
    for (const t of [-1, 1]) {
      column(x + t * 5, z, 5.4)
      box(x + 5 * t, 0.1, z, 0.43, 0.2, 1.5, wood)
      block(x + 5 * t, z, 0.43, 1.5)
    }
    for (let j = 0; j < 3; j++) {
      const y = 5.23 - j * 1.17
      box(x, y, z, 10.63, 0.115, 0.14, wood)
      for (let k = -5; k <= 5; k++) lantern(x + k * 0.86, y, z, 0.385, (j + k) % 3 ? ivory : silk)
    }
  }
  marketBlocks({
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
  })
}
