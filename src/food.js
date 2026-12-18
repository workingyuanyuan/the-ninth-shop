import * as T from 'three'

const cube = new T.BoxGeometry()
const plane = new T.PlaneGeometry()
const shapes = new Map()
function profile(points, sides = 16) {
  const key = [sides, ...points.flat()].join(',')
  if (!shapes.has(key)) {
    // Put the middle of a wrapped label on the front of the vessel.
    shapes.set(
      key,
      new T.LatheGeometry(
        points.map((p) => new T.Vector2(...p)),
        sides,
        -Math.PI,
      ),
    )
  }
  return shapes.get(key)
}
function kit(scene, block, bar) {
  let seed = bar ? 353 : 151
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function paint(w, h, base, draw, noise = 18) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.fillStyle = base
    g.fillRect(0, 0, w, h)
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    draw(g, w, h)
    const pixels = g.getImageData(0, 0, w, h)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = noise * (rand() - 0.5)
      for (let j = 0; j < 3; j++) pixels.data[i + j] += v
    }
    g.putImageData(pixels, 0, 0)
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 8
    return t
  }
  function text(g, s, x, y, size, color = '#301c12', max = 2000) {
    g.font = 'bold ' + size + 'px "Noto Serif CJK JP", "Yu Mincho", serif'
    g.fillStyle = color
    g.fillText(s, x, y, max)
  }
  function mat(color, roughness = 0.45, metalness = 0, opt = {}) {
    return new T.MeshStandardMaterial({ color, roughness, metalness, ...opt })
  }
  function print(map, strength = 0) {
    return mat(0xffffff, 0.55, 0, {
      map,
      emissiveMap: map,
      emissive: 0xffdbac,
      emissiveIntensity: strength,
    })
  }
  const oak = paint(512, 256, '#ac6b3a', (g, w, h) => {
    for (let i = 0; i < 950; i++) {
      g.beginPath()
      const y = h * rand(),
        x = w * rand() - 130
      g.moveTo(x, y)
      g.bezierCurveTo(x + 100, y - 6, x + 120, y + 5, x + 300, y)
      g.strokeStyle = rand() < 0.6 ? '#2a0e021c' : '#ffe8ac1c'
      g.lineWidth = 0.3 + rand() * 2
      g.stroke()
    }
  })
  const wood = mat(0xffead1, 0.29, 0, { map: oak }),
    dark = mat(0x765449, 0.49, 0, { map: oak }),
    brass = mat(0xc68841, 0.28, 0.68),
    steel = mat(0xc6c5ba, 0.31, 0.72),
    black = mat(0x211b19, 0.32, 0.26),
    red = mat(0xbc2714, 0.24),
    cream = mat(0xffebc9, 0.22),
    sauce = mat(0x3c1005, 0.15),
    bamboo = mat(0xf4c485),
    glass = mat(0x93b2b7, 0.09, 0.34, {
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    glow = mat(0xfff6ca, 0.4, 0, {
      emissive: bar ? 0xff9935 : 0xffefd2,
      emissiveIntensity: 4,
    })
  function tiles(n, m, base) {
    return print(
      paint(
        1024,
        512,
        '#756657',
        (g, w, h) => {
          for (let i = 0; i < n; i++)
            for (let j = 0; j < m; j++) {
              const x = (i * w) / n,
                y = (j * h) / m
              g.fillStyle = base
              g.fillRect(x + 1, y + 1, w / n - 2, h / m - 2)
              g.fillStyle = 'rgba(66,32,11,' + rand() * 0.15 + ')'
              g.fillRect(x + 1, y + 1, w / n - 2, h / m - 2)
              g.fillStyle = '#ffffff4d'
              g.fillRect(x + 1, y + 1, w / n - 2, 2)
            }
        },
        24,
      ),
    )
  }
  const wall = bar
    ? print(
        paint(
          512,
          256,
          '#cca675',
          (g, w, h) => {
            for (let i = 0; i < 1800; i++) {
              g.fillStyle = '#6937170a'
              g.beginPath()
              g.arc(rand() * w, rand() * h, rand() * 14, 0, Math.PI * 2)
              g.fill()
            }
          },
          44,
        ),
      )
    : tiles(36, 16, '#fff8de')
  const floor = bar ? dark : tiles(25, 24, '#ac9b85')
  function mesh(geo, m, x, y, z, w = 1, h = 1, d = 1) {
    const o = new T.Mesh(geo, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.castShadow = !m.transparent
    o.receiveShadow = true
    scene.add(o)
    return o
  }
  const box = (m, x, y, z, w, h, d) => mesh(cube, m, x, y, z, w, h, d)
  const face = (m, x, y, z, w, h, a = 0) => {
    const o = mesh(plane, m, x, y, z, w, h)
    o.rotation.y = a
    return o
  }
  const cyl = (m, x, y, z, r, h, n = 16) =>
    mesh(
      profile(
        [
          [0, -0.5],
          [1, -0.5],
          [1, 0.5],
          [0, 0.5],
        ],
        n,
      ),
      m,
      x,
      y,
      z,
      r,
      h,
      r,
    )
  function solid(m, x, y, z, w, h, d) {
    box(m, x, y, z, w, h, d)
    block(x, z, w, d)
  }
  const light = new T.PointLight(bar ? 0xff9b48 : 0xffe6bf, 7, 6)
  light.position.set(0.25, 2.23, -3.29)
  scene.add(light)
  if (bar) {
    for (let j = 0; j < 40; j++) box(dark, 0, 0.02, -0.0875 - j * 0.175, 7.5, 0.04, 0.172)
  } else box(floor, 0, 0.02, -3.5, 7.5, 0.04, 7)
  solid(wall, 0, 1.64, -6.94, 7.5, 3.28, 0.12)
  box(bar ? dark : cream, 0, 3.26, -3.5, 7.5, 0.16, 7)
  const frame = bar ? dark : black
  for (const s of [-1, 1]) {
    solid(wall, s * 3.69, 1.61, -3.45, 0.12, 3.22, 6.85)
    box(frame, s * 3.6, 0.15, -3.5, 0.055, 0.23, 6.8)
    solid(frame, s * 2.35, 0.34, -0.105, 2.8, 0.62, 0.16)
    for (let j = 0; j < 22; j++)
      box(bar ? wood : red, s * (1.02 + j * 0.124), 0.34, -0.016, 0.104, 0.59, 0.024)
    for (const x of [1, 2.34, 3.6]) box(frame, s * x, 1.54, -0.11, 0.11, 1.85, 0.2)
    face(glass, s * 2.33, 1.49, -0.11, 2.64, 1.72)
    box(frame, s * 2.33, 0.67, -0.104, 2.78, 0.09, 0.2)
    box(frame, s * 2.33, 2.13, -0.104, 2.78, 0.05, 0.14)
    for (let j = 0; j < 13; j++)
      box(frame, s * (1.1 + 0.207 * j), bar ? 1.5 : 2.26, -0.156, 0.024, bar ? 1.65 : 0.23, 0.04)
    if (bar) {
      box(dark, s * 3.59, 0.64, -3.52, 0.08, 1.18, 6.64)
      box(wood, s * 3.53, 1.23, -3.52, 0.12, 0.065, 6.64)
      for (let j = 0; j < 6; j++) box(dark, s * 3.55, 2.18, -0.37 - j * 1.26, 0.15, 1.92, 0.13)
    }
  }
  box(frame, 0, 2.87, -0.135, 7.5, 0.94, 0.27)
  box(bar ? dark : red, 0, 2.42, 0.35, 7.49, 0.09, 1.14)
  for (let j = 0; j < 11; j++) box(frame, j * 0.7 - 3.5, 2.35, 0.34, 0.056, 0.076, 1.1)
  box(frame, 0, 2.33, 0.89, 7.48, 0.13, 0.067)
  const board = paint(
    2048,
    256,
    bar ? '#361c15' : '#ffefc9',
    (g, w, h) => {
      const ink = bar ? '#ffd899' : '#b81e0f'
      g.strokeStyle = ink
      g.lineWidth = 5
      g.strokeRect(10, 10, w - 20, h - 20)
      if (bar) {
        text(g, '炭火焼', 330, 130, 78, ink)
        text(g, '居 酒 屋', 885, 135, 92, ink)
        text(g, '燈', 1220, 125, 204, ink)
        text(g, '地 酒', 1710, 130, 78, ink)
        g.fillStyle = '#982413'
        g.fillRect(1350, 149, 46, 46)
        text(g, '燈', 1373, 171, 36, ink)
      } else {
        for (let i = 0; i < 2; i++) {
          const x = i ? 1816 : 232
          g.fillStyle = ink
          g.beginPath()
          g.arc(x, 128, 91, 0, Math.PI * 2)
          g.fill()
          text(g, '旭', x, 127, 125, '#fff3c9')
        }
        text(g, '自家製麺', 510, 131, 63)
        text(g, '中 華 そ ば', 1000, 130, 135, ink)
        text(g, '旭', 1430, 124, 188, ink)
        text(g, '餃 子', 1610, 132, 62)
      }
    },
    30,
  )
  face(print(board, bar ? 0.5 : 0.8), 0, 2.91, 0.004, 7.4, 0.84)
  const sticks = (x, y, z) => {
    cyl(cream, x, y + 0.065, z, 0.05, 0.13)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4
      const o = box(
        bamboo,
        x + 0.03 * Math.sin(a),
        y + 0.17,
        z + 0.03 * Math.cos(a),
        0.007,
        0.21 + rand() * 0.04,
        0.007,
      )
      o.rotation.z = -0.21 * Math.sin(a)
    }
    cyl(sauce, x - 0.14, y + 0.055, z, 0.038, 0.11)
    cyl(red, x - 0.14, y + 0.12, z, 0.029, 0.025)
    box(red, x - 0.116, y + 0.127, z, 0.06, 0.012, 0.019)
    cyl(cream, x + 0.105, y + 0.04, z, 0.026, 0.08)
    cyl(steel, x + 0.105, y + 0.085, z, 0.026, 0.014)
  }
  const dish = (x, y, z, r = 0.1) => {
    mesh(
      profile(
        [
          [0, 0],
          [0.58, 0],
          [1, 0.34],
          [0.95, 0.38],
          [0.53, 0.17],
          [0, 0.17],
        ],
        20,
      ),
      cream,
      x,
      y,
      z,
      r,
      r,
      r,
    )
    cyl(sauce, x, y + 0.019, z, r * 0.47, 0.002)
    for (let i = 0; i < 2; i++) box(bamboo, x, y + 0.004, z + r + 0.023 + i * 0.01, 0.218, 0.007, 0.007)
  }
  function menu(x, y, z, a = 0) {
    const labels = bar
      ? ['焼鳥', '冷奴', '枝豆', '唐揚げ', '刺身盛り', 'だし巻き', '生ビール', '熱燗']
      : ['中華そば', '味玉そば', '肉そば', 'ワンタン麺', 'つけ麺', '焼餃子', '半炒飯', 'ビール']
    const map = paint(1024, 512, '#473028', (g) => {
      labels.forEach((s, i) => {
        const x = 64 + i * 128
        g.fillStyle = i === 2 ? '#ffc694' : '#ffedc7'
        g.fillRect(x - 59, 5, 118, 502)
        ;[...s].forEach((c, j) => text(g, c, x, 50 + j * 68, 62))
        text(
          g,
          (bar ? [180, 380, 320, 620, 980, 560, 580, 480] : [750, 850, 980, 950, 900, 400, 380, 550])[i],
          x,
          456,
          43,
          '#a52311',
        )
      })
    })
    face(print(map, 0.15), x, y, z, 2.04, 1.02, a)
  }
  return {
    mat,
    print,
    paint,
    text,
    box,
    face,
    mesh,
    cyl,
    solid,
    rand,
    wood,
    dark,
    red,
    steel,
    brass,
    black,
    cream,
    sauce,
    bamboo,
    glow,
    sticks,
    dish,
    menu,
  }
}

export function ramen(scene, block) {
  const {
    print,
    paint,
    text,
    box,
    face,
    mesh,
    cyl,
    solid,
    red,
    steel,
    black,
    cream,
    sauce,
    glow,
    sticks,
    dish,
    menu,
  } = kit(scene, block, false)
  for (const z of [-1.43, -3.67, -5.93]) {
    box(steel, 0, 3.12, z, 3.12, 0.15, 0.36)
    for (const s of [-1, 1]) box(glow, 0, 3.035, z + s * 0.082, 3, 0.044, 0.06)
  }
  menu(-3.61, 2.17, -3.78, Math.PI / 2)
  menu(-1.8, 2.16, -6.86)

  // The ticket vendor sits just inside the left sliding panel.
  solid(cream, -1.78, 0.94, -0.54, 0.81, 1.8, 0.57)
  box(steel, -1.78, 0.92, -0.848, 0.76, 1.74, 0.05)
  const poster = paint(
    320,
    480,
    '#fff2c6',
    (g, w, h) => {
      g.fillStyle = '#bc2613'
      g.fillRect(0, 0, w, 105)
      text(g, '名物', 160, 55, 68, '#fff2c6')
      text(g, '中華そば', 160, 167, 66)
      for (const [r, ink] of [
        [102, '#c53417'],
        [96, '#fff1c9'],
        [82, '#8e4418'],
        [72, '#e49b40'],
      ]) {
        g.fillStyle = ink
        g.beginPath()
        g.ellipse(160, 299, r, r * 0.73, 0, 0, Math.PI * 2)
        g.fill()
      }
      for (let i = 0; i < 3; i++) {
        g.fillStyle = i === 0 ? '#ffe2a0' : '#b8552a'
        g.beginPath()
        g.arc(115 + i * 42, 281 + i * 10, 23, 0, Math.PI * 2)
        g.fill()
      }
      text(g, '七五〇円', 160, 420, 49, '#b2220a')
    },
    38,
  )
  face(print(poster, 0.36), -1.78, 1.25, -0.25, 0.68, 1.02)
  const tickets = paint(512, 576, '#372c20', (g) => {
    text(g, '食 券', 256, 44, 60, '#ffdf90')
    const row = ['中華そば', '味玉', '肉そば', 'つけ麺', '餃子', '半炒飯', 'ビール', '替玉']
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 4; i++) {
        const x = i * 126 + 68,
          y = 112 + j * 60
        g.fillStyle = ['#fbd98f', '#fcf0d6', '#b7e2dd', '#efae88'][i]
        g.fillRect(x - 58, y - 25, 116, 49)
        text(g, row[j] + ['', '大', '小', '特'][i], x, y - 7, 22, '#362310', 114)
        text(g, '¥' + ([750, 120, 980, 900, 400, 380, 550, 160][j] + [0, 100, -50, 150][i]), x, y + 14, 15)
      }
  })
  face(print(tickets, 1), -1.78, 1.355, -0.88, 0.69, 0.78, Math.PI)
  box(black, -1.68, 0.74, -0.89, 0.36, 0.076, 0.08)
  box(steel, -1.68, 0.69, -0.92, 0.39, 0.04, 0.13)
  box(red, -2.02, 0.75, -0.9, 0.11, 0.09, 0.08)
  box(black, -1.78, 0.38, -0.88, 0.65, 0.29, 0.05)
  for (let j = 0; j < 7; j++) box(steel, -1.78, 0.265 + j * 0.037, -0.92, 0.6, 0.012, 0.042)

  // Continuous L counter and fixed pedestal seats.
  solid(sauce, 2.02, 0.51, -2.9, 0.55, 0.94, 4.4)
  solid(sauce, -0.58, 0.51, -5.52, 5.85, 0.94, 0.54)
  box(red, 2.02, 1, -2.89, 0.83, 0.09, 4.48)
  box(red, -0.54, 1, -5.54, 5.95, 0.09, 0.82)
  box(steel, 1.603, 0.978, -2.89, 0.016, 0.028, 4.47)
  box(steel, -0.54, 0.978, -5.125, 5.93, 0.028, 0.016)
  box(steel, 1.57, 0.24, -2.89, 0.04, 0.04, 4.47)
  box(steel, -0.54, 0.24, -5.09, 5.93, 0.04, 0.04)
  function stool(x, z) {
    block(x, z, 0.4, 0.4)
    cyl(black, x, 0.065, z, 0.176, 0.05)
    cyl(steel, x, 0.36, z, 0.05, 0.56)
    cyl(steel, x, 0.625, z, 0.187, 0.04)
    mesh(
      profile(
        [
          [0.186, 0],
          [0.196, 0.026],
          [0.195, 0.079],
          [0.169, 0.1],
          [0, 0.102],
        ],
        24,
      ),
      red,
      x,
      0.645,
      z,
    )
  }
  for (let j = 0; j < 5; j++) {
    const z = -1.19 - j * 0.85
    stool(1.25, z)
    sticks(2.15, 1.045, z)
    if (j % 2) dish(1.83, 1.045, z)
  }
  for (let j = 0; j < 6; j++) {
    const x = 1.23 - j * 0.865
    stool(x, -4.73)
    sticks(x, 1.045, -5.71)
    if (j !== 3) dish(x, 1.045, -5.35)
  }
  for (const z of [-2.21, -3.63]) {
    solid(cream, -2.98, 0.76, z, 1.2, 0.084, 0.75)
    box(red, -2.98, 0.702, z, 1.18, 0.045, 0.74)
    for (const s of [-1, 1]) box(steel, -2.98 + s * 0.47, 0.38, z, 0.09, 0.7, 0.54)
    sticks(-3.32, 0.802, z)
    dish(-2.79, 0.802, z)
  }
  solid(red, -2.05, 0.27, -2.92, 0.46, 0.46, 2.48)
  box(sauce, -1.85, 0.59, -2.92, 0.09, 0.63, 2.47)
  // Stainless cook line, extractor, stockpots and stacked bowls.
  solid(steel, 3.25, 0.49, -3.61, 0.73, 0.9, 6.4)
  solid(steel, -0.28, 0.49, -6.56, 6.35, 0.9, 0.6)
  for (let j = 0; j < 9; j++) {
    box(black, j * 0.685 - 3, 0.64, -6.238, 0.63, 0.49, 0.035)
    box(steel, j * 0.685 - 3, 0.64, -6.21, 0.6, 0.47, 0.032)
    box(black, j * 0.685 - 3, 0.8, -6.17, 0.32, 0.028, 0.057)
  }
  box(steel, 3.16, 2.82, -3.86, 0.92, 0.66, 4.45)
  box(black, 2.68, 2.52, -3.86, 0.07, 0.078, 4.5)
  box(glow, 2.97, 2.47, -3.86, 0.09, 0.045, 3.87)
  for (let j = 0; j < 5; j++) {
    const z = -1.94 - j * 0.86
    cyl(black, 3.22, 0.96, z, 0.292, 0.04)
    cyl(steel, 3.22, 1.19, z, 0.243, 0.42, 28)
    cyl(steel, 3.22, 1.404, z, 0.26, 0.026, 28)
    cyl(black, 3.22, 1.44, z, 0.063, 0.06)
    for (const s of [-1, 1]) box(black, 3.22, 1.29, z + s * 0.267, 0.134, 0.038, 0.096)
  }
  for (const y of [1.46, 1.98]) {
    box(steel, 1.32, y, -6.64, 3.94, 0.045, 0.45)
    for (let j = 0; j < 9; j++)
      for (let k = 0; k < 4; k++)
        mesh(
          profile(
            [
              [0.052, 0],
              [0.092, 0.045],
              [0.11, 0.11],
              [0.1, 0.112],
              [0.08, 0.061],
              [0, 0.033],
            ],
            14,
          ),
          cream,
          j * 0.406 - 0.32,
          y + 0.023 + k * 0.034,
          -6.64,
        )
  }
}

