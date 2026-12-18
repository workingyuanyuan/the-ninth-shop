import * as T from 'three'

const materials = new Map()
const cube = new T.BoxGeometry()
const plane = new T.PlaneGeometry()
const cylinders = new Map()
const up = new T.Vector3(0, 1, 0)
const steel = '#918f82',
  iron = '#343634',
  rubber = '#1b1c1c',
  chrome = '#c3c4bb'

function random(seed) {
  let n = ((seed + 1) * 123457) | 0
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}

function group(scene, x, y, z, yaw, name) {
  const g = new T.Group()
  g.name = name
  g.position.set(x, y, z)
  g.rotation.y = yaw ?? 0
  scene.add(g)
  return g
}

function mesh(g, geo, color, x, y, z) {
  if (typeof color === 'string') {
    const metal = [steel, iron, chrome].includes(color)
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({
          color,
          metalness: metal ? 0.55 : 0.07,
          roughness: metal ? 0.38 : 0.61,
        }),
      )
    color = materials.get(color)
  }
  const m = new T.Mesh(geo, color)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}

function box(g, c, x, y, z, w, h, d) {
  const m = mesh(g, cube, c, x, y, z)
  m.scale.set(w, h, d)
  return m
}

function cylinder(g, c, x, y, z, rt, rb, h, n = 12) {
  const key = [rt, rb, h, n].join(',')
  if (!cylinders.has(key)) cylinders.set(key, new T.CylinderGeometry(rt, rb, h, n))
  return mesh(g, cylinders.get(key), c, x, y, z)
}

function rod(g, c, r, a, b) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const dir = end.clone().sub(start)
  const center = start.lerp(end, 0.5)
  const m = cylinder(g, c, ...center, r, r, dir.length(), 5)
  m.quaternion.setFromUnitVectors(up, dir.normalize())
}

function artwork(key, w, h, draw, glow = 0) {
  if (!materials.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext('2d'))
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    materials.set(
      key,
      new T.MeshStandardMaterial({
        map,
        roughness: 0.36,
        emissiveMap: glow ? map : null,
        emissive: glow ? 0xffffff : 0,
        emissiveIntensity: glow,
      }),
    )
  }
  return materials.get(key)
}

function panel(g, mat, x, y, z, w, h) {
  const m = mesh(g, plane, mat, x, y, z)
  m.scale.set(w, h, 1)
  m.castShadow = false
  return m
}

function print(ctx, text, x, y, size, color, maxWidth, serif = false) {
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.font = 'bold ' + size + 'px ' + (serif ? '"Noto Serif CJK JP",serif' : '"Noto Sans CJK JP",sans-serif')
  ctx.fillText(text, x, y, maxWidth)
}

function weather(ctx, w, h, n) {
  const rand = random(15)
  for (let i = 0; i < n; i++) {
    const x = rand() * w,
      y = rand() * h
    ctx.fillStyle = rand() < 0.7 ? '#48230c33' : '#ffefd342'
    ctx.fillRect(x, y, rand() * 4, rand() * 3)
    if (i % 51 === 0) {
      ctx.fillStyle = '#6e250c11'
      ctx.fillRect(x, y, rand() * 3, rand() * 75)
    }
  }
  const dirt = ctx.createLinearGradient(0, h * 0.72, 0, h)
  dirt.addColorStop(0, '#45270900')
  dirt.addColorStop(1, '#45270955')
  ctx.fillStyle = dirt
  ctx.fillRect(0, 0, w, h)
}

