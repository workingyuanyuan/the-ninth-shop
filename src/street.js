import { lots, machines } from './layout'
import { district } from './district'
import { produce, books } from './market'
import { barber, laundry } from './trades'
import { ramen, izakaya } from './food'
import { records } from './records'
import { asset } from './assets'
import { trees } from './garden'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ac, bike, vending, plant } from './props'
import { cafe } from './cafe'
const pi = Math.PI,
  vec = (...a) => new T.Vector3(...a)
export async function street(scene, block) {
  let state = 225
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const [facade, plaster] = await Promise.all(
    ['facade', 'plaster'].map(async (n) => {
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
      emissiveIntensity: 0.065,
      roughness: 0.7,
    })
  }
  const upper = Array.from({ length: 6 }, (_, i) => atlas(facade, i, 3))
  const animations = []
  const names = { produce, books, laundry, barber, ramen, izakaya, records }
  const tints = [0x97c0ca, 0xb3a095, 0x916f60, 0xc7ad8d, 0xd0dae1, 0x7b6454]
  function building([name, x, z, title, style, stories], index) {
    const side = Math.sign(x),
      yaw = (-side * pi) / 2,
      X = (b) => x - side * b
    const w = name === 'cafe' ? 8 : 7.5,
      base = name === 'cafe' ? 3.65 : 3.35,
      depth = 7
    if (name === 'cafe') {
      const group = new T.Group()
      cafe(group, block)
      group.traverse((o) => {
        if (o.material) o.material.userData.indoor = true
      })
      scene.add(group)
    } else {
      const unit = new T.Group()
      unit.name = name
      names[name](unit, (a, b, width, d) => block(X(b), z + side * a, d, width), animations)
      unit.rotation.y = yaw
      unit.position.set(x, 0, z)
      unit.traverse((o) => {
        if (o.material) o.material.userData.indoor = true
      })
      scene.add(unit)
    }
    // Each upper storey has its own setbacks, trim and roofline.
    const height = [4.1, 3.25, 3.64, 4.9, 3.15, 5.65, 3.48, 4.41][index]
    let y = base
    for (let k = 0; k < stories; k++) {
      const setback = k * 1.18 + (index === 6 ? 0.49 : 0)
      const h = k ? 3.24 : height
      const face = upper[(style + k) % 6].clone()
      face.color.set(tints[(index + k) % 6]).lerp(cream.color, 0.56)
      face.map = face.map.clone()
      if (h < 4.6) {
        face.map.repeat.y *= 0.49
        face.map.offset.y += (index % 2) * 0.164
      }
      face.emissiveMap = face.map
      box(X(-(depth + setback) / 2), y + h / 2, z, depth - setback, h, w, style === 2 ? dark : tile)
      panel(X(0.012 - setback), y + h / 2, z, w - 0.02, h, face, yaw)
      for (const s of [-1, 1]) {
        const end = z + s * (w / 2 - 0.17)
        box(X(0.03 - setback), y + h / 2, end, 0.11, h, 0.23, style % 2 ? steel : dark)
        for (let j = 0; j < 2; j++) {
          const xx = X(-2.35 - j * 2.67)
          box(xx, y + 1.53, end + s * 0.182, 1.64, 1.49, 0.055, ink)
          box(xx, y + 1.53, end + s * 0.22, 1.51, 1.34, 0.03, j === index % 3 ? litWindow : steel)
          box(xx, y + 1.53, end + s * 0.248, 0.049, 1.4, 0.06, ink)
          box(xx, y + 0.81, end + s * 0.28, 1.74, 0.083, 0.26, dark)
        }
      }
      if ([0, 3, 5, 6].includes(index)) {
        const by = y + 0.13
        box(X(0.34 - setback), by, z, 0.74, 0.145, w - 0.42, dark)
        for (const yy of [0.21, 1.09]) box(X(0.68 - setback), by + yy, z, 0.058, 0.053, w - 0.42, steel)
        for (let j = -w / 2 + 0.22; j < w / 2 - 0.2; j += 0.154)
          box(X(0.68 - setback), by + 0.65, z + j, 0.022, 0.89, 0.022, steel)
        for (const s of [-1, 1])
          box(X(0.34 - setback), by + 0.56, z + s * (w / 2 - 0.23), 0.72, 1.12, 0.081, tile)
      }
      if ((index + k) % 3 !== 1) ac(scene, X(0.26 - setback), y + 0.28, z + w * 0.29, yaw)
      y += h
      box(X(-3.39 - setback * 0.5), y, z, 7.46 - setback, 0.18, w + 0.06, style % 2 ? steel : dark)
    }
    post(X(0.11), y / 2, z - w * 0.473, 0.066, y, steel)
    for (let k = 1; k < y; k += 1.36) post(X(0.11), k, z - w * 0.473, 0.082, 0.071, ink)
    box(X(-2.9), y + 0.55, z, 2.3, 1.1, 2.42, tile)
    if (index % 2 === 0) {
      post(X(-2.42), y + 1.58, z, 0.028, 3.16, steel)
      line([X(-3.42), y + 3, z], [X(-1.4), y + 3, z], 0.02)
      for (let j = 0; j < 9; j++)
        line([X(-3.42 + j * 0.24), y + 3, z - 0.42], [X(-3.42 + j * 0.24), y + 3, z + 0.42], 0.016)
    }
    if (index !== 6) {
      const sz = z + side * (w * 0.5 - 0.66),
        h = [1.8, 2.24, 2.7, 2.1, 2.65, 2.47, 2, 2.12][index]
      const sign = label(
        title,
        ['#144971', '#1f5235', '#841608', '#eedfb7', '#285260', '#3d1909', '#274036', '#ab2117'][index],
        index === 3 ? '#321d0a' : '#ffe4bf',
        index === 3 ? 0.51 : 1.27,
      )
      box(X(0.63), 4.45, sz, 0.68, h, 0.2, ink)
      for (const s of [-1, 1]) panel(X(0.63), 4.45, sz + s * 0.103, 0.63, h - 0.064, sign, s === 1 ? 0 : pi)
      for (const yy of [3.86, 5.06]) box(X(0.23), yy, sz, 0.55, 0.07, 0.07, steel)
    }
    // Utility side of the building faces the lane behind the shops.
    const back = X(-7)
    const end = z + (name === 'books' || name === 'barber' || name === 'ramen' ? 1 : -1) * (w / 2 + 0.01)
    if (['laundry', 'izakaya', 'books', 'barber', 'ramen'].includes(name)) {
      const sideSign = label(title, index % 2 ? '#32271b' : '#213933', '#f0deb2', 0.22, false)
      panel(X(-3.15), 2.39, end, 3.84, 0.82, sideSign, end > z ? 0 : pi)
      for (let i = 0; i < 3; i++) box(X(-2.2 - i * 1.26), 0.8, end, 0.057, 1.57, 0.095, steel)
    }
    for (const j of [-2.72, 1.04]) {
      box(back, 1.4, z + j, 0.084, 2.8, 0.124, steel)
      box(back + 0.055 * side, 1.77, z + j, 0.19, 0.52, 0.37, dark)
    }
    box(back + 0.04 * side, 1.14, z - 0.68, 0.12, 2.26, 1.03, dark)
    box(back + 0.12 * side, 1.58, z - 0.68, 0.04, 0.66, 0.64, ink)
    box(back + 0.136 * side, 1.09, z - 0.32, 0.088, 0.09, 0.15, steel)
    box(back + 0.31 * side, 2.43, z - 0.68, 0.8, 0.092, 1.72, steel)
    ac(scene, back + side * 0.22, 0.05, z + 2.67, -yaw)
    block(back + 0.22 * side, z + 2.67, 0.45, 0.85)
    for (let k = 0; k < stories; k++) {
      const h = k ? 3.24 : height
      const y0 = base + (k ? height : 0)
      panel(back + 0.02 * side, y0 + h / 2, z, w - 0.04, h, upper[(index + 2) % 6], -yaw)
    }
  }
  lots.forEach(building)
  const plantBed = trees(scene, line, random, block, box, post)
  const city = district({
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
  })
  for (const s of [-1, 1]) {
    for (let j = -26; j < 23; j++) {
      if ((s > 0 && (j < 0 || j >= 23)) || (s < 0 && ((j >= -11 && j < -3) || j >= 19))) continue
      const w = s < 0 ? 2.59 : j < 8 ? 1.34 : 2.34
      box(s * (2.66 + w / 2), 0.008, j + 0.5, w, 0.045, 0.992, tile)
      box(s * 2.55, 0.005, j + 0.5, 0.215, 0.02, 0.982, dark)
      if (j % 4 === 0) {
        box(s * 2.55, 0.018, j + 0.5, 0.203, 0.01, 0.55, ink)
        for (let i = 0; i < 16; i++) box(s * 2.55, 0.028, j + 0.24 + i * 0.034, 0.202, 0.012, 0.015, steel)
      }
    }
  }
  for (const [x, z, n] of [
    [-4.86, 11, 3],
    [-4.75, 2.87, 2],
    [-4.68, -12.1, 3],
    [4.5, 8.5, 2],
    [3.56, 0.61, 2],
    [4.6, 20.63, 3],
    [-4.8, -20, 2],
  ]) {
    for (let i = 0; i < n; i++) {
      const X = x + 0.23 * random()
      plant(scene, X, 0.03, z + i * 0.42, random() * 6, Math.floor(random() * 1000))
      block(X, z + i * 0.42, 0.4, 0.36)
    }
  }
  const tealBin = mat(0x285455),
    binLabel = label('缶・びん', '#125050', '#f1eed8', 0, false)
  for (const [x, z] of machines) {
    box(x - 0.31, 0.022, z + 0.147, 2.17, 0.044, 1.08, dark)
    vending(scene, x, 0.044, z, 0, x < 0 ? 1 : 0)
    block(x, z + 0.063, 1.22, 0.83)
    // Separate can and bottle return with a hood, slot and service hatch.
    const bx = x - 0.931
    box(bx, 0.445, z, 0.482, 0.8, 0.481, cream)
    box(bx, 0.862, z, 0.497, 0.091, 0.497, tealBin)
    for (const s of [-1, 1]) {
      post(bx + s * 0.108, 0.904, z, 0.089, 0.033, steel)
      post(bx + s * 0.108, 0.924, z, 0.071, 0.011, ink)
    }
    box(bx, 0.485, z + 0.248, 0.42, 0.584, 0.022, tile)
    box(bx, 0.691, z + 0.27, 0.15, 0.035, 0.036, steel)
    panel(bx, 0.47, z + 0.261, 0.38, 0.115, binLabel)
    block(bx, z, 0.498, 0.5)
    line([x + 0.37, 1.61, z - 0.35], [x + 0.37, 1.61, z - 0.47], 0.024, ink)
  }
  for (const [x, z] of [
    [4.15, 13.82],
    [3.27, 6.25],
    [-4.47, -17.36],
    [-4.6, 17.64],
    [-13, 10.4],
  ]) {
    bike(scene, x, 0.03, z, pi / 2 + random() * 0.26)
    block(x, z, 0.56, 1.8)
  }
  // An open cycle shelter along the west lane. The racks and parked
  // wheels share a centreline. Keep a vacant bay by the end post.
  const shelter = mat(0x73939c, { metalness: 0.21, roughness: 0.28 })
  const parking = label('自転車置場', '#164255', '#fffbea', 0.15, false)
  const ax = -21.85,
    az = 0.4
  for (const t of [-1, 1]) {
    const end = az + t * 2.22
    post(ax - 1, 0.149, end, 0.146, 0.298, dark)
    post(ax - 1, 1.206, end, 0.069, 2.31, steel)
    line([ax - 1, 1.764, end], [ax + 0.44, 2.391, end], 0.036, steel)
    box(ax, 2.353, end, 2.76, 0.104, 0.087, steel).rotation.z = 0.083
    box(ax + t * 1.32, 2.385 + t * 0.11, az, 0.078, 0.141, 4.76, ink)
    block(ax - 1, end, 0.29, 0.29)
  }
  for (let j = 0; j < 5; j++) {
    const z = az + (j - 2) * 0.886
    box(ax, 0.015, z, 2.65, 0.054, 0.878, tile)
    box(ax, 0.047, z - 0.411, 2.31, 0.008, 0.033, cream)
    box(ax + 0.966, 0.047, z, 0.043, 0.008, 0.81, cream)
    for (const s of [-1, 1]) {
      const side = z + s * 0.072
      line([ax - 0.95, 0.058, side], [ax - 0.872, 0.429, side], 0.018, steel)
      line([ax - 0.872, 0.429, side], [ax - 0.46, 0.065, side], 0.018, steel)
      box(ax - 0.658, 0.064, side, 0.716, 0.044, 0.06, ink)
    }
    line([ax - 0.872, 0.429, z - 0.072], [ax - 0.872, 0.429, z + 0.072], 0.018, steel)
    block(ax - 0.711, z, 0.65, 0.213)
    if (j === 1 || j === 4) continue
    bike(scene, ax + 0.073, 0.045, z, pi, ['#6f2122', null, '#2b4249', '#e8d6b6'][j])
    block(ax + 0.082, z, 1.82, 0.49)
  }
  for (let j = 0; j < 13; j++) {
    const z = az + (j - 6) * 0.359
    box(ax, 2.427, z, 2.646, 0.034, 0.355, shelter).rotation.z = 0.083
    box(ax, 2.451, z - 0.174, 2.66, 0.026, 0.031, steel).rotation.z = 0.083
  }
  box(ax + 1.324, 2.395, az, 0.079, 0.397, 1.628, ink)
  panel(ax + 1.365, 2.395, az, 1.58, 0.356, parking, pi / 2)
  box(ax - 0.364, 2.327, az, 0.158, 0.042, 2.21, glow)
  // Viaduct piers leave clear pedestrian passages to the waterfront.
  for (let x = -112; x <= 112; x += 14) {
    box(x, 3.25, -35, 14, 0.79, 4, dark)
    for (const a of [-1, 1]) {
      box(x, 3.709, -35 + a * 0.534, 14, 0.12, 0.07, steel)
      box(x, 2.779, -35 + a * 1.43, 14, 0.185, 0.45, ink)
      box(x, 2.732, -35 + a * 1.43, 14, 0.038, 0.62, steel)
      for (let i = 0; i < 7; i++) box(x - 6 + i * 2, 3.27, -35 + a * 2.076, 0.095, 0.756, 0.104, steel)
      for (let i = 0; i < 3; i++) box(x + i * 4 - 4, 2.826, -35 + a * 0.49, 1.2, 0.086, 0.152, glow)
    }
    for (const s of [-1, 1]) {
      const z = -35 + s * 2
      box(x, 2.79, z, 14, 0.28, 0.35, steel)
      for (let j = 0; j < 3; j++) box(x, 3.72 + j * 0.27, z, 14, 0.04, 0.046, steel)
      for (let j = 0; j < 14; j++) box(x + j - 7, 3.91, z, 0.05, 0.9, 0.05, steel)
      box(x, 3.25, z + s * 0.03, 14, 0.14, 0.1, rust)
    }
    box(x - 6, 1.48, -35, 1.2, 3, 3, tile)
    box(x - 6, 2.62, -35, 2.46, 0.51, 3.85, dark)
    block(x - 6, -35, 1.2, 3)
    post(x - 6, 6, -33.2, 0.09, 6, steel)
    span([x - 6, 8, -33.2], [x + 8, 8, -33.2], 0.22, 0.016)
  }
  // Power distribution, service drops and transformer cans
  const warning = label('電柱注意', '#f4bc32', '#121419')
  for (const s of [-1, 1]) {
    const x = s < 0 ? -3.77 : 3.04
    for (let i = 0; i < 4; i++) {
      const z = 18.8 - i * 14 + (s > 0 ? -2.8 : 0)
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
        span([x, 5.42, z], [s > 0 ? -3.77 : 3.04, 4.58 + j * 0.18, z + (s > 0 ? 2.8 : -2.8)], 0.48, 0.014)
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
  const orb = new T.SphereGeometry(1, 9, 6)
  // Set the service lines down onto terminal poles
  for (const x of [-3.77, 3.04]) {
    post(x, 5.35, -33, 0.154, 10.7, tile)
    block(x, -33, 0.31, 0.31)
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
  const tealTrain = mat(0x24515e)
  // Paired commuter train doors, fluted steel skins and backlit passenger bays.
  const train = new T.Group()
  train.name = 'train'
  const alloy = mat(0xa9a9a4, { metalness: 0.38, roughness: 0.29 })
  const cab = mat(0x19232c, { roughness: 0.58, metalness: 0.23 })
  const windowLight = mat(0xd5c6a4, { emissive: 0xffdda3, emissiveIntensity: 1.09 })
  const skin = mat(0xa4785e),
    chromeRail = mat(0xbfbab1, { metalness: 0.56 })
  const tinted = mat(0x8dacab, {
    transparent: true,
    opacity: 0.29,
    depthWrite: false,
    roughness: 0.17,
    emissive: 0xffce94,
    emissiveIntensity: 0.48,
  })
  const strap = new T.TorusGeometry(0.056, 0.009, 4, 10)
  const destination = label('区間快速　浅草', '#20221d', '#ffd679', 1.85, false)
  const headboard = label('区間快速　浅草', '#131818', '#f9bb55', 1.83, false)
  const body = (x, y, z, w, h, d, m) => box(x, y, -35 + z, w, h, d, m, 0, train)
  function board(x, y, z, w, h, m, yaw) {
    const o = add(plane, m, x, y, -35 + z, yaw, train)
    o.scale.set(w, h, 1)
    o.castShadow = false
  }
  for (let i = 0; i < 6; i++) {
    const x = i * 16.4
    body(x, 4.507, 0, 16.14, 0.873, 2.84, alloy)
    body(x, 6.434, 0, 16.14, 0.658, 2.84, alloy)
    body(x, 6.111, 0, 15.97, 0.03, 2.61, cream)
    for (const a of [-1, 1]) body(x + a * 8, 5.46, 0, 0.09, 1.99, 2.72, steel)
    body(x, 4.046, 0, 16.13, 0.165, 2.72, ink)
    body(x, 6.71, 0, 15.93, 0.132, 2.56, steel)
    for (const a of [-1, 1]) {
      body(x + a * 5.68, 3.912, 0, 2.3, 0.286, 1.86, ink)
      body(x + a * 3.8, 6.91, 0, 4.87, 0.31, 1.93, steel)
      for (let j = 0; j < 9; j++) body(x + a * 3.8, 6.84 + j * 0.023, 0, 4.38, 0.011, 1.974, ink)
    }
    if (i < 5) body(x + 8.2, 5.24, 0, 0.31, 2.36, 2.15, cab)
    for (const s of [-1, 1]) {
      const wall = (u, y, w, h, m, offset = 0.017) => body(x + u, y, s * (1.42 + offset), w, h, 0.039, m)
      for (const [y, h, col] of [
        [4.45, 0.086, tealTrain],
        [4.64, 0.201, rust],
        [6.42, 0.075, rust],
      ])
        wall(0, y, 16.07, h, col)
      for (let j = 0; j < 5; j++) wall(0, 4.123 + j * 0.062, 15.98, 0.015, steel)
      for (const u of [-5.53, 0, 5.53]) {
        wall(u, 5.245, 1.52, 2.372, cab, 0.041)
        for (const a of [-1, 1]) {
          const d = u + a * 0.365
          wall(d, 5.25, 0.703, 2.332, alloy, 0.065)
          wall(d, 5.56, 0.529, 1.078, ink, 0.087)
          wall(d, 5.56, 0.451, 1.004, windowLight, 0.109)
          wall(d, 4.637, 0.704, 0.197, rust, 0.088)
          wall(d + a * 0.21, 4.912, 0.056, 0.14, dark, 0.088)
        }
      }
      let last = -8.07
      for (const u of [-7.136, -3.68, -1.828, 1.828, 3.68, 7.136]) {
        const w = Math.abs(u) > 6 ? 1.1 : 1.74
        const gap = u - w / 2 - last
        body(x + last + gap / 2, 5.55, s * 1.372, gap, 1.22, 0.096, alloy)
        last = u + w / 2
        for (const a of [-1, 1]) {
          wall(u, 5.55 + a * 0.585, w, 0.065, cab, 0.012)
          wall(u + a * (w / 2 - 0.03), 5.55, 0.067, 1.176, cab, 0.012)
        }
        body(x + u, 4.675, s * 1.052, w, 0.118, 0.545, tealTrain)
        body(x + u, 4.91, s * 1.262, w, 0.465, 0.114, tealTrain)
        body(x + u - w * 0.48, 5.344, s * 0.905, 0.041, 1.96, 0.041, steel)
        for (let j = 0; j < 3; j++) {
          const px = x + u + (j - 1) * w * 0.308
          body(px, 6.027, s * 0.795, 0.024, 0.263, 0.023, cream)
          add(strap, cream, px, 5.85, -35 + s * 0.795, 0, train)
          if (random() < 0.52 || (w < 1.2 && j !== 1)) continue
          const coat = random() < 0.46 ? cab : random() < 0.6 ? dark : wood
          const py = 5.443 + random() * 0.092
          const oval = (dx, y, d, rx, ry, rz, mat) =>
            add(orb, mat, px + dx, y, -35 + s * d, 0, train).scale.set(rx, ry, rz)
          oval(0, 5.014, 1.075, 0.207, 0.342, 0.156, coat)
          oval(0, 5.284, 1.066, 0.196, 0.088, 0.135, coat)
          oval(0.009, py - 0.075, 1.025, 0.103, 0.146, 0.098, skin)
          oval(0, py - 0.031, 1.079, 0.122, 0.136, 0.106, ink)
          for (const a of [-1, 1]) {
            oval(a * 0.167, 5.133, 0.969, 0.057, 0.208, 0.074, coat)
            oval(a * 0.094, 4.791, 0.857, 0.088, 0.082, 0.245, cab)
            oval(a * 0.096, 4.502, 0.662, 0.073, 0.277, 0.085, cab)
          }
        }
        wall(u, 5.859, w, 0.042, steel, 0.024)
        wall(u, 5.56, 0.039, 1.126, steel, 0.024)
      }
      body(x + (last + 8.07) / 2, 5.55, s * 1.372, 8.07 - last, 1.22, 0.096, alloy)
      body(x, 6.085, s * 0.795, 15.69, 0.053, 0.047, chromeRail)
      body(x, 6.061, s * 0.39, 15.66, 0.042, 0.13, glow)
      body(x, 5.556, s * 1.387, 16.06, 1.15, 0.009, tinted).castShadow = false
      board(x + 3.674, 6.298, s * 1.48, 1.17, 0.234, destination, s < 0 ? pi : 0)
    }
    if (i === 0 || i === 5) {
      const a = i === 5 ? 1 : -1
      body(x + a * 8.08, 5.623, 0, 0.073, 1.844, 2.769, cab)
      board(x + a * 8.122, 6.322, 0, 1.64, 0.316, headboard, (a * pi) / 2)
      for (const t of [-1, 1]) {
        body(x + a * 8.127, 5.552, t * 0.617, 0.031, 1.019, 1.165, tealTrain)
        body(x + a * 8.106, 4.526, t * 1.05, 0.088, 0.165, 0.361, a > 0 ? glow : red)
      }
    }
  }
  batch(train)
  train.position.x = -200
  return { train, city, animations }
}
const matYellow = new T.MeshStandardMaterial({ color: 0xfdaf32 })
const litWindow = new T.MeshStandardMaterial({ color: 0xd9cbb5, emissive: 0xffcd88, emissiveIntensity: 0.84 })
export function batch(scene) {
  scene.updateMatrixWorld(true)
  const groups = new Map(),
    remove = []
  scene.traverse((o) => {
    if (
      o.userData.moving ||
      !o.isMesh ||
      Array.isArray(o.material) ||
      o.material.transparent ||
      o.isInstancedMesh
    )
      return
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