export function izakaya(scene, block) {
  const {
    mat,
    print,
    paint,
    text,
    box,
    face,
    mesh,
    cyl,
    solid,
    rand,
    wood,
    dark,
    red,
    brass,
    black,
    cream,
    glow,
    sticks,
    dish,
    menu,
  } = kit(scene, block, true)
  const indigo = mat(0x131a32, 0.95)
  const cloth = paint(
    1024,
    256,
    '#1c2845',
    (g, w, h) => {
      for (let i = 0; i < 5; i++) text(g, '炭火と地酒'[i], 102 + i * 205, 134, 112, '#eee2c1')
      for (let j = 0; j < 2; j++) {
        g.fillStyle = '#dcd2bf'
        g.fillRect(0, 220 + j * 9, w, 3)
      }
      for (let i = 0; i < w; i += 21) {
        const shade = g.createLinearGradient(i, 0, i + 21, 0)
        shade.addColorStop(0, '#00000038')
        shade.addColorStop(0.63, '#ffffff0e')
        shade.addColorStop(1, '#00000038')
        g.fillStyle = shade
        g.fillRect(i, 0, 21, h)
      }
    },
    35,
  )
  const fabric = print(cloth, 0.21)
  fabric.side = T.DoubleSide
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.457
    const panel = plane.clone()
    const uv = panel.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + j) / 5)
    mesh(panel, fabric, x, 2.139 + rand() * 0.019, 0.258, 0.447, 0.392, 1).rotation.z = 0.025 * (rand() - 0.5)
    for (const s of [-1, 1]) box(indigo, x + s * 0.147, 2.33, 0.249, 0.068, 0.13, 0.033)
  }
  box(wood, 0, 2.365, 0.25, 2.56, 0.038, 0.038)
  const paper = paint(512, 384, '#fc4020', (g, w, h) => {
    text(g, '酒', 256, 200, 148, '#260c08')
    for (let y = 0; y < h; y += 9) {
      g.fillStyle = '#520c0077'
      g.fillRect(0, y, w, 2)
    }
    const shade = g.createLinearGradient(0, 0, 0, h)
    shade.addColorStop(0, '#3c0000cc')
    shade.addColorStop(0.48, '#ffd38a26')
    shade.addColorStop(1, '#3c0000cc')
    g.fillStyle = shade
    g.fillRect(0, 0, w, h)
  })
  const lantern = print(paper, 2.6)
  for (const x of [-3.19, -1.48, 1.48, 3.19]) {
    cyl(black, x, 2.24, 0.587, 0.012, 0.18)
    mesh(
      profile(
        [
          [0.103, -0.31],
          [0.173, -0.245],
          [0.21, -0.15],
          [0.216, 0],
          [0.21, 0.15],
          [0.173, 0.245],
          [0.103, 0.31],
        ],
        28,
      ),
      lantern,
      x,
      1.86,
      0.587,
    )
    for (const s of [-1, 1]) cyl(black, x, 1.86 + s * 0.31, 0.587, 0.107, 0.063)
  }
  for (const z of [-1.28, -3.25, -5.22]) {
    box(dark, 0, 3.08, z, 7.2, 0.23, 0.19)
    for (const x of [-2.43, 2.28]) {
      cyl(black, x, 2.71, z, 0.012, 0.51)
      cyl(brass, x, 2.454, z, 0.084, 0.092)
      cyl(glow, x, 2.28, z, 0.216, 0.29, 12)
      for (const s of [-1, 1]) cyl(dark, x, 2.28 + s * 0.147, z, 0.227, 0.026, 12)
      for (let j = 0; j < 12; j++)
        box(
          wood,
          x + 0.217 * Math.sin((j * Math.PI) / 6),
          2.28,
          z + 0.217 * Math.cos((j * Math.PI) / 6),
          0.015,
          0.29,
          0.015,
        )
    }
  }
  menu(-3.48, 1.95, -3.5, Math.PI / 2)
  menu(3.48, 1.95, -3.5, -Math.PI / 2)
  const bottles = [mat(0x173926, 0.15), mat(0x501f08, 0.14), mat(0x1e2422, 0.11)]
  const labels = ['松', '龍', '月', '泉', '華'].map((s, i) =>
    print(
      paint(256, 128, ['#eddda3', '#ecd6bc', '#23426a', '#e09362', '#e9dccc'][i], (g) => {
        text(g, s, 126, 58, 74, i === 2 ? '#eee2b2' : '#211912')
        text(g, '純 米 酒', 128, 108, 17, '#ba371f')
      }),
      0.12,
    ),
  )
  function sake(x, y, z) {
    const i = Math.floor(rand() * 5),
      scale = 0.8 + rand() * 0.38
    mesh(
      profile(
        [
          [0.061, 0],
          [0.063, 0.24],
          [0.057, 0.267],
          [0.024, 0.31],
          [0.022, 0.404],
        ],
        10,
      ),
      bottles[i % 3],
      x,
      y,
      z,
      1,
      scale,
      1,
    )
    mesh(
      profile(
        [
          [0.064, 0.04],
          [0.064, 0.212],
        ],
        10,
      ),
      labels[i],
      x,
      y,
      z,
      1,
      scale,
      1,
    ).rotation.y = rand() - 0.5
    cyl(i % 2 ? red : brass, x, y + 0.403 * scale, z, 0.025, 0.04, 8)
  }
  solid(dark, 0, 0.5, -6.56, 7.2, 0.92, 0.59)
  box(wood, 0, 0.94, -6.56, 7.2, 0.083, 0.64)
  for (let i = 0; i < 7; i++) box(dark, i * 1.14 - 3.42, 2, -6.663, 0.082, 2.19, 0.37)
  for (let j = 0; j < 3; j++) {
    const y = 1.02 + j * 0.564
    box(wood, 0, y, -6.671, 7.18, 0.046, 0.402)
    box(glow, 0, y + 0.497, -6.787, 7.06, 0.04, 0.067)
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 5; k++) sake(i * 1.14 - 3.26 + k * 0.195, y + 0.023, -6.64 + rand() * 0.06)
  }
  for (const s of [-1, 1]) {
    for (const z of [-1.42, -3.38, -5.34]) {
      const x = s * 2.36
      solid(wood, x, 0.765, z, 1.62, 0.09, 0.8)
      for (const t of [-1, 1]) {
        box(dark, x + t * 0.585, 0.38, z, 0.13, 0.69, 0.65)
        solid(dark, x, 0.245, z + t * 0.648, 1.41, 0.41, 0.376)
        box(indigo, x, 0.464, z + t * 0.648, 1.44, 0.07, 0.39)
        for (const u of [-1, 1]) {
          dish(x + u * 0.38, 0.81, z + t * 0.21)
          cyl(cream, x + u * 0.55, 0.858, z + t * 0.15, 0.037, 0.096)
          cyl(black, x + u * 0.55, 0.907, z + t * 0.15, 0.03, 0.002)
        }
      }
      sticks(x + s * 0.54, 0.81, z)
      sake(x, 0.81, z)
    }
  }
}