function drinks(g, red) {
  // One atlas for the eight wraps, temperature rails and illuminated keys.
  const labels = artwork(
    'drinks',
    2048,
    208,
    (c) => {
      const cans = [
        ['珈琲', '#45261c', '#f9dca4', 'BLACK'],
        ['オレンジ', '#ee711f', '#ffeaa0', '果汁'],
        ['ラムネ', '#33a6af', '#fffde5', 'SODA'],
        ['コーラ', '#c12711', '#fff4dd', 'Cola'],
        ['レモン', '#f3cb3a', '#135d47', 'LEMON'],
        ['お茶', '#557034', '#fff4ba', '緑茶'],
        ['ミルク', '#f9f3e3', '#145692', 'MILK'],
        ['サイダー', '#0c538b', '#f5ffdf', '清涼飲料水'],
      ]

      for (const [i, [title, col, ink, sub]] of cans.entries()) {
        c.save()
        c.translate(i * 256 + 128, 0)
        c.fillStyle = col
        c.fillRect(-128, 0, 256, 160)
        c.fillStyle = ink
        for (const y of [7, 10, 149, 152]) c.fillRect(-128, y, 256, 1)
        for (let j = 0; j < 3; j++) {
          c.save()
          c.globalAlpha = 0.18
          c.beginPath()
          c.moveTo(-128, 100 + j * 10)
          c.bezierCurveTo(-80, 182 + j * 10, 60, 14 + j * 10, 128, 100 + j * 10)
          c.strokeStyle = ink
          c.lineWidth = 6
          c.stroke()
          c.restore()
        }
        c.beginPath()
        c.arc(0, 50, 27, 0, Math.PI * 2)
        c.fill()
        print(c, sub, 0, 56, 19, col, 48, true)
        print(c, title, 0, 109, 30, ink, 84, true)
        print(c, '250 ml', 0, 138, 13, ink, 56)
        c.fillStyle = ink
        c.fillRect(72, 67, 42, 68)
        c.fillStyle = col
        for (let j = 0; j < 15; j++) c.fillRect(77, 72 + j * 3, 32, 1 + (j % 2))
        for (let j = 0; j < 15; j++) c.fillRect(-106, 36 + j * 5, 39 - (j % 4) * 4, 2)
        const gloss = c.createLinearGradient(-65, 0, 65, 0)
        for (const [pos, color] of [
          [0, '#160802b0'],
          [0.31, '#fff9d342'],
          [0.43, '#ffffff00'],
          [0.8, '#250f0166'],
          [1, '#251200b0'],
        ])
          gloss.addColorStop(pos, color)
        c.fillStyle = gloss
        c.fillRect(-65, 0, 130, 160)
        c.restore()
      }
      for (const [i, title] of ['つめたい', 'あたたかい', '¥100', '売切'].entries()) {
        c.fillStyle = ['#105081', '#b33214', '#ffdc64', '#c62a13'][i]
        c.fillRect(i * 192, 160, 192, 48)
        print(c, title, 96 + i * 192, 196, 32, i === 2 ? '#341c0a' : '#fff', 167)
      }
    },
    0.73,
  )
  const wraps = cansGeometry()
  function cansGeometry() {
    // Place the label seam against the back wall.
    const can = new T.CylinderGeometry(0.035, 0.035, 1, 16, 1, true, Math.PI)
    return Array.from({ length: 12 }, (_, i) => {
      const tile = (i < 8 ? can : plane).clone()
      const uv = tile.attributes.uv
      for (let j = 0; j < uv.count; j++) {
        const u = uv.getX(j),
          v = uv.getY(j)
        if (i < 8) uv.setXY(j, (i * 256 + 2 + 252 * u) / 2048, (51 + 154 * v) / 208)
        else uv.setXY(j, ((i - 8) * 192 + 3 + 186 * u) / 2048, (3 + 42 * v) / 208)
      }
      return tile
    })
  }
  const backing = artwork(
    'can lighting',
    16,
    128,
    (c) => {
      const bg = c.createLinearGradient(0, 0, 0, 128)
      for (const [p, v] of [
        [0, '#95876c'],
        [0.15, '#fff4ca'],
        [0.65, '#fffff2'],
        [1, '#8d846c'],
      ])
        bg.addColorStop(p, v)
      c.fillStyle = bg
      c.fillRect(0, 0, 16, 128)
    },
    0.85,
  )
  const glass = new T.MeshStandardMaterial({
    color: 0xd6f8ff,
    transparent: true,
    opacity: 0.095,
    depthWrite: false,
    roughness: 0.13,
    metalness: 0.26,
  })
  for (const s of [-1, 1]) {
    box(g, steel, s * 0.53, 1.32, 0.42, 0.02, 0.766, 0.105)
    box(g, chrome, 0, 1.32 + s * 0.374, 0.42, 1.047, 0.018, 0.105)
  }
  for (let row = 0; row < 3; row++) {
    const y = 1.685 - row * 0.243
    panel(g, backing, 0, y - 0.083, 0.381, 1.04, 0.166)
    panel(g, glass, 0, y - 0.083, 0.464, 1.04, 0.166)
    box(g, chrome, 0, y - 0.204, 0.418, 1.04, 0.078, 0.084)
    box(g, iron, 0, y - 0.167, 0.422, 1.04, 0.005, 0.086)
    for (let i = 0; i < 10; i++) {
      const x = (i - 4.5) * 0.104
      const id = (Math.floor(i * 0.82) + row * 3 + (red ? 3 : 0)) % 8
      const h = id === 0 || id === 6 ? 0.105 : 0.135
      const can = mesh(g, wraps[id], labels, x, y - 0.158 + h / 2, 0.422)
      can.scale.y = h
      can.rotation.y = 0.1 * Math.sin(row + i * 7)
      cylinder(g, chrome, x, y - 0.161, 0.422, 0.035, 0.032, 0.006, 16)
      cylinder(g, chrome, x, y - 0.154 + h, 0.422, 0.032, 0.035, 0.008, 16)
      cylinder(g, steel, x, y - 0.149 + h, 0.422, 0.033, 0.033, 0.003, 16)
      const hot = row === 2 && i < 4
      mesh(g, wraps[hot ? 9 : 8], labels, x, y - 0.181, 0.461).scale.set(0.101, 0.023, 1)
      const button = cylinder(g, rubber, x, y - 0.216, 0.465, 0.036, 0.039, 0.011, 14)
      button.rotation.x = Math.PI / 2
      button.scale.z = 0.49
      box(g, steel, x, y - 0.216, 0.471, 0.057, 0.023, 0.007)
      mesh(g, wraps[i === 8 && row === 1 ? 11 : 10], labels, x, y - 0.216, 0.475).scale.set(0.051, 0.019, 1)
    }
  }
}

