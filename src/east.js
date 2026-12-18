import { eastQuarter } from './eastQuarter.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function east({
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
  panel,
  label,
  add,
  animations,
  plantBed,
  white,
}) {
  let seed = 8046
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { PI: p, cos, sin } = Math,
    tau = 2 * p
  const sea = mat(0x208d92),
    navy = mat(0x16364b),
    lemon = mat(0xedaf34),
    rose = mat(0xca4256),
    amber = mat(0xfbe9c8, { emissive: 0xffa85a, emissiveIntensity: 1.3 }),
    blue = mat(0xa0eafa, { emissive: 0x5edff7, emissiveIntensity: 2 }),
    ruby = mat(0xff5640, { emissive: 0xf12e17, emissiveIntensity: 2.5 }),
    glass = mat(0x344758, { roughness: 0.15, metalness: 0.51 })
  const paints = [rose, lemon, sea, red]
  const sphere = new T.SphereGeometry(1, 8, 5),
    bulb = new T.SphereGeometry(1, 5, 3)
  function ball(x, y, z, r, m, h = r, d = r) {
    const o = add(r < 0.125 ? bulb : sphere, m, x, y, z)
    o.scale.set(r, h, d)
    return o
  }
  const ring = (x, y, z, r, t, m) => {
    add(new T.TorusGeometry(r, t, 6, 40), m, x, y, z).rotation.x = p / 2
  }
  function footing(x, z, w, h, d, m) {
    box(x, h / 2, z, w, h, d, m)
    block(x, z, w, d)
  }
  function fence(x, z, len, side = false, h = 1) {
    const X = (t) => (side ? x : x + t),
      Z = (t) => (side ? z + t : z)
    block(x, z, side ? 0.09 : len, side ? len : 0.09)
    for (const y of [0.26, h]) line([X(-len / 2), y, Z(-len / 2)], [X(len / 2), y, Z(len / 2)], 0.037, steel)
    const n = Math.ceil(len / 1.6)
    for (let i = 0; i <= n; i++) {
      const t = len * (i / n - 0.5)
      post(X(t), h / 2, Z(t), 0.05, h + 0.04, sea)
    }
  }

  // Spin the steelwork about X. Each hanging cabin only inherits the translation of its pin.
  const cx = 121,
    cy = 25,
    cz = -0.6,
    R = 21.6,
    count = 28
  const hub = post(cx, cy, cz, 1.15, 8, navy, 32)
  hub.rotation.z = p / 2
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const x = cx + s * 4.6,
        z = cz + k * 11
      footing(x, z, 2.2, 1.3, 2.2, dark)
      line([x, 0.8, z], [cx + s * 3.15, cy, cz], 0.54, cream, 12)
      line([x, 0.8, z], [cx + s * 3.15, cy, cz + k * 1.5], 0.19, red)
      for (let i = 0; i < 11; i++) {
        const t = i / 11
        line(
          [x - s * t * 1.45, 1 + 24 * t, z - k * t * 11],
          [x - s * t * 1.45, 1 + 24 * t, z - k * t * 9.5],
          0.1,
          steel,
        )
      }
    }
    const disk = post(cx + s * 4, cy, cz, 2, 0.22, red, 32)
    disk.rotation.z = p / 2
    for (let i = 0; i < 16; i++)
      ball(cx + s * 4.13, cy + 1.7 * sin((i * p) / 8), cz + 1.7 * cos((i * p) / 8), 0.115, glow)
    ball(cx + s * 4.16, cy, cz, 0.21, lemon, 1.29, 1.29)
  }
  const wheel = new T.Group()
  hub.parent.add(wheel)
  wheel.position.set(cx, cy, cz)
  const bar = new T.CylinderGeometry(1, 1, 1, 6),
    up = new T.Vector3(0, 1, 0)
  function rod(a, b, r, m) {
    const v = new T.Vector3(...a),
      d = new T.Vector3(...b).sub(v)
    const piece = add(bar, m, ...v.addScaledVector(d, 0.5), 0, wheel)
    piece.scale.set(r, d.length(), r)
    piece.quaternion.setFromUnitVectors(up, d.normalize())
  }
  const at = (i, r, x) => [x, r * sin((i * tau) / count), r * cos((i * tau) / count)]
  for (let i = 0; i < count; i++) {
    rod(at(i, R, -1.62), at(i, R, 1.62), 0.123, navy)
    for (const s of [-1, 1]) {
      const x = s * 1.5,
        pin = at(i, R, x),
        inside = at(i + 0.5, R - 1.65, x)
      rod(pin, at(i + 1, R, x), 0.115, red)
      rod(pin, inside, 0.085, cream)
      rod(inside, at(i + 1, R, x), 0.085, cream)
      rod(inside, at(i + 1.5, R - 1.65, x), 0.1, cream)
      rod(inside, [x, 0, 0], 0.067, cream)
      rod(inside, at(i + 1.5, 7, -x), 0.039, steel)
      rod(at(i, 7, x), at(i + 1, 7, x), 0.105, red)
      if (s === 1) rod(at(i + 0.5, 7, x), at(i + 0.5, 7, -x), 0.072, cream)
      for (let j = 0; j < 7; j++) {
        const v = at(i + j / 7, R, x + s * 0.12)
        add(
          bulb,
          i % 7 === 3 || random() < 0.085 ? ink : i % 4 === 0 ? ruby : glow,
          ...v,
          0,
          wheel,
        ).scale.setScalar(0.138)
      }
      if (i % 2 === 0) rod(at(i + 0.5, 7, x + s * 0.08), at(i + 0.5, 17, x + s * 0.08), 0.043, blue)
    }
  }
  const cabin = new T.Group()
  const part = (x, y, z, w, h, d, m) => box(x, y, z, w, h, d, m, 0, cabin)
  part(0, -0.32, 0, 0.15, 0.65, 0.19, steel)
  part(0, -0.63, 0, 2.03, 0.19, 1.91, red)
  part(0, -1.27, 0, 1.86, 1.16, 1.72, glass)
  part(0, -2.21, 0, 1.92, 0.75, 1.81, red)
  part(0, -1.86, 0, 1.95, 0.12, 1.85, cream)
  part(0, -2.64, 0, 1.76, 0.15, 1.65, ink)
  for (const s of [-1, 1]) {
    part(s * 0.94, -1.2, 0, 0.06, 1.14, 0.052, cream)
    part(0, -1.2, s * 0.87, 0.06, 1.14, 0.052, cream)
    part(s * 0.965, -2.2, 0, 0.03, 0.115, 0.4, amber)
    for (const k of [-1, 1]) part(s * 0.906, -1.23, k * 0.843, 0.105, 1.16, 0.104, red)
  }
  const fleet = []
  for (const group of [wheel, cabin]) {
    const byMaterial = new Map()
    for (const o of group.children) {
      o.updateMatrix()
      if (!byMaterial.has(o.material)) byMaterial.set(o.material, [])
      byMaterial.get(o.material).push(o.geometry.clone().applyMatrix4(o.matrix))
    }
    group.clear()
    for (const [m, parts] of byMaterial) {
      const g = mergeGeometries(parts)
      const mesh = group === wheel ? new T.Mesh(g, m) : new T.InstancedMesh(g, m === red ? cream : m, count)
      mesh.userData.moving = mesh.userData.skipGI = true
      wheel.add(mesh)
      if (mesh.isInstancedMesh) {
        fleet.push(mesh)
        if (m === red) for (let i = 0; i < count; i++) mesh.setColorAt(i, paints[i % 4].color)
      }
    }
  }
  const matrix = new T.Matrix4()
  let angle = 0,
    rewind = 0
  function rotate(t, story, dt = 0) {
    if (story?.taken[2]) {
      rewind = Math.min(1, rewind + dt / 3.6)
      angle -= (1 - rewind) * dt * 0.66
      for (const m of fleet) m.count = Math.ceil(count * (1 - rewind))
    } else {
      if (rewind) {
        rewind = 0
        for (const m of fleet) m.count = count
      }
      angle = t * 0.035
    }
    wheel.rotation.x = angle
    matrix.makeRotationX(-angle)
    for (let i = 0; i < count; i++) {
      matrix.setPosition(...at(i, R, 0))
      for (const m of fleet) m.setMatrixAt(i, matrix)
    }
    for (const m of fleet) m.instanceMatrix.needsUpdate = true
  }
  rotate(0)
  animations.push(rotate)
  footing(cx, cz, 8, 0.54, 3.55, dark)
  for (const s of [-1, 1]) fence(cx, cz + s * 1.8, 8, false, 1.55)
  for (let i = 0; i < 3; i++) footing(116.25 + i * 0.29, cz, 0.29, 0.14 * (i + 1), 3.12, steel)

  // Sun-bleached entrance marquee with a double string of globe lights.
  const name = label('星ヶ丘遊園地', '#922728', '#ffdf8c', 0.68, false)
  for (const s of [-1, 1]) {
    const z = -4.5 + s * 4.4
    footing(80, z, 1.14, 0.95, 1.14, tile)
    for (const k of [-1, 1]) post(80 + 0.36 * k, 3, z, 0.162, 6, sea)
    for (let j = 0; j < 7; j++) box(80, 1 + j * 0.7, z, 1, 0.11, 0.56, lemon)
    ball(80, 6.03, z, 0.42, amber)
    panel(80 + s * 0.241, 5, -4.5, 7.3, 1.39, name, (s * p) / 2)
  }
  box(80, 5, -4.5, 0.48, 1.6, 9, navy)
  for (const y of [4.2, 5.8])
    for (let i = -15; i <= 15; i++) ball(79.72, y, -4.5 + i * 0.27, 0.087, i % 11 === 0 ? steel : glow)
  for (const s of [-1, 1]) {
    const z = -4.5 + s * 3.92
    for (let i = 0; i < 4; i++) {
      const x = 80 + 9 * i
      if (i) {
        post(x, 2.32, z, 0.06, 4.64, steel)
        block(x, z, 0.12, 0.12)
      }
      if (i === 3) break
      span([x, 4.5, z], [x + 9, 4.5, z], 0.88, 0.016)
      for (let j = 1; j < 10; j++) {
        const t = j / 10,
          y = 4.5 - 3.52 * t * (1 - t)
        post(x + 9 * t, y - 0.11, z, 0.043, 0.22, ink)
        ball(x + 9 * t, y - 0.32, z, 0.144, j % 2 ? ruby : random() < 0.22 ? cream : amber, 0.207)
      }
    }
  }
  const names = ['射 的', '輪投げ', '金魚すくい', 'わたあめ', 'かき氷', 'きっぷ']
  function booth(x, z, s, id) {
    const m = [red, sea, navy, rose, sea, red][id]
    const paint = label(
      names[id],
      '#f2ddbf',
      ['#872415', '#155251', '#192346', '#9b1648', '#157196', '#812215'][id],
      id === 5 ? 0.68 : 0.15,
      false,
    )
    const Z = (t) => z + s * t
    block(x, z, 4.5, 2.82)
    box(x, 0.14, z, 4.5, 0.28, 2.82, wood)
    box(x, 1.45, Z(-1.33), 4.5, 2.9, 0.12, dark)
    box(x, 0.53, Z(1.01), 4.5, 1.06, 0.69, m)
    box(x, 1.067, Z(1.02), 4.66, 0.082, 0.81, wood)
    box(x, 2.58, Z(1.82), 4.58, 0.57, 0.09, m)
    panel(x, 2.58, Z(1.87), 2.4, 0.54, paint, s < 0 ? p : 0)
    box(x, 2.53, Z(0.76), 2.79, 0.046, 0.157, id % 2 ? amber : cream)
    for (const k of [-1, 1]) {
      box(x + k * 2.18, 1.38, z, 0.12, 2.76, 2.76, wood)
      for (let j = -4; j <= 4; j++) box(x + k * 2.25, 1.36, z + j * 0.298, 0.034, 2.53, 0.029, steel)
      for (const y of [0.23, 2.35]) box(x + k * 2.27, y, z, 0.046, 0.089, 2.77, m)
      const signX = x + k * 2.28
      box(signX, 1.66, z, 0.054, 0.67, 2.49, m)
      panel(signX + k * 0.029, 1.66, z, 2.4, 0.54, paint, (k * p) / 2)
      post(x + 1.85 * k, 2.536, Z(1.43), 0.019, 0.24, steel)
      ball(x + 1.85 * k, 2.18, Z(1.43), 0.194, id === 2 ? blue : ruby, 0.29)
      for (const a of [-1, 1]) post(x + 1.85 * k, 2.18 + a * 0.27, Z(1.43), 0.112, 0.095, ink)
    }
    for (let i = 0; i < 14; i++) {
      const xx = x + (i - 6.5) * 0.34
      box(xx, 2.85, z, 0.34, 0.087, 3.6, i % 2 ? cream : m).rotation.x = s * 0.16
      box(xx, 0.58, Z(1.361), 0.037, 0.88, 0.045, cream)
    }
    if (id === 5) {
      box(x, 1.74, Z(0.87), 4.28, 1.31, 0.055, glass)
      for (let j = -1; j <= 1; j++) {
        box(x + 1.29 * j, 1.75, Z(0.91), 0.095, 1.36, 0.07, steel)
        box(x + 1.29 * j + 0.32, 1.22, Z(0.93), 0.32, 0.26, 0.08, ink)
      }
      return
    }
    if (id < 2) {
      for (let j = 0; j < 3; j++) {
        const h = 1 + j * 0.5
        box(x, h, Z(-0.91), 4.3, 0.071, 0.55, wood)
        for (let i = -5; i <= 5; i++) {
          if (random() < 0.24) continue
          const xx = x + 0.355 * i,
            color = paints[(i + j + 6) % 4]
          if (id === 0) {
            ball(xx, h + 0.17, Z(-0.75), 0.119, color)
            for (const a of [-1, 1]) {
              ball(xx + a * 0.068, h + 0.28, Z(-0.75), 0.051, color, 0.091)
              ball(xx + a * 0.043, h + 0.183, Z(-0.637), 0.015, ink)
            }
          } else {
            post(xx, h + 0.17, Z(-0.88), 0.082, 0.29, color)
            post(xx, h + 0.36, Z(-0.88), 0.039, 0.116, cream)
          }
        }
      }
      for (let j = -2; j <= 2; j++) {
        const xx = x + j * 0.67
        if (id) ring(xx, 1.14, Z(1 + random() * 0.17), 0.178, 0.024, lemon)
        else {
          box(xx, 1.16, Z(1.18), 0.098, 0.103, 0.44, wood)
          box(xx, 1.18, Z(0.78), 0.053, 0.055, 0.42, steel)
        }
      }
    } else if (id === 2) {
      box(x, 1.122, Z(1), 3.82, 0.043, 0.71, glass)
      for (let i = 0; i < 32; i++)
        ball(x + random() * 3.48, 1.146, Z(0.74 + random() * 0.5), 0.057, i % 4 ? red : lemon, 0.014, 0.026)
      for (let j = -3; j <= 3; j++) ring(x + j * 0.52, 1.17, Z(1.26), 0.086, 0.012, rose)
    } else {
      for (let j = -4; j <= 4; j++) {
        const xx = x + j * 0.418,
          y = 1.41 + 0.08 * random()
        if (id === 3) post(xx, 1.28, Z(0.98), 0.015, 0.42, wood)
        else add(new T.CylinderGeometry(0.133, 0.071, 0.202, 12), sea, xx, 1.21, Z(0.98))
        ball(xx, id === 3 ? y + 0.16 : 1.33, Z(0.98), 0.14, j % 3 ? cream : rose, id === 3 ? 0.225 : 0.112)
      }
    }
  }
  for (let i = 0; i < 5; i++) booth(85 + i * 5.1, i % 2 ? -10.58 : 1.63, i % 2 ? 1 : -1, i)
  booth(111, 2, -1, 5)

  // Chain carousel, with the seats hanging slack under the eaves.
  function roundBase(x, z, r) {
    post(x, 0.18, z, r, 0.36, navy, 56)
    post(x, 0.394, z, r - 0.09, 0.086, tile, 56)
    ring(x, 0.222, z, r, 0.056, lemon)
    for (let i = -10; i <= 10; i++) {
      const w = 2 * Math.sqrt(1 - (Math.max(0, Math.abs(i) - 0.5) / 10.5) ** 2) * r
      block(x, z + (i * r) / 10.5, w, r / 10.5)
    }
  }
  const a = 104,
    b = 16
  roundBase(a, b, 7.28)
  post(a, 4.5, b, 1.36, 8, sea, 24)
  for (let i = 0; i < 10; i++) ring(a, 1 + i * 0.72, b, 1.39, 0.084, i % 2 ? lemon : cream)
  for (let i = 0; i < 24; i++) {
    const t = (i * tau) / 24,
      X = (r) => a + r * sin(t),
      Z = (r) => b + r * cos(t)
    const m = i % 2 ? cream : rose
    add(new T.CylinderGeometry(0.62, 7.06, 2.5, 3, 1, true, t - p / 24, p / 12), m, a, 9.79, b)
    box(X(6.93), 8.18, Z(6.93), 1.84, 0.81, 0.18, m, t)
    ball(X(7.05), 8.19, Z(7.05), 0.123, i % 7 ? amber : steel)
    line([a, 7.21, b], [X(7), 8.42, Z(7)], 0.066, steel)
    const r = i % 2 ? 6.2 : 4.69,
      x = X(r),
      z = Z(r),
      h = 1.12 + random() * 0.22
    box(x, h, z, 0.58, 0.105, 0.6, lemon, t)
    box(x - 0.252 * cos(t), h + 0.248, z + 0.252 * sin(t), 0.098, 0.48, 0.59, red, t)
    for (const s of [-1, 1]) {
      const u = x + s * 0.287 * sin(t),
        v = z + s * 0.287 * cos(t)
      line([u, h + 0.32, v], [u, 8.37, v], 0.015, steel)
      line(
        [u - 0.244 * cos(t), h, v + 0.244 * sin(t)],
        [u + 0.245 * cos(t), h + 0.39, v - 0.245 * sin(t)],
        0.033,
        steel,
      )
    }
    line(
      [x + 0.222 * cos(t), h + 0.324, z - 0.222 * sin(t)],
      [x - 0.212 * sin(t), h + 0.384, z - 0.212 * cos(t)],
      0.02,
      steel,
    )
  }
  post(a, 8.4, b, 7, 0.22, navy, 48)
  ball(a, 11.27, b, 0.598, lemon)
  post(a, 12.21, b, 0.062, 1.95, cream)
  box(a + 0.947, 12.74, b, 1.87, 0.78, 0.045, rose)
  // Porcelain teacups, enamel trim and a central teapot.
  roundBase(88, 16, 7.3)
  ball(88, 1.99, 16, 1.86, cream, 1.62)
  post(88, 3.39, 16, 1.18, 0.22, sea, 24)
  ball(88, 3.72, 16, 0.38, lemon)
  add(new T.TorusGeometry(0.95, 0.18, 8, 28), sea, 89.66, 2, 16)
  line([86.8, 1.38, 16], [85.26, 3.11, 16], 0.34, cream, 16)
  for (let i = 0; i < 8; i++) {
    const t = (i * p) / 4,
      x = 88 + 5.17 * sin(t),
      z = 16 + 5.17 * cos(t),
      m = paints[i % 4]
    post(x, 0.536, z, 1.49, 0.19, m, 32)
    add(new T.CylinderGeometry(1.136, 0.831, 1.01, 32, 1, true), cream, x, 1.123, z)
    add(new T.CylinderGeometry(1.085, 0.781, 1.01, 32, 1, true, 0, -tau), m, x, 1.123, z)
    ring(x, 1.627, z, 1.11, 0.064, m)
    ring(x, 0.931, z, 0.931, 0.046, lemon)
    ring(x, 1.106, z, 0.78, 0.118, m)
    post(x, 1, z, 0.081, 0.92, steel)
    post(x, 1.46, z, 0.281, 0.064, sea)
    add(new T.TorusGeometry(0.321, 0.093, 8, 24), m, x + 1.15 * sin(t), 1.23, z + 1.15 * cos(t), t - p / 2)
    for (let j = 0; j < 16; j++)
      ball(x + 1.044 * cos((j * p) / 8), 1.285, z + 1.044 * sin((j * p) / 8), 0.095, m)
  }
  // Roofed bumper-car rink. Bent collector poles touch the overhead mesh.
  const floor = mat(0x483e38, { metalness: 0.53, roughness: 0.32 })
  footing(95, -21, 22, 0.21, 11, floor)
  box(95, 5, -21, 23, 0.23, 12, sea)
  box(95, 4.79, -21, 22.94, 0.18, 11.97, cream)
  for (const s of [-1, 1]) {
    box(95, 0.42, -21 + s * 5.44, 22, 0.44, 0.24, ink)
    box(95 + s * 10.92, 0.42, -21, 0.26, 0.44, 11, ink)
    for (let j = -2; j <= 2; j++) {
      const x = 95 + j * 5.4
      post(x, 2.4, -21 + s * 5.4, 0.124, 4.8, red)
      box(x, 4.47, -21 + s * 5.4, 1.22, 0.39, 0.15, lemon)
      line([x, 3, -21 + s * 5.4], [x, 4.8, -21 + s * 3.4], 0.065, steel)
    }
  }
  for (let i = -20; i <= 20; i++)
    line([95 + i * 0.54, 4.27, -26.4], [95 + i * 0.54, 4.27, -15.6], 0.014, steel)
  for (let i = -10; i <= 10; i++)
    line([84.2, 4.26, -21 + i * 0.54], [105.8, 4.26, -21 + i * 0.54], 0.014, steel)
  for (let i = -3; i <= 3; i++)
    box(95 + i * 3, 4.61, -21, 0.17, 0.082, 9.67, i === -1 || i === 2 ? ink : amber)
  for (let i = 0; i < 10; i++) {
    const x = 87 + (i % 5) * 4 + 0.95 * (random() - 0.5),
      z = -23.49 + 5 * Math.floor(i / 5) + random() - 0.5,
      t = random() * tau,
      m = paints[i % 4]
    const X = (u) => x + sin(t) * u,
      Z = (u) => z + cos(t) * u
    ball(x, 0.44, z, 0.941, ink, 0.27, 1.22).rotation.y = t
    ball(x, 0.68, z, 0.841, m, 0.36, 1.063).rotation.y = t
    box(X(-0.32), 1.01, Z(-0.32), 1.05, 0.18, 0.56, ink, t)
    box(X(-0.61), 1.22, Z(-0.61), 1.04, 0.49, 0.16, navy, t)
    line([X(0.52), 0.85, Z(0.52)], [X(0.32), 1.3, Z(0.32)], 0.052, steel)
    ring(X(0.32), 1.3, Z(0.32), 0.207, 0.034, ink)
    line([X(-0.82), 0.76, Z(-0.82)], [X(-1.21), 4.26, Z(-1.21)], 0.021, steel)
    for (const s of [-1, 1])
      ball(X(0.86) + s * 0.33 * cos(t), 0.75, Z(0.86) - s * 0.33 * sin(t), 0.095, cream)
  }
  // Queue rails and shuttered service kiosks.
  for (let i = 0; i < 4; i++) fence(115 + (i % 2) * 1.58, -14 - i * 1.63, 12)
  for (let i = 0; i < 3; i++) fence(i % 2 ? 109 : 122.58, -14.815 - i * 1.63, 1.63, true)
  for (let i = 0; i < 5; i++) {
    const x = 114.8 + 4.26 * i
    footing(x, -25.6, 4.23, 3.07, 5, tile)
    box(x, 3.11, -25.6, 4.25, 0.19, 5.9, i % 2 ? wood : sea)
    box(x, 1.32, -23.07, 3.84, 2.64, 0.11, steel)
    for (let j = 0; j < 27; j++) box(x, 0.08 + j * 0.095, -23.01, 3.84, 0.025, 0.04, dark)
    box(x, 0.25, -22.97, 0.38, 0.08, 0.083, ink)
    box(x, 2.89, -23, 1.81, 0.077, 0.09, i === 3 ? amber : steel)
  }
  function bench(x, z) {
    block(x, z, 2.26, 0.72)
    for (const s of [-1, 1]) box(x + s * 0.87, 0.24, z, 0.093, 0.46, 0.62, steel)
    for (let i = -2; i <= 2; i++) box(x, 0.46, z + i * 0.131, 2.25, 0.061, 0.115, wood)
    for (let j = 0; j < 3; j++) box(x, 0.625 + j * 0.166, z - 0.314, 2.24, 0.14, 0.05, sea)
    for (const s of [-1, 1]) post(x + s * 0.87, 0.69, z - 0.362, 0.044, 0.77, steel)
  }
  for (const x of [84, 88, 99, 103, 111, 115, 125]) bench(x, 25)
  for (const x of [86, 90, 97, 101]) bench(x, -28.8)
  eastQuarter({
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
  })
}
