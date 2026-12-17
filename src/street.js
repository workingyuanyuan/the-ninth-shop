import { asset } from './assets'
import { trees } from './garden'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ac, bike, cone, vending, plant } from './props'
import { cafe } from './cafe'
const pi = Math.PI,
  vec = (...a) => new T.Vector3(...a)
export async function street(scene, block) {
  let state = 225
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const [shops, facade, plaster] = await Promise.all(
    ['shops', 'facade', 'plaster'].map(async (n) => {
      const t = await new T.TextureLoader().loadAsync(asset(n + '.webp'))
      t.colorSpace = T.SRGBColorSpace
      t.anisotropy = 8
      return t
    }),
  )
  const mat = (color, options = {}) => new T.MeshStandardMaterial({ color, ...options })
  const steel = mat(0x6a645e, { metalness: 0.57, roughness: 0.45 }),
    ink = mat(0x242124),
    wood = mat(0x583829),
    cream = mat(0xefe4cd),
    rust = mat(0x903b1d),
    wire = mat(0x19171b),
    tile = mat(0xc1bdac, { map: plaster }),
    dark = mat(0x686769, { map: plaster }),
    white = mat(0xffffff, { map: plaster }),
    red = mat(0xc3361a)
  const glow = mat(0xfff5cf, { emissive: 0xffbe74, emissiveIntensity: 5 })
  const cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry()
  function add(g, m, x, y, z, yaw = 0, parent = scene) {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    o.rotation.y = yaw
    o.castShadow = o.receiveShadow = true
    parent.add(o)
    return o
  }
  function box(x, y, z, w, h, d, m, yaw, parent) {
    const o = add(cube, m, x, y, z, yaw, parent)
    o.scale.set(w, h, d)
    return o
  }
  function post(x, y, z, r, h, m, n = 12) {
    return add(new T.CylinderGeometry(r * 0.97, r, h, n), m, x, y, z)
  }
  function line(a, b, r, m = wire, n = 6) {
    const p = vec(...a),
      q = vec(...b),
      c = p.clone().lerp(q, 0.5)
    post(...c, r, p.distanceTo(q), m, n).quaternion.setFromUnitVectors(vec(0, 1, 0), q.sub(p).normalize())
  }
  function span(a, b, sag, r) {
    const c = vec(...a).lerp(vec(...b), 0.5)
    c.y -= 2 * sag
    add(new T.TubeGeometry(new T.QuadraticBezierCurve3(vec(...a), c, vec(...b)), 16, r, 5), wire, 0, 0, 0)
  }
  function label(text, bg, fg, lit = 0, vertical = true) {
    const c = document.createElement('canvas'),
      ctx = c.getContext('2d')
    c.width = vertical ? 192 : 768
    c.height = vertical ? 768 : 192
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.lineWidth = 5
    ctx.strokeStyle = fg
    ctx.strokeRect(11, 11, c.width - 22, c.height - 22)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = fg
    ctx.font = 'bold 136px "Noto Serif CJK JP",serif'
    if (vertical)
      [...text].forEach((v, i) =>
        ctx.fillText(v, 96, 390 + (i - (text.length - 1) / 2) * Math.min(162, 665 / text.length), 155),
      )
    else ctx.fillText(text, 384, 100, 680)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    return mat(0xffffff, { map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: lit })
  }
  function panel(x, y, z, w, h, m, yaw = 0) {
    const o = add(plane, m, x, y, z, yaw)
    o.scale.set(w, h, 1)
    o.castShadow = false
    return o
  }
  function atlas(map, id, rows) {
    const t = map.clone()
    t.repeat.set(0.49, 0.966 / rows)
    t.offset.set((id % 2) * 0.5 + 0.005, 1 - (1 + (id >> 1) - 0.017) / rows)
    t.needsUpdate = true
    return mat(0xffffff, {
      map: t,
      emissiveMap: t,
      emissive: 0xffffff,
      emissiveIntensity: rows === 4 ? 0.24 : 0.065,
      roughness: 0.7,
    })
  }
  const store = Array.from({ length: 8 }, (_, i) => atlas(shops, i, 4)),
    upper = store.slice(0, 6).map((_, i) => atlas(facade, i, 3))
  const signs = [
    '居酒屋',
    'コイン洗濯',
    '中華そば',
    'たばこ',
    '松風書店',
    '理髪店',
    'やきとり',
    '青果市場',
    '喫茶夕凪',
  ].map((t, i) =>
    label(
      t,
      ['#851c0e', '#145868', '#f8d8a3', '#cb442a', '#f6e3c0', '#155476', '#aa2013', '#165041', '#381e13'][i],
      [2, 4].includes(i) ? '#44160d' : '#ffead0',
      i === 3 ? 0.13 : 1.4,
    ),
  )
  const shades = [rust, steel, red, dark, wood, steel, rust, mat(0x294a40)]
  function building(side, z, w, id, style, stories) {
    const yaw = (-side * pi) / 2,
      base = id === 8 ? 3.65 : 3.35,
      depth = id === 8 ? 7 : 8
    const x = (side > 0 && z < 0 ? 10.6 : 4) * side,
      X = (b) => x - side * b
    if (id !== 8) {
      block(X(-4), z, 8, w)
      box(X(-4.025), base / 2, z, 7.95, base, w, tile)
      panel(X(-0.042), base / 2, z, w, base, store[id], yaw)
      for (const s of [-1, 1])
        box(x, 1.65, z + s * (w / 2 - 0.092), 0.21, 3.3, 0.17, style % 2 ? steel : wood)
      if (id !== 3) {
        const aw = box(X(0.48), 3.06, z, 1.16, 0.085, w - 0.14, shades[id])
        aw.rotation.z = side * 0.28
        box(X(1.03), 2.82, z, 0.075, 0.2, w - 0.14, shades[id])
        for (let j = -w / 2 + 0.3; j < w / 2; j += 1.5)
          line([X(0.04), 2.48, z + j], [X(0.94), 2.89, z + j], 0.019, steel)
        for (let j = -1; j < 2; j++) box(X(0.38), 2.95, z + j * 1.75, 0.09, 0.04, 1.4, glow)
      }
      box(X(0.115), 0.06, z, 0.46, 0.12, w - 0.2, dark)
    }
    for (let k = 0; k < stories; k++) {
      const y = base + k * 5.8
      box(X(-depth / 2), y + 2.9, z, depth, 5.8, w, style === 2 ? dark : tile)
      panel(X(0.012), y + 2.9, z, w, 5.81, upper[style], yaw)
      for (const s of [-1, 1])
        panel(
          X(-depth / 2),
          y + 2.9,
          z + s * (w / 2 + 0.01),
          depth,
          5.8,
          upper[(style + 1) % 6],
          s === 1 ? 0 : pi,
        )
      for (let f = 0; f < 2; f++) {
        const by = y + f * 2.9
        if ((style + f) % 3 === 0) {
          box(X(0.39), by + 0.12, z, 0.83, 0.16, w - 0.35, dark)
          for (let j = 0; j <= 2; j++) box(X(0.79), by + 0.25 + j * 0.48, z, 0.045, 0.044, w - 0.41, steel)
          for (let j = -w / 2 + 0.22; j < w / 2 - 0.2; j += 0.155)
            box(X(0.79), by + 0.72, z + j, 0.026, 0.98, 0.023, steel)
          for (const s of [-1, 1]) box(X(0.38), by + 0.69, z + s * (w / 2 - 0.21), 0.82, 1.12, 0.075, tile)
        }
        if (k === 0 && random() < 0.6) ac(scene, X(0.29), by + 0.31, z + w * 0.29, yaw)
      }
    }
    const top = base + stories * 5.8
    for (const y of [base, top]) box(X(-depth / 2 + 0.11), y, z, depth + 0.41, 0.21, w + 0.08, dark)
    post(X(0.12), top / 2, z - w * 0.47, 0.072, top, steel)
    for (let y = 1; y < top; y += 1.36) post(X(0.12), y, z - w * 0.47, 0.09, 0.075, ink)
    box(X(-2), top + 0.62, z, 2, 1.24, 2.9, tile)
    if (random() < 0.72) {
      post(X(-1.42), top + 1.5, z, 0.03, 3, steel)
      line([X(-2.5), top + 2.85, z], [X(-0.32), top + 2.85, z], 0.02)
      for (let j = 0; j < 9; j++)
        line([X(-2.5 + j * 0.24), top + 2.85, z - 0.42], [X(-2.5 + j * 0.24), top + 2.85, z + 0.42], 0.016)
    }
    const sz = z + side * (w * 0.5 - 0.79)
    box(X(0.65), 4.17, sz, 0.72, 2.42, 0.22, ink)
    for (const s of [-1, 1]) panel(X(0.65), 4.17, sz + s * 0.113, 0.672, 2.33, signs[id], s === 1 ? 0 : pi)
    for (let j = 0; j < 2; j++) box(X(0.24), 3.45 + j * 1.55, sz, 0.54, 0.073, 0.07, steel)
  }
  cafe(scene, block)
  ;[2, 5, 7, 0, 4, 1, 6, 3].forEach((id, i) =>
    building(-1, 21.25 - i * 7.5, 7.5, id, [3, 1, 4, 5, 0, 2, 3, 4][i], [2, 1, 1, 1, 2, 1, 2, 1][i]),
  )
  ;[
    [20, 8, 3, 1, 2],
    [12, 8, 6, 2, 1],
    [4, 8, 8, 0, 1],
    [-11, 8, 1, 4, 2],
    [-19, 8, 2, 5, 1],
    [-27, 8, 5, 3, 2],
  ].forEach((a) => building(1, ...a))
  // End of the cross street, and the rear of the block
  for (let j = -1; j <= 1; j++) {
    box(j * 8, 5.2, 25, 8, 10.4, 4, tile)
    panel(j * 8, 1.7, 22.98, 8, 3.4, store[j + 2], pi)
    panel(j * 8, 6.9, 22.97, 8, 7, upper[j + 2], pi)
  }
  block(0, 23, 10, 1)
  for (let j = -1; j <= 1; j++) {
    box(18, 5, -3 + j * 8, 5, 10, 8, dark)
    panel(15.49, 1.7, -3 + j * 8, 8, 3.4, store[6 + j], -pi / 2)
    panel(15.49, 6.7, -3 + j * 8, 8, 6.6, upper[2 + j], -pi / 2)
  }
  block(15.5, -3, 1, 26)
  box(13.25, 1.35, 0.12, 4.55, 2.7, 0.25, dark)
  block(13.25, 0.12, 4.55, 0.25)
  box(13.25, 1.4, -0.013, 4.31, 2.48, 0.052, steel)
  panel(13.25, 1.45, -0.05, 4.3, 2.5, store[3], pi)
  // Pocket garden opens a corridor of sunlight to the cafe.
  for (let i = 0; i < 21; i++) {
    box(4.16, 0.34, -7.5 - i, 0.36, 0.68, 0.99, tile)
    box(4.16, 0.7, -7.5 - i, 0.41, 0.085, 0.999, dark)
    if (!(i % 2)) post(4.14, 0.94, -7.1 - i, 0.034, 0.5, steel)
  }
  box(4.14, 1.18, -17.5, 0.07, 0.06, 21, steel)
  box(7.5, 0.19, -17.5, 6.5, 0.38, 21, dark)
  box(7.5, 0.5, -7.12, 6.6, 0.63, 0.24, tile)
  box(7.5, 0.84, -7.12, 6.65, 0.06, 0.29, dark)
  block(7.5, -17.5, 7, 21)
  for (let i = 0; i < 16; i++)
    plant(scene, 4.5 + random() * 5.7, 0.39, -7.55 - random() * 0.6, random() * 6, i + 45)
  for (let i = 0; i < 20; i++)
    plant(scene, 4.65 + random() * 0.65, 0.39, -8.35 - i * 0.9, random() * 6, i + 18)
  trees(scene, line, random)
  // sidewalk paving, rain channels and grates
  for (const s of [-1, 1]) {
    for (let j = -30; j < 23; j++) {
      if (s > 0 && j >= -7 && j < 0) continue
      box(s * 3.47, 0.008, j + 0.5, 1.06, 0.045, 0.993, tile)
      box(s * 2.8, 0.005, j + 0.5, 0.25, 0.02, 0.983, dark)
      if (j % 4 === 0) {
        box(s * 2.8, 0.018, j + 0.5, 0.225, 0.01, 0.55, ink)
        for (let i = 0; i < 16; i++) box(s * 2.8, 0.028, j + 0.24 + i * 0.034, 0.23, 0.012, 0.015, steel)
      }
    }
  }
  const pots = [
    [-1, 15],
    [-1, 10.8],
    [-1, 8.18],
    [-1, 2],
    [-1, -4],
    [-1, -18],
    [1, 8.58],
    [1, 14.65],
    [1, 0.65],
    [1, -14.3],
    [1, -22],
  ]
  for (const [s, z] of pots)
    for (let i = 0; i < 3; i++) {
      const x = s * (3.47 - random() * 0.32),
        Z = z + i * 0.44
      plant(scene, x, 0.03, Z, random() * 6, Math.floor(random() * 1000))
      block(x, Z, 0.4, 0.38)
    }
  for (const [s, z] of [
    [-1, 7],
    [1, -10],
    [-1, -16],
  ]) {
    vending(scene, s * 3.44, 0.03, z, (-s * pi) / 2, s < 0 ? 1 : 0)
    block(s * 3.44, z, 0.84, 1.24)
  }
  for (const [s, z] of [
    [1, 10.25],
    [-1, 3.89],
    [1, 1.95],
    [-1, -10],
    [1, -18],
    [1, 17],
    [-1, 13.46],
  ]) {
    bike(scene, s * 3.18, 0.03, z, (-s * pi) / 2 + random() * 0.26)
    block(s * 3.18, z, 0.54, 1.81)
  }
  // A line of smaller shops beyond the tracks closes the view under the viaduct
  for (let j = -4; j <= 4; j++) {
    box(j * 7, 1.65, -49, 7, 3.3, 5, dark)
    panel(j * 7, 1.65, -46.48, 7, 3.3, store[(j + 4) % 8])
    box(j * 7, 3.32, -46.48, 7, 0.18, 1.48, ink)
  }
  // Railway fence and embankment
  for (const x of [-14, 0, 14]) {
    box(x, 3.25, -35, 14, 0.79, 4, dark)
    box(x, 2.79, -33.14, 14, 0.28, 0.35, steel)
    for (let i = 0; i < 4; i++) box(x, 3.69 + i * 0.18, -33, 14, 0.045, 0.046, steel)
    for (let i = 0; i < 14; i++) box(x + i - 7, 3.91, -33, 0.05, 0.9, 0.05, steel)
    box(x - 6, 1.48, -34, 1.2, 3, 3, tile)

    post(x - 6, 6, -33.2, 0.09, 6, steel)
    span([x - 6, 8, -33.2], [x + 8, 8, -33.2], 0.22, 0.016)
  }
  for (let i = -4; i <= 4; i++) {
    post(i, 0.52, -27, 0.043, 1.04, cream)
    post(i, 0.85, -27, 0.044, 0.13, rust)
  }
  for (let i = 0; i < 2; i++) box(0, 0.44 + i * 0.5, -27, 8, 0.06, 0.07, cream)
  block(0, -27, 12, 0.12)
  for (let i = 0; i < 4; i++) {
    cone(scene, 12, 0.02, -0.8 - 1.8 * i, random())
    block(12, -0.8 - 1.8 * i, 0.4, 0.4)
  }
  for (let i = 0; i < 39; i++) {
    const x = (random() - 0.5) * 175,
      h = Math.abs(x) < 24 ? 3 + random() * 5 : 6 + random() * 26,
      z = -80 - random() * 45
    box(x, h / 2, z, 10, h, 9, dark)
    for (let k = 0; k < h - 4; k += 5) panel(x, k + 2.5, z + 4.52, 10, 5, upper[i % 6])
    post(x, h + 1, z, 0.09, 3, steel)
  }
  // Power distribution, service drops and transformer cans
  const warning = label('電柱注意', '#f4bc32', '#121419')
  for (const s of [-1, 1]) {
    const x = s * 2.84
    for (let i = 0; i < 4; i++) {
      const z = 19 - i * 14 + (s > 0 ? -3 : 0)
      post(x, 5.38, z, 0.155, 10.76, tile)
      block(x, z, 0.3, 0.3)
      post(x, 0.96, z, 0.16, 0.86, ink)
      for (let j = 0; j < 4; j++) post(x, 0.61 + j * 0.208, z, 0.163, 0.092, matYellow)
      panel(x, 1.94, z + 0.161, 0.19, 0.72, warning)
      for (let j = 0; j < 7; j++) post(x, 5.2 + j * 0.75, z, 0.18, 0.062, steel)
      for (const y of [6, 8.85, 10.15]) {
        box(x, y, z, 1.86, 0.085, 0.1, steel)
        for (let j = -1; j <= 1; j++) {
          const X = x + j * 0.78
          post(X, y + 0.14, z, 0.067, 0.25, dark)
          span(
            [X, y + 0.24, z],
            [X, y + 0.24, i === 3 ? -33 : z - 14],
            0.38 + 0.18 * j,
            y === 6 ? 0.026 : 0.014,
          )
        }
      }
      for (let j = 0; j < 6; j++)
        span(
          [x + 0.11 * s, 5 + j * 0.175, z],
          [x + 0.11 * s, 5 + j * 0.175, i === 3 ? -33 : z - 14],
          0.22 + random() * 0.61,
          0.011 + random() * 0.017,
        )
      for (let j = 0; j < 3; j++)
        span([x, 5.42, z], [x - s * 7, 4.58 + j * 0.18, z + 5 + j * 0.16], 0.48, 0.014)
      for (let j = 0; j < 2; j++) {
        post(x + 0.41 * s, 7.55, z + j * 0.61, 0.27, 0.91, steel)
        for (let k = 0; k < 2; k++) post(x + 0.41 * s, 7.15 + k * 0.83, z + j * 0.61, 0.29, 0.074, dark)
        span([x + 0.41 * s, 8, z + j * 0.61], [x, 9, z], 0.39, 0.024)
      }
      line([x, 4.9, z], [x - s * 0.96, 5.2, z], 0.039, steel)
      box(x - s * 0.94, 5.19, z, 0.62, 0.11, 0.3, dark)
      box(x - s * 0.94, 5.124, z, 0.52, 0.04, 0.25, glow)
    }
  }
  // Fruit stands, paper lanterns, enamel address plates and shop hardware
  const fruit = [mat(0xe57b13), mat(0xae2418), mat(0x91a548), mat(0xd7bc65)]
  const orb = new T.SphereGeometry(1, 9, 6)
  for (let i = 0; i < 4; i++) {
    const z = 4.05 + i * 0.615,
      x = -3.56
    block(x, z, 0.59, 0.66)
    for (let j = 0; j < 3; j++) {
      box(x, 0.18 + j * 0.25, z, 0.56, 0.23, 0.63, i % 2 ? wood : dark)
      for (const y of [0.08, 0.265]) box(x + 0.284, y + j * 0.25, z, 0.022, 0.041, 0.636, tile)
      box(x + 0.287, 0.2 + j * 0.25, z, 0.01, 0.046, 0.2, ink)
    }
    for (let k = 0; k < 25; k++)
      add(
        orb,
        fruit[i],
        x - 0.22 + (k % 5) * 0.106,
        0.84 + random() * 0.03,
        z - 0.235 + Math.floor(k / 5) * 0.115,
      ).scale.set(0.059, 0.057, 0.059)
  }
  const address = label('西浅草 二丁目', '#234b45', '#f9f5e8', 0.2, false)
  for (const [s, z] of [
    [1, 8.23],
    [-1, 1.92],
    [-1, 9.1],
    [1, 15.71],
    [-1, -12.8],
  ]) {
    panel(s * 3.86, 1.725, z, 0.5, 0.139, address, (-s * pi) / 2)
    box(s * 3.89, 1.725, z, 0.045, 0.163, 0.52, steel)
  }
  const paper = label('酒', '#e7541b', '#29190e', 1.7)
  const lp = paper.map.image,
    ctx = lp.getContext('2d')
  ctx.fillStyle = '#ff6925'
  ctx.fillRect(0, 0, 192, 768)
  ctx.font = 'bold 162px "Noto Serif CJK JP",serif'
  ctx.fillStyle = '#2b1308'
  for (let i = 0; i < 3; i++) ctx.fillText('居酒屋'[i], 96, 255 + i * 127, 153)
  ctx.fillStyle = '#50120262'
  for (let j = 0; j < 55; j++) ctx.fillRect(0, j * 14, 192, 3)
  const shape = Array.from(
    { length: 51 },
    (_, i) =>
      new T.Vector2(
        0.136 + 0.103 * Math.pow(Math.sin((i * pi) / 50), 0.48) + (i % 2) * 0.004,
        i * 0.013 - 0.325,
      ),
  )
  const lamp = new T.LatheGeometry(shape, 32)
  paper.map.wrapS = T.RepeatWrapping
  paper.map.repeat.set(4, 1)
  for (const [s, z] of [
    [-1, -3.46],
    [-1, 0.3],
    [1, 9.25],
    [1, 14.6],
    [1, -17],
    [-1, -21.7],
  ]) {
    const x = s * (z === -17 ? 9.76 : 3.23)
    post(x, 2.69, z, 0.012, 0.52, ink)
    add(lamp, paper, x, 2.17, z)
    for (const y of [1.82, 2.52]) post(x, y, z, 0.143, 0.06, ink)
  }
  // Set the service lines down onto terminal poles
  for (const x of [-2.84, 2.84]) {
    post(x, 5.35, -33, 0.154, 10.7, tile)
    for (const y of [6, 8.85, 10.15]) box(x, y + 0.18, -33, 1.96, 0.15, 0.16, steel)
  }
  // Windblown leaves on the gutter line
  const leaf = new T.CircleGeometry(1, 7),
    leafM = [mat(0x8c5121), mat(0x996b1a), mat(0x714122)]
  for (let i = 0; i < 275; i++) {
    let x = (random() < 0.5 ? 1 : -1) * (2.72 - Math.pow(random(), 4) * 2.38),
      z = random() * 48 - 26
    const o = add(leaf, leafM[i % 3], x, 0.022, z)
    o.rotation.set(-pi / 2 + 0.1 * random(), 0, 6 * random())
    o.scale.set(0.019, 0.024 + random() * 0.046, 1)
  }
  // train on elevated line
  const train = new T.Group()
  for (let i = 0; i < 6; i++) {
    const x = i * 16.4
    box(x, 5.18, -35, 16.14, 2.82, 2.9, steel, 0, train)
    for (const y of [4.35, 6.17]) box(x, y, -33.53, 16.14, 0.14, 0.07, rust, 0, train)
    box(x, 6.65, -35, 12, 0.22, 2.4, dark, 0, train)
    for (const j of [-4, 0, 4]) {
      box(x + j * 1.4, 5.15, -33.51, 1.39, 2.56, 0.09, ink, 0, train)
      for (const d of [-0.345, 0.345])
        box(x + j * 1.4 + d, 5.15, -33.434, 0.645, 2.46, 0.084, steel, 0, train)
    }
    for (let j = -5; j <= 5; j++) {
      box(x + j * 1.4, 5.33, -33.51, 1.2, 1.18, 0.08, ink, 0, train)
      box(x + j * 1.4, 5.37, -33.36, 1.07, 0.95, 0.08, litWindow, 0, train)
      box(x + j * 1.4, 5.37, -33.31, 0.058, 0.96, 0.046, steel, 0, train)
      box(x + j * 1.4, 5.78, -33.312, 1.1, 0.054, 0.042, dark, 0, train)
      if (random() < 0.67) {
        const sx = x + j * 1.4 + 0.29
        box(sx, 5.015, -33.307, 0.37, 0.28, 0.034, dark, 0, train)
        add(orb, dark, sx, 5.18, -33.29, 0, train).scale.set(0.125, 0.158, 0.031)
      }
    }
  }
  batch(train)
  train.position.x = -200
  return train
}
const matYellow = new T.MeshStandardMaterial({ color: 0xfdaf32 })
const litWindow = new T.MeshStandardMaterial({ color: 0xd9cbb5, emissive: 0xffcd88, emissiveIntensity: 0.84 })
export function batch(scene) {
  scene.updateMatrixWorld(true)
  const groups = new Map(),
    remove = []
  scene.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.transparent || o.isInstancedMesh) return
    const key = o.material.uuid + o.castShadow + o.receiveShadow
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(o)
  })
  for (const items of groups.values()) {
    if (items.length < 2) continue
    const parts = items.map((o) => {
      const g = o.geometry.clone()
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
      g.applyMatrix4(o.matrixWorld)
      if (!g.attributes.uv)
        g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
      return g
    })
    const g = mergeGeometries(parts)
    if (!g) continue
    const a = items[0],
      mesh = new T.Mesh(g, a.material)
    mesh.castShadow = a.castShadow
    mesh.receiveShadow = a.receiveShadow
    scene.add(mesh)
    remove.push(...items)
  }
  remove.forEach((o) => o.removeFromParent())
}