export function vending(scene, x, y, z, yaw, variant = 0) {
  const g = group(scene, x, y, z, yaw, 'vending')
  const red = Boolean(variant % 2)
  const enamel = red ? '#ad2a17' : '#dedac2',
    ink = red ? '#fff4d4' : '#126068'
  for (const a of [-0.45, 0.45]) box(g, iron, a, 0.04, 0, 0.14, 0.08, 0.7)
  box(g, enamel, 0, 0.95, -0.035, 1.2, 1.74, 0.63)
  box(g, iron, 0, 0.95, 0.284, 1.19, 1.73, 0.012)
  box(g, enamel, 0, 0.95, 0.318, 1.198, 1.735, 0.056)
  const door = artwork('door' + red, 1200, 1740, (c) => {
    c.fillStyle = enamel
    c.fillRect(0, 0, 1200, 1740)
    c.fillStyle = ink
    c.fillRect(0, 970, 1200, 9)
    c.fillRect(0, 987, 1200, 3)
    print(c, red ? '朝日飲料店' : 'すずかぜ飲料', 600, 77, 55, ink, 990, true)
    print(c, red ? 'コーヒー' : 'サイダー', 360, 1185, 128, ink, 620, true)
    print(c, red ? '純 喫 茶 の 味' : 'さ わ や か 天 然 水', 360, 1240, 30, ink, 600)
    print(c, '▼ 取 出 口 ▼', 413, 1368, 26, ink, 420)
    print(c, 'おつり', 1010, 1320, 24, ink, 166)
    weather(c, 1200, 1740, 28000)
  })
  panel(g, door, 0, 0.95, 0.347, 1.196, 1.732)
  box(g, steel, 0, 1.32, 0.354, 1.118, 0.805, 0.03)
  box(g, iron, 0, 1.32, 0.369, 1.08, 0.765, 0.02)
  drinks(g, red)
  for (const a of [-1, 1]) {
    const side = artwork('side' + red, 620, 1740, (c) => {
      c.fillStyle = enamel
      c.fillRect(0, 0, 620, 1740)
      for (const [i, ch] of [...(red ? 'コーヒー' : 'サイダー')].entries()) {
        c.save()
        c.translate(310, 394 + 210 * i)
        if (ch === 'ー') c.rotate(Math.PI / 2)
        print(c, ch, 0, 76, 204, ink, 310, true)
        c.restore()
      }
      weather(c, 620, 1740, 18000)
    })
    panel(g, side, a * 0.601, 0.95, -0.035, 0.62, 1.736).rotation.y = (a * Math.PI) / 2
    for (let i = 0; i < 9; i++) box(g, iron, a * 0.602, 0.19 + i * 0.016, -0.09, 0.004, 0.006, 0.32)
  }
  box(g, steel, 0.337, 0.688, 0.363, 0.36, 0.234, 0.04)
  box(g, iron, 0.337, 0.688, 0.385, 0.335, 0.216, 0.012)
  box(g, rubber, 0.266, 0.733, 0.395, 0.155, 0.059, 0.01)
  box(g, '#ba4120', 0.255, 0.732, 0.402, 0.056, 0.009, 0.006)
  cylinder(g, chrome, 0.43, 0.726, 0.404, 0.043, 0.043, 0.03, 20).rotation.x = Math.PI / 2
  box(g, rubber, 0.43, 0.726, 0.421, 0.007, 0.057, 0.005)
  box(g, '#c4511f', 0.43, 0.641, 0.411, 0.07, 0.023, 0.04)
  box(g, chrome, 0.26, 0.647, 0.399, 0.15, 0.038, 0.025)
  box(g, rubber, 0.26, 0.647, 0.414, 0.134, 0.011, 0.005)
  for (const [px, py, w, h] of [
    [-0.187, 0.315, 0.676, 0.213],
    [0.41, 0.421, 0.136, 0.116],
  ]) {
    box(g, steel, px, py, 0.363, w, h, 0.04)
    box(g, rubber, px, py, 0.387, w - 0.018, h - 0.018, 0.012)
    box(g, '#43433d', px, py + 0.009, 0.395, w - 0.033, h - 0.057, 0.012).rotation.x = -0.11
    box(g, chrome, px, py - h / 2, 0.389, w, 0.014, 0.035)
  }
  return g
}

