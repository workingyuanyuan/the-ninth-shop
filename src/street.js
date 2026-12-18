import { lots } from './layout'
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
  const plantBed = trees(scene, line, random, block)
  const city = district({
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
  for (const [x, z] of [
    [-4.64, 5.33],
    [9.52, -24.3],
  ]) {
    vending(scene, x, 0.03, z, (-Math.sign(x) * pi) / 2, x < 0 ? 1 : 0)
    block(x, z, 0.84, 1.24)
  }
  for (const [x, z] of [
    [4.15, 13.82],
    [3.19, 1.88],
    [-4.47, -17.36],
    [-4.6, 17.64],
    [-13, 10.4],
  ]) {
    bike(scene, x, 0.03, z, pi / 2 + random() * 0.26)
    block(x, z, 0.56, 1.8)
  }
  // Viaduct piers leave clear pedestrian passages to the waterfront.
  for (let x = -56; x <= 56; x += 14) {
    box(x, 3.25, -35, 14, 0.79, 4, dark)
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
