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
  wood.userData.surface = 'plank'
  dark.userData.surface = 'wood'
  if (bar) wall.userData.surface = 'plaster'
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
  // Ceramic rings, curved handles and food all use the same batchable meshes.
  const ball = new T.SphereGeometry(1, 10, 6)
  const oval = (m, x, y, z, w, h, d) => mesh(ball, m, x, y, z, w, h, d)
  const arc = (m, points, radius, steps = 9, sides = 5) =>
    mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        steps,
        radius,
        sides,
      ),
      m,
      0,
      0,
      0,
    )
  const porcelain = mat(0xfff6df, 0.21, 0, {
    map: paint(1024, 256, '#fffdf8', (g, w) => {
      g.strokeStyle = bar ? '#243761' : '#a62114'
      g.lineWidth = 4
      for (const y of [70, 111, 151, 192]) {
        g.beginPath()
        g.moveTo(0, y)
        g.lineTo(w, y)
        g.stroke()
      }
      for (const y of [75, 156])
        for (let i = 0; i < w; i += 32) {
          g.beginPath()
          g.moveTo(i, y + 30)
          for (const [dx, dy] of [
            [0, 2],
            [23, 2],
            [23, 21],
            [9, 21],
            [9, 11],
            [15, 11],
          ])
            g.lineTo(i + dx, y + dy)
          g.stroke()
        }
    }),
  })
  const worn = mat(0xffffff, 0.33, 0, {
    map: paint(
      1024,
      256,
      bar ? '#bc7a43' : '#bb2719',
      (g, w, h) => {
        if (bar) g.drawImage(oak.image, 0, 0, w, h)
        for (let j = 0; j < 600; j++) {
          const x = rand() * w,
            y = rand() * h
          g.strokeStyle = rand() < 0.5 ? '#4416002c' : '#ffebbc38'
          g.lineWidth = rand() * 0.85
          g.beginPath()
          if (j % 52 === 0) g.arc(x, y, 14 + rand() * 6, rand() * 3, 5 + rand())
          else {
            g.moveTo(x, y)
            g.lineTo(x + rand() * 48, y + rand() * 22 - 11)
          }
          g.stroke()
        }
      },
      13,
    ),
  })
  const spice = print(
    paint(256, 128, '#f4e5b7', (g, w) => {
      g.fillStyle = '#ac1e0c'
      for (const y of [4, 115]) g.fillRect(0, y, w, 8)
      text(g, bar ? '七味' : '胡椒', 128, 60, 40, '#372922')
      text(g, '特 選', 128, 94, 17, '#9e250f')
    }),
  )
  const sticks = (x, y, z) => {
    mesh(
      profile([
        [0, 0],
        [0.043, 0],
        [0.048, 0.012],
        [0.048, 0.123],
        [0.05, 0.13],
        [0.043, 0.13],
        [0.042, 0.057],
        [0, 0.057],
      ]),
      porcelain,
      x,
      y,
      z,
    )
    for (let j = 0; j < 17; j++) {
      const a = j * 2.4,
        r = 0.009 * Math.sqrt(j)
      const o = box(
        bamboo,
        x + r * Math.sin(a),
        y + 0.171 + rand() * 0.012,
        z + r * Math.cos(a),
        0.006,
        0.237,
        0.006,
      )
      o.rotation.set(r * 4 * Math.cos(a), a, -r * 4 * Math.sin(a))
    }
    mesh(
      profile([
        [0, 0],
        [0.035, 0],
        [0.039, 0.012],
        [0.034, 0.079],
        [0.019, 0.107],
        [0.019, 0.116],
      ]),
      sauce,
      x - 0.14,
      y,
      z,
    )
    cyl(red, x - 0.14, y + 0.12, z, 0.024, 0.024)
    box(red, x - 0.111, y + 0.124, z, 0.054, 0.013, 0.017).rotation.z = 0.15
    cyl(black, x - 0.093, y + 0.132, z, 0.004, 0.002, 8)
    cyl(spice, x + 0.105, y + 0.04, z, 0.026, 0.08).rotation.y = rand() - 0.5
    cyl(steel, x + 0.105, y + 0.085, z, 0.027, 0.014)
    for (let i = 0; i < 6; i++)
      cyl(black, x + 0.105 + 0.012 * Math.cos(i), y + 0.092, z + 0.012 * Math.sin(i), 0.002, 0.001, 5)
  }
  function pair(x, y, z, side = false) {
    for (const i of [-1, 1]) {
      const o = mesh(
        profile(
          [
            [0.0016, -0.117],
            [0.0037, 0.114],
            [0, 0.114],
          ],
          7,
        ),
        bamboo,
        x + (side ? 0 : i * 0.006),
        y + 0.004,
        z + (side ? i * 0.006 : 0),
      )
      if (side) o.rotation.z = Math.PI / 2
      else o.rotation.x = Math.PI / 2
    }
  }
  function dish(x, y, z, direction = 1, r = 0.074) {
    mesh(
      profile(
        [
          [0, 0],
          [0.48, 0],
          [0.56, 0.06],
          [0.94, 0.246],
          [1, 0.304],
          [0.95, 0.329],
          [0.74, 0.244],
          [0.49, 0.155],
          [0, 0.155],
        ],
        20,
      ),
      porcelain,
      x,
      y,
      z,
      r,
      r,
      r,
    )
    cyl(sauce, x, y + r * 0.175, z, r * 0.53, 0.002)
    pair(x, y, z + direction * 0.103, true)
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
    pair,
    oval,
    arc,
    worn,
    porcelain,
    glass,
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
    pair,
    oval,
    arc,
    worn,
    porcelain,
    menu,
    mat,
    rand,
    bamboo,
  } = kit(scene, block, false)
  const wheat = mat(0xffd571, 0.27),
    yolk = mat(0xff990b, 0.17),
    onion = mat(0x61a32e, 0.33)
  const seaweed = mat(0xffffff, 0.46, 0, { map: paint(128, 128, '#182618', () => {}, 67) })
  const broth = mat(0xffffff, 0.12, 0, {
    map: paint(
      512,
      512,
      '#a44b0f',
      (g, w) => {
        for (let j = 0; j < 1200; j++) {
          const x = w * rand(),
            y = w * rand(),
            r = rand() ** 5 * 11 + 1
          g.fillStyle = j % 5 ? '#fca62c94' : '#5a24078f'
          g.strokeStyle = '#ffdb8357'
          g.beginPath()
          g.arc(x, y, r, 0, Math.PI * 2)
          g.fill()
          g.stroke()
        }
      },
      30,
    ),
  })
  const belly = mat(0xffffff, 0.26, 0, {
    map: paint(
      256,
      256,
      '#a54e24',
      (g) => {
        for (let j = 0; j < 100; j++) {
          g.beginPath()
          g.strokeStyle = j < 45 ? '#e9a28240' : j < 76 ? '#ffdfa82b' : '#8b36151c'
          g.lineWidth = rand() * 13 + 2
          const radius = j < 45 ? rand() * 30 : j < 76 ? rand() * 10 : 10 + rand() * 14
          for (let i = 0; i < 150; i++) {
            const a = i * 0.12,
              r = radius + i * 0.85 + Math.sin(a * 2.2) * 8 + Math.cos(a * 5.1) * 4 + rand() * 12
            g.lineTo(128 + r * Math.sin(a), 128 + r * Math.cos(a))
          }
          g.stroke()
        }
      },
      58,
    ),
  })
  const round = new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2)
  const greenRing = new T.TorusGeometry(0.005, 0.0014, 3, 8)
  function serve(x, y, z, side = false) {
    mesh(
      profile(
        [
          [0, 0],
          [0.05, 0],
          [0.051, 0.012],
          [0.085, 0.031],
          [0.114, 0.075],
          [0.127, 0.106],
          [0.122, 0.107],
          [0.109, 0.078],
          [0.08, 0.036],
          [0, 0.025],
        ],
        32,
      ),
      porcelain,
      x,
      y,
      z,
    )
    const h = y + 0.088
    mesh(round, broth, x, h, z, 0.114, 1, 0.114)
    // Thin, partly submerged folds leave pools of oil visible at the edges.
    const flip = rand() < 0.5 ? -1 : 1
    for (let i = 0; i < 13; i++) {
      const path = []
      for (let j = 0; j <= 10; j++) {
        const a = j * 0.57 + i * 1.55,
          r = 0.003 + i * 0.003 + rand() * 0.036
        path.push([
          x + flip * (0.016 + r * Math.sin(a)),
          h + rand() * 0.014 - 0.003,
          z + 0.012 + r * 0.86 * Math.cos(a),
        ])
      }
      arc(wheat, path, 0.002, 22, 4)
    }
    for (const i of [-1, 1]) {
      const px = x + flip * (0.047 + i * 0.021),
        pz = z - 0.036 + i * 0.015
      cyl(sauce, px, h + 0.006 + i * 0.004, pz, 0.039, 0.008, 24)
      mesh(round, belly, px, h + 0.0102 + i * 0.004, pz, 0.038, 1, 0.038).rotation.y = i
      const ex = x - flip * (0.067 + i * 0.009),
        ez = z + 0.007 + i * 0.033
      oval(cream, ex, h + 0.005, ez, 0.026, 0.016, 0.033)
      oval(yolk, ex, h + 0.018, ez + 0.003, 0.017, 0.006, 0.019)
      box(seaweed, x + i * 0.03, h + 0.026, z - 0.082, 0.059, 0.091, 0.003).rotation.set(
        -0.38,
        i * 0.15,
        -i * 0.21,
      )
    }
    for (let j = 0; j < 23; j++) {
      const a = rand() * 6.28,
        r = rand() * 0.033
      mesh(
        greenRing,
        j % 4 ? onion : cream,
        x + flip * (0.032 + r * Math.cos(a)),
        h + 0.012 - r * 0.29 + rand() * 0.004,
        z + 0.045 + r * Math.sin(a),
      ).rotation.set(1 + rand(), rand(), a)
    }
    pair(x - (side ? 0.156 : 0), y, z + (side ? 0 : 0.155), !side)
    const sx = x + (side ? 0 : 0.155),
      sz = z + (side ? 0.155 : 0)
    oval(cream, sx, y + 0.012, sz, 0.024, 0.012, 0.038).rotation.y = side ? Math.PI / 2 : 0
    oval(bamboo, sx, y + 0.021, sz, 0.019, 0.004, 0.029).rotation.y = side ? Math.PI / 2 : 0
    const handle = box(cream, sx - (side ? 0.085 : 0), y + 0.035, sz + (side ? 0 : 0.085), 0.019, 0.01, 0.142)
    handle.rotation.set(-0.32, side ? -Math.PI / 2 : 0, 0, 'YXZ')
  }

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
  box(worn, 2.02, 1, -2.89, 0.83, 0.09, 4.48)
  box(worn, -0.54, 1, -5.54, 5.95, 0.09, 0.82)
  box(steel, 1.603, 0.978, -2.89, 0.016, 0.028, 4.47)
  box(steel, -0.54, 0.978, -5.125, 5.93, 0.028, 0.016)
  box(steel, 1.57, 0.24, -2.89, 0.04, 0.04, 4.47)
  box(steel, -0.54, 0.24, -5.09, 5.93, 0.04, 0.04)
  function stool(x, z) {
    block(x, z, 0.4, 0.4)
    cyl(black, x, 0.065, z, 0.176, 0.05)
    cyl(steel, x, 0.097, z, 0.135, 0.026)
    cyl(black, x, 0.588, z, 0.078, 0.058)
    cyl(black, x, 0.67, z, 0.197, 0.006, 24)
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
    if (j % 2 === 0) serve(1.83, 1.045, z, true)
  }
  for (let j = 0; j < 6; j++) {
    const x = 1.23 - j * 0.865
    stool(x, -4.73)
    sticks(x, 1.045, -5.71)
    if (j % 2 === 0) serve(x, 1.045, -5.35)
    else if (j === 1) dish(x, 1.045, -5.35)
  }
  for (const z of [-2.21, -3.63]) {
    solid(cream, -2.98, 0.76, z, 1.2, 0.084, 0.75)
    box(red, -2.98, 0.702, z, 1.18, 0.045, 0.74)
    for (const s of [-1, 1]) box(steel, -2.98 + s * 0.47, 0.38, z, 0.09, 0.7, 0.54)
    sticks(-3.32, 0.802, z)
    serve(-2.79, 0.802, z)
    dish(-3.1, 0.802, z + 0.15)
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
    const height = 0.32 + 0.05 * (j % 3)
    cyl(steel, 3.22, 0.98 + height / 2, z, 0.243, height, 28)
    cyl(steel, 3.22, 0.994, z, 0.25, 0.017, 28)
    cyl(black, 3.22, 0.98 + height, z, 0.249, 0.009, 28)
    box(black, 2.88, 0.812, z, 0.022, 0.18, 0.8)
    for (const side of [-1, 1]) {
      cyl(steel, 2.845, 0.805, z + side * 0.17, 0.056, 0.063).rotation.z = Math.PI / 2
      box(red, 2.81, 0.821, z + side * 0.17, 0.012, 0.043, 0.012)
      box(steel, 3.22, 0.94 + height, z + side * 0.29, 0.142, 0.024, 0.026)
    }
    cyl(steel, 3.22, 0.994 + height, z, 0.26, 0.026, 28)
    cyl(black, 3.22, 1.03 + height, z, 0.063, 0.06)
    for (const s of [-1, 1]) box(black, 3.22, 0.94 + height, z + s * 0.267, 0.134, 0.038, 0.096)
  }
  for (const y of [1.46, 1.98]) {
    box(steel, 1.32, y, -6.64, 3.94, 0.045, 0.45)
    for (let j = 0; j < 9; j++)
      for (let k = 0; k < 2 + ((j * 7) % 4); k++)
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
          porcelain,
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
    oval,
    arc,
    worn,
    glass,
    porcelain,
    menu,
    bamboo,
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
  const glaze = mat(0xffffff, 0.23, 0, {
    map: paint(
      128,
      128,
      '#b65b1b',
      (g, w) => {
        for (let i = 0; i < 390; i++) {
          g.fillStyle = i % 3 ? '#ffb84857' : '#37110674'
          g.beginPath()
          g.arc(rand() * w, rand() * w, rand() * 6, 0, 6.29)
          g.fill()
        }
        for (let i = 0; i < 5; i++) {
          g.fillStyle = '#2408009c'
          g.fillRect(rand() * w, rand() * 50, rand() * 9, rand() * 90)
        }
      },
      68,
    ),
  })
  const leek = mat(0x90a438, 0.39),
    lemon = mat(0xffd431),
    beer = mat(0xe08b12, 0.17)
  const linen = mat(0xffffff, 0.82, 0, {
    map: paint(
      256,
      128,
      '#282e42',
      (g, w, h) => {
        g.strokeStyle = '#a9b7c42c'
        for (let j = -h; j < w + h; j += 12) {
          g.beginPath()
          g.moveTo(j, 0)
          g.lineTo(j + h, h)
          g.moveTo(j, 0)
          g.lineTo(j - h, h)
          g.stroke()
        }
      },
      35,
    ),
  })
  function skewers(x, y, z) {
    mesh(
      profile(
        [
          [0, 0],
          [0.74, 0],
          [0.97, 0.014],
          [1, 0.021],
          [0.973, 0.026],
          [0.87, 0.017],
          [0.71, 0.009],
          [0, 0.009],
        ],
        22,
      ),
      black,
      x,
      y,
      z,
      0.147,
      1,
      0.127,
    )
    for (let i = -1; i <= 1; i++) {
      const pz = z + i * 0.052
      box(bamboo, x, y + 0.031, pz, 0.249, 0.004, 0.004)
      for (let j = 0; j < 5; j++) {
        const px = x - 0.089 + j * 0.037
        if (j % 2 && i !== 0) {
          cyl(leek, px, y + 0.028, pz, 0.015, 0.032, 10).rotation.x = Math.PI / 2
          cyl(cream, px, y + 0.028, pz, 0.011, 0.033, 10).rotation.x = Math.PI / 2
        } else {
          const bite = oval(glaze, px, y + 0.032, pz + rand() * 0.005, 0.023, 0.021, 0.019 + rand() * 0.006)
          bite.rotation.set(rand() * 2, rand(), rand())
        }
      }
    }
    const wedge = new T.CylinderGeometry(0.034, 0.034, 0.019, 10, 1, false, 0, 1.96)
    mesh(wedge, lemon, x + 0.046, y + 0.025, z + 0.075)
    mesh(wedge, cream, x + 0.046, y + 0.035, z + 0.075, 0.9, 0.05, 0.9)
  }
  function mug(x, y, z) {
    cyl(beer, x, y + 0.074, z, 0.04, 0.127)
    cyl(cream, x, y + 0.147, z, 0.041, 0.022)
    for (let i = 0; i < 9; i++)
      oval(
        cream,
        x + 0.027 * Math.sin(i),
        y + 0.155,
        z + 0.027 * Math.cos(i),
        0.013,
        0.006 + rand() * 0.006,
        0.013,
      )
    mesh(
      profile(
        [
          [0, 0],
          [0.044, 0],
          [0.045, 0.012],
          [0.045, 0.164],
          [0.041, 0.164],
          [0.041, 0.013],
          [0, 0.013],
        ],
        18,
      ),
      glass,
      x,
      y,
      z,
    )
    arc(
      glass,
      [
        [x + 0.04, y + 0.125, z],
        [x + 0.08, y + 0.115, z],
        [x + 0.08, y + 0.055, z],
        [x + 0.04, y + 0.04, z],
      ],
      0.009,
    )
  }
  const bottles = [mat(0x173926, 0.15), mat(0x501f08, 0.14), mat(0x1e2422, 0.11)]
  const labels = ['青松', '昇龍', '朧月', '白泉', '雪華', '夕凪', '山霞', '黒潮'].map((s, i) =>
    print(
      paint(
        512,
        224,
        ['#eee3c6', '#dca880', '#1f385d', '#f0e3bb', '#eee0cf', '#85251b', '#e1deaf', '#222526'][i],
        (g, w, h) => {
          const ink = [2, 5, 7].includes(i) ? '#fff2cb' : '#18191b'
          g.strokeStyle = '#bd903b'
          g.lineWidth = 3
          g.strokeRect(5, 6, w - 10, h - 12)
          g.fillStyle = '#bd903b7a'
          g.beginPath()
          g.arc(282, 84, 58, 0, 6.29)
          g.fill()
          for (let j = 0; j < 5; j++) {
            g.beginPath()
            for (let k = 0; k <= w; k += 4) g.lineTo(k, 180 + j * 6 + Math.sin(k * 0.06 + i + j * 0.3) * 6)
            g.stroke()
          }
          text(g, s[0], 262, 56, 92, ink)
          text(g, s[1], 248, 136, 89, ink)
          text(g, ['純米吟醸', '本醸造', '大吟醸', '生原酒'][i % 4], 255, 194, 19, ink)
          g.fillStyle = '#b92315'
          g.fillRect(295, 140, 27, 28)
          text(g, '蔵', 308, 154, 21, '#fff3c0')
          for (const x of [94, 418]) {
            text(g, '日本酒　精米歩合' + (50 + i * 2) + '％', x, 66, 13, ink)
            text(g, 'アルコール分　十五度', x, 88, 12, ink)
            text(g, '東京 醸造元', x, 120, 16, ink)
          }
        },
        30,
      ),
      0.12,
    ),
  )
  function sake(x, y, z) {
    const i = Math.floor(rand() * labels.length),
      scale = 0.8 + rand() * 0.38,
      angle = rand() - 0.5 + (y < 1 ? Math.sign(-x) * 1.1 : 0)
    mesh(
      profile(
        [
          [0.056, 0],
          [0.063, 0.012],
          [0.063, 0.24],
          [0.057, 0.267],
          [0.024, 0.31],
          [0.022, 0.404],
        ],
        14,
      ),
      bottles[i % 3],
      x,
      y,
      z,
      1,
      scale,
      1,
    ).rotation.y = angle
    mesh(
      profile(
        [
          [0.064, 0.04],
          [0.064, 0.212],
        ],
        14,
      ),
      labels[i],
      x,
      y,
      z,
      1,
      scale,
      1,
    ).rotation.y = angle
    cyl(brass, x, y + 0.342 * scale, z, 0.024, 0.024, 12)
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
      solid(worn, x, 0.765, z, 1.62, 0.09, 0.8)
      for (const t of [-1, 1]) {
        box(dark, x + t * 0.585, 0.38, z, 0.13, 0.69, 0.65)
        solid(dark, x, 0.245, z + t * 0.648, 1.41, 0.41, 0.376)
        for (const u of [-1, 1]) {
          box(linen, x + u * 0.355, 0.464, z + t * 0.648, 0.686, 0.07, 0.385)
          box(indigo, x + u * 0.355, 0.482, z + t * 0.648, 0.69, 0.006, 0.389)
        }
        box(dark, x, 0.674, z + t * 0.341, 1.24, 0.093, 0.062)
        for (const u of [-1, 1]) {
          dish(x + u * 0.38, 0.81, z + t * 0.21, t)
          mesh(
            profile(
              [
                [0, 0],
                [0.025, 0],
                [0.026, 0.006],
                [0.032, 0.013],
                [0.036, 0.07],
                [0.037, 0.081],
                [0.034, 0.082],
                [0.031, 0.066],
                [0, 0.061],
              ],
              12,
            ),
            porcelain,
            x + u * 0.55,
            0.81,
            z + t * 0.15,
          )
          cyl(black, x + u * 0.55, 0.879, z + t * 0.15, 0.03, 0.002)
        }
      }
      sticks(x + s * 0.54, 0.81, z)
      sake(x + s * 0.221, 0.81, z)
      skewers(x, 0.81, z - 0.074)
      mug(x - 0.077, 0.81, z + 0.176)
    }
  }
}