const tire = new T.TorusGeometry(0.316, 0.021, 7, 36)
const rim = new T.TorusGeometry(0.293, 0.01, 5, 36)
const mudguard = new T.TorusGeometry(0.35, 0.015, 5, 20, Math.PI * 0.92)
export function bike(scene, x, y, z, yaw, paint = '#304d4c') {
  const g = group(scene, x, y, z, yaw, 'bike')
  const leather = '#512f21'
  for (const a of [-0.535, 0.535]) {
    mesh(g, tire, rubber, a, 0.337, 0)
    mesh(g, rim, chrome, a, 0.337, 0)
    mesh(g, mudguard, steel, a, 0.337, 0).rotation.z = a < 0 ? 0.29 : -0.52
    cylinder(g, steel, a, 0.337, 0, 0.028, 0.028, 0.136).rotation.x = Math.PI / 2
    for (let i = 0; i < 10; i++) {
      const dx = 0.291 * Math.sin((i * Math.PI) / 10),
        dy = 0.291 * Math.cos((i * Math.PI) / 10)
      rod(g, steel, 0.0017, [a + dx, 0.337 + dy, 0], [a - dx, 0.337 - dy, 0])
    }
  }
  rod(g, paint, 0.023, [-0.08, 0.304, 0], [-0.235, 0.837, 0])
  rod(g, chrome, 0.016, [-0.235, 0.837, 0], [-0.25, 0.914, 0])
  for (const level of [0, 0.1]) {
    rod(g, paint, 0.018, [-0.08 - level * 0.3, 0.31 + level, 0], [0.14, 0.367 + level, 0])
    rod(g, paint, 0.018, [0.14, 0.367 + level, 0], [0.404, 0.679 + level, 0])
  }
  rod(g, paint, 0.026, [0.45, 0.584, 0], [0.38, 0.852, 0])
  rod(g, chrome, 0.015, [0.38, 0.852, 0], [0.334, 1.042, 0])
  const saddle = new T.SphereGeometry(1, 10, 6)
  mesh(g, saddle, leather, -0.26, 0.92, 0).scale.set(0.117, 0.039, 0.102)
  mesh(g, saddle, leather, -0.18, 0.92, 0).scale.set(0.089, 0.027, 0.042)
  cylinder(g, steel, -0.08, 0.304, 0, 0.091, 0.091, 0.019, 20).rotation.x = Math.PI / 2
  box(g, steel, -0.309, 0.338, 0.05, 0.46, 0.089, 0.04).rotation.z = -0.065
  box(g, steel, -0.54, 0.739, 0, 0.41, 0.019, 0.142)
  for (const sign of [-1, 1]) {
    const s = sign * 0.049
    rod(g, paint, 0.012, [-0.535, 0.337, s], [-0.21, 0.765, s])
    rod(g, paint, 0.012, [-0.535, 0.337, s], [-0.08, 0.304, s])
    rod(g, steel, 0.007, [-0.535, 0.337, s], [-0.663, 0.739, s])
    rod(g, paint, 0.017, [0.535, 0.337, s], [0.45, 0.614, s])
    rod(g, chrome, 0.012, [0.334, 1.042, 0], [0.32, 1.109, sign * 0.19])
    rod(g, leather, 0.019, [0.32, 1.109, sign * 0.19], [0.18, 1.11, sign * 0.236])
    rod(
      g,
      chrome,
      0.012,
      [-0.08, 0.304, sign * 0.08],
      [-0.08 + sign * 0.113, 0.304 + sign * 0.1, sign * 0.08],
    )
    box(g, rubber, -0.08 + sign * 0.113, 0.304 + sign * 0.1, sign * 0.126, 0.074, 0.027, 0.094)
    rod(g, iron, 0.006, [0.535, 0.337, s], [0.639, 0.774, sign * 0.107])
  }
  box(g, iron, 0.627, 0.774, 0, 0.251, 0.012, 0.316)
  for (let i = 0; i <= 4; i++) {
    const t = i / 4,
      w = 0.125 + 0.029 * t,
      d = 0.158 + 0.03 * t,
      h = 0.774 + 0.235 * t
    for (const sign of [-1, 1]) {
      box(g, iron, 0.627, h, sign * d, w * 2, 0.006, 0.005)
      box(g, iron, 0.627 + sign * w, h, 0, 0.005, 0.006, d * 2)
    }
  }
  for (let i = 0; i < 9; i++) {
    const t = i / 4.5 - 1
    for (const sign of [-1, 1]) {
      rod(g, iron, 0.0025, [0.627 + 0.125 * t, 0.774, sign * 0.158], [0.627 + 0.154 * t, 1.009, sign * 0.188])
      rod(g, iron, 0.0025, [0.627 + sign * 0.125, 0.774, t * 0.158], [0.627 + sign * 0.154, 1.009, t * 0.188])
    }
  }
  rod(g, steel, 0.008, [-0.49, 0.336, 0.037], [-0.615, 0.006, 0.197])
  return g
}

export function ac(scene, x, y, z, yaw) {
  const g = group(scene, x, y, z, yaw, 'condenser')
  const paint = '#bcb59f'
  for (const a of [-0.264, 0.264]) box(g, steel, a, 0.03, 0, 0.096, 0.06, 0.335)
  box(g, paint, 0, 0.332, 0, 0.805, 0.544, 0.306)
  box(g, '#cec6ae', 0, 0.605, 0, 0.815, 0.019, 0.316)
  const grille = artwork('grille', 512, 512, (c) => {
    c.fillStyle = paint
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    c.fillStyle = '#232321'
    c.beginPath()
    c.arc(0, 0, 252, 0, Math.PI * 2)
    c.fill()
    for (let j = 0; j < 4; j++) {
      c.rotate(Math.PI / 2)
      c.fillStyle = '#484943'
      c.beginPath()
      c.ellipse(132, 30, 108, 59, 0.32, 0, 2 * Math.PI)
      c.fill()
    }
    c.strokeStyle = '#ada794'
    c.lineWidth = 4
    for (let r = 43; r < 256; r += 13) {
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.stroke()
    }
    c.fillStyle = '#aba592'
    for (let j = 0; j < 12; j++) {
      c.rotate(Math.PI / 6)
      c.fillRect(-3, 0, 6, 250)
    }
    c.translate(-256, -256)
    weather(c, 512, 512, 3800)
  })
  panel(g, grille, -0.126, 0.331, 0.155, 0.5, 0.5)
  cylinder(g, paint, -0.126, 0.331, 0.164, 0.048, 0.048, 0.02, 20).rotation.x = Math.PI / 2
  box(g, steel, 0.166, 0.332, 0.154, 0.005, 0.54, 0.004)
  box(g, '#325463', 0.284, 0.523, 0.155, 0.164, 0.042, 0.006)
  box(g, chrome, 0.284, 0.525, 0.159, 0.101, 0.009, 0.003)
  for (let i = 0; i < 8; i++) box(g, iron, 0.284, 0.144 + i * 0.018, 0.155, 0.15, 0.006, 0.004)
  for (let i = 0; i < 12; i++) box(g, iron, -0.404, 0.34, 0.111 - i * 0.02, 0.004, 0.41, 0.009)
  return g
}

export function cone(scene, x, y, z, yaw) {
  const g = group(scene, x, y, z, yaw, 'cone')
  box(g, rubber, 0, 0.023, 0, 0.38, 0.046, 0.38)
  const bands = [0.046, 0.294, 0.392, 0.489, 0.574, 0.7]
  for (let i = 1; i < bands.length; i++) {
    const a = bands[i - 1],
      b = bands[i]
    cylinder(g, i % 2 ? '#e1460f' : '#e9deca', 0, (a + b) / 2, 0, 0.16 - 0.19 * b, 0.16 - 0.19 * a, b - a, 16)
  }
  cylinder(g, iron, 0, 0.701, 0, 0.017, 0.017, 0.002)
  return g
}

const leaves = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.57 })
export function plant(scene, x, y, z, yaw, seed = 0) {
  const g = group(scene, x, y, z, yaw, 'plant')
  const rand = random(seed),
    scale = 0.72 + rand() * 0.57
  g.scale.setScalar(scale)
  const clay = ['#995134', '#75402c', '#6b7265', '#b29674'][Math.floor(rand() * 4)]
  cylinder(g, clay, 0, 0.103, 0, 0.146, 0.093, 0.206)
  cylinder(g, clay, 0, 0.206, 0, 0.154, 0.154, 0.044)
  cylinder(g, '#36261a', 0, 0.229, 0, 0.133, 0.133, 0.005)
  const positions = [],
    colors = [],
    indices = [],
    uvs = []
  const tall = rand() > 0.55
  const green = new T.Color(tall ? '#66732c' : '#386533')
  for (let i = 0; i < 52; i++) {
    const a = i * 2.39996,
      dx = Math.sin(a),
      dz = Math.cos(a),
      t = i / 52
    const reach = (0.23 - 0.147 * t) * (0.78 + rand() * 0.66)
    const height = (0.13 + t * (tall ? 0.57 : 0.31)) * (0.81 + 0.36 * rand())
    const width = (tall ? 0.021 : 0.048) * (0.58 + rand() * 0.72)
    const color = green.clone().offsetHSL(rand() * 0.064 - 0.032, 0, rand() * 0.124 - 0.057)
    const start = positions.length / 3
    // Fold along the midrib and arch the tip down past the outer leaves.
    for (let j = 0; j <= 4; j++) {
      const v = j / 4,
        r = 0.022 + reach * v
      const h = 0.218 + height * v + (0.088 + 0.093 * (1 - t)) * Math.sin(Math.PI * v)
      for (const k of [-1, 0, 1]) {
        const w = width * k * Math.sin(Math.PI * v)
        positions.push(r * dx - w * dz, h - Math.abs(w) * 0.39, r * dz + w * dx)
        uvs.push((k + 1) / 2, v)
        colors.push(...color.clone().multiplyScalar((k ? 0.75 : 1.28) * (0.44 + 0.68 * v)))
        if (j < 4 && k < 1) {
          const idx = start + 3 * j + k + 1
          indices.push(idx, idx + 1, idx + 3, idx + 1, idx + 4, idx + 3)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(g, geo, leaves, 0, 0, 0)
  return g
}
