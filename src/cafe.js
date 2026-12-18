import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export function cafe(scene, block) {
  let seed = 713
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const pi = Math.PI
  function paint(w, h, draw, noise = 0) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    draw(g, w, h)
    if (noise) {
      const img = g.getImageData(0, 0, w, h),
        d = img.data
      for (let i = 0; i < d.length; i += 4) {
        const v = noise * (rand() - 0.5)
        d[i] += v
        d[i + 1] += v
        d[i + 2] += v
      }
      g.putImageData(img, 0, 0)
    }
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
    return tex
  }
  const mat = (color, roughness = 0.65, metalness = 0, opt = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...opt })
  function grain(g, x, y, w, h) {
    for (let i = 0; i < 500; i++) {
      g.fillStyle = rand() < 0.4 ? '#ffbe7017' : '#1f0a0018'
      g.fillRect(x + w * rand(), y + h * rand(), w * (rand() - 0.5), h * 0.012 * rand())
    }
  }
  const walnut = paint(
    512,
    256,
    (g, w, h) => {
      g.fillStyle = '#855239'
      g.fillRect(0, 0, w, h)
      for (let j = 0; j < 6; j++) grain(g, 0, 0, w, h)
      for (let i = 0; i < 100; i++) {
        g.strokeStyle = '#270a0018'
        g.beginPath()
        const y = rand() * h
        g.moveTo(0, y)
        g.bezierCurveTo(130, y - 12, 310, y + 14, 512, y)
        g.stroke()
      }
    },
    18,
  )
  const wood = mat(0xffffff, 0.35, 0, { map: walnut }),
    dark = mat(0x936f5f, 0.42, 0, { map: walnut })
  const brass = mat(0xc69550, 0.29, 0.77),
    iron = mat(0x241f1c, 0.38, 0.55),
    silver = mat(0xc7c4ba, 0.24, 0.82)
  const china = mat(0xfff2cf, 0.19),
    coffee = mat(0x291107, 0.12)
  const leather = mat(0x752f2b, 0.41, 0, {
    map: paint(
      128,
      128,
      (g) => {
        g.fillStyle = 'white'
        g.fillRect(0, 0, 128, 128)
      },
      32,
    ),
  })
  const wall = mat(0xffffff, 0.87, 0, {
    map: paint(
      768,
      512,
      (g, w, h) => {
        g.fillStyle = '#d8be98'
        g.fillRect(0, 0, w, h)
        for (let i = 0; i < 2800; i++) {
          g.fillStyle = '#60452106'
          g.beginPath()
          g.arc(rand() * w, rand() * h, rand() * 17, 0, 2 * pi)
          g.fill()
        }
        const a = g.createLinearGradient(0, 0, 0, h)
        a.addColorStop(0, '#35160073')
        a.addColorStop(0.15, '#38170000')
        a.addColorStop(0.6, '#39150000')
        a.addColorStop(1, '#251800aa')
        g.fillStyle = a
        g.fillRect(0, 0, w, h)
      },
      26,
    ),
  })
  const clear = mat(0x9ebdbb, 0.1, 0.3, {
    transparent: true,
    opacity: 0.095,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const glow = mat(0xffdd96, 0.25, 0, { emissive: 0xffbe6b, emissiveIntensity: 3 })
  const cube = new T.BoxGeometry(),
    sphere = new T.SphereGeometry(1, 16, 10),
    plane = new T.PlaneGeometry()
  function mesh(geo, m, x, y, z, w = 1, h = 1, d = 1) {
    const obj = new T.Mesh(geo, m)
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.castShadow = !m.transparent && geo !== plane && m !== glow
    obj.receiveShadow = true
    scene.add(obj)
    return obj
  }
  const box = (m, x, y, z, w, h, d) => mesh(cube, m, x, y, z, w, h, d)
  const soft = (m, x, y, z, w, h, d, r = 0.02) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
  const ball = (m, x, y, z, w, h = w, d = w) => mesh(sphere, m, x, y, z, w, h, d)
  const cyl = (m, x, y, z, r, h, b = r, n = 24) => mesh(new T.CylinderGeometry(r, b, h, n), m, x, y, z)
  const ring = (m, x, y, z, r, t) => {
    const a = mesh(new T.TorusGeometry(r, t, 6, 28), m, x, y, z)
    a.rotation.x = pi / 2
    return a
  }
  const print = (m, x, y, z, w, h, angle = -pi / 2) => {
    const a = mesh(plane, m, x, y, z, w, h)
    a.rotation.y = angle
    return a
  }
  function label(g, t, x, y, size, color = '#ffda92') {
    g.fillStyle = color
    g.font = 'bold ' + size + 'px "Noto Serif CJK JP","Yu Mincho",serif'
    g.fillText(t, x, y)
  }
  // Inlaid oak parquet. Bake contact shade at fixed furniture locations.
  const floorMap = paint(
    1792,
    2048,
    (g, w, h) => {
      g.fillStyle = '#352013'
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 14; i++)
        for (let j = 0; j < 16; j++) {
          g.save()
          g.translate(i * 128 + 64, j * 128 + 64)
          if ((i + j) % 2) g.rotate(pi / 2)
          for (let k = -2; k < 2; k++) {
            g.fillStyle = ['#936647', '#815238', '#9e7251', '#75482e', '#865736'][Math.floor(rand() * 5)]
            g.fillRect(-63.5, k * 32, 127, 31)
            grain(g, -64, k * 32, 128, 31)
          }
          g.restore()
        }
      function shade(x, z, a, b) {
        g.save()
        g.translate((x - 4) * 256, z * 256)
        g.scale(a * 256, b * 256)
        let p = g.createRadialGradient(0, 0, 0, 0, 0, 1)
        p.addColorStop(0, '#1e0d06e0')
        p.addColorStop(1, '#1e0d0600')
        g.fillStyle = p
        g.fillRect(-1, -1, 2, 2)
        g.restore()
      }
      for (let z = 1.6; z < 7; z += 0.45) shade(9, z, 0.95, 0.9)
      for (let x = 4.25; x < 8; x += 0.4) shade(x, 7.6, 0.8, 0.9)
      for (const [x, z] of [
        [5.2, 6.8],
        [6.95, 6.8],
        [5.6, 1.45],
      ])
        shade(x, z, 0.85, 0.85)
      for (let z = 2; z < 6.7; z += 0.94) shade(8.2, z, 0.45, 0.45)
      for (let i = 0; i < 8; i += 0.25) {
        shade(4, i, 0.5, 0.5)
        shade(11, i, 0.85, 0.65)
        shade(i + 4, 0, 0.5, 0.5)
        shade(i + 4, 8, 0.7, 0.7)
      }
    },
    19,
  )
  wood.userData.surface = 'plank'
  dark.userData.surface = 'wood'
  wall.userData.surface = 'plaster'
  box(mat(0xffffff, 0.46, 0, { map: floorMap }), 7.5, 0.01, 4, 7, 0.03, 8)
  box(wall, 7.5, 3.58, 4, 7, 0.14, 8)
  box(wall, 10.93, 1.8, 4, 0.14, 3.6, 8)
  box(wall, 7.5, 1.8, 7.93, 7, 3.6, 0.14)
  block(10.93, 4, 0.14, 8)
  block(7.5, 7.93, 7, 0.14)
  for (const z of [0.22, 2.96, 5.12, 7.76]) box(dark, 7.5, 3.41, z, 6.8, 0.21, 0.16)
  for (const x of [4.22, 7.47, 10.71]) box(wood, x, 3.43, 4, 0.16, 0.15, 7.7)
  for (const y of [0.12, 1.22, 3.26]) {
    box(dark, 7.5, y, 7.8, 7, 0.13, 0.12)
    box(dark, 10.8, y, 4, 0.12, 0.13, 8)
  }
  // Both street elevations share the same stepped sill and transom joinery.
  function windows(front, start, end, n) {
    const beam = (m, a, y, w, h, d, s = 0.1) =>
      front ? box(m, 4 + s, y, a, d, h, w) : box(m, a, y, s, w, h, d)
    let w = end - start,
      c = (start + end) / 2
    if (front) block(4.1, c, 0.2, w + 0.115)
    else block(c, 0.1, w, 0.2)
    beam(wall, c, 0.235, w, 0.47, 0.15)
    beam(dark, c, 0.11, w, 0.18, 0.2)
    beam(wood, c, 0.47, w, 0.075, 0.32)
    beam(dark, c, 3.22, w, 0.65, 0.2)
    for (const y of [2.49, 2.92, 3.49]) beam(wood, c, y, w, 0.085, 0.25)
    beam(brass, c, 2.455, w, 0.014, 0.26)
    for (let i = 0; i <= n; i++) {
      const a = start + (i * w) / n,
        edge = i === 0 || i === n
      beam(dark, a, 1.48, edge ? 0.115 : 0.056, 2.96, 0.2)
      beam(wood, a, 1.52, edge ? 0.062 : 0.025, 2.78, 0.227)
      if (i === n) break
      const b = a + w / n / 2
      beam(clear, b, 1.47, w / n - 0.055, 1.94, 0.005)
      beam(clear, b, 2.7, w / n - 0.055, 0.34, 0.005)
      beam(wood, b, 2.7, 0.027, 0.35, 0.11)
      beam(dark, b, 0.55, w / n, 0.07, 0.14)
      if (front) beam(wood, b, 1.06, w / n, 0.041, 0.12)
    }
  }
  windows(false, 4.1, 10.9, 6)
  windows(true, 0.1, 3.05, 3)
  windows(true, 4.95, 7.9, 3)
  box(dark, 4.1, 3, 4, 0.23, 1.03, 1.9)
  box(wood, 4.1, 2.47, 4, 0.28, 0.105, 2.02)
  box(brass, 4.1, 0.031, 4, 0.2, 0.012, 1.8)
  const sign = mat(0xffffff, 0.49, 0, {
    map: paint(
      1536,
      256,
      (g, w, h) => {
        g.fillStyle = '#34201a'
        g.fillRect(0, 0, w, h)
        grain(g, 0, 0, w, h)
        g.strokeStyle = '#bf914f'
        g.lineWidth = 3
        g.strokeRect(13, 13, w - 26, h - 26)
        label(g, '珈 琲', 232, 96, 62)
        label(g, 'C O F F E E', 232, 176, 32)
        label(g, '喫 茶　夕 凪', 768, 124, 131)
        label(g, '純喫茶', 1300, 96, 54)
        label(g, 'since 1972', 1300, 176, 35)
      },
      14,
    ),
    emissive: 0x392315,
  })
  sign.emissiveMap = sign.map
  box(wood, 3.966, 3.07, 4, 0.147, 0.69, 4)
  print(sign, 3.89, 3.07, 4, 3.9, 0.65)
  for (const z of [2.6, 4, 5.4]) {
    box(iron, 3.8, 3.47, z, 0.44, 0.035, 0.035)
    cyl(brass, 3.61, 3.42, z, 0.041, 0.1, 0.135)
    ball(glow, 3.61, 3.36, z, 0.078, 0.03, 0.078)
  }
  const decal = mat(0xffffff, 0.51, 0, {
    transparent: true,
    depthWrite: false,
    map: paint(512, 320, (g) => {
      g.strokeStyle = '#f4dc9d'
      g.lineWidth = 4
      g.beginPath()
      g.ellipse(256, 160, 238, 136, 0, 0, pi * 2)
      g.stroke()
      label(g, '純 喫 茶', 256, 84, 44)
      label(g, '夕 凪', 256, 162, 90)
      label(g, 'Y U N A G I', 256, 240, 30)
    }),
  })
  print(decal, 4.088, 1.58, 1.575, 0.74, 0.46)
  print(decal, 4.088, 1.58, 6.425, 0.74, 0.46)
  // Banquette with separate fluted cushions
  box(dark, 6.03, 0.207, 7.5, 3.72, 0.39, 0.69)
  box(brass, 6.03, 0.316, 7.152, 3.72, 0.012, 0.009)
  block(6.03, 7.5, 3.72, 0.7)
  for (let i = 0; i < 22; i++)
    soft(leather, 4.25 + i * 0.169, 0.813, 7.72, 0.168, 0.75, 0.19, 0.049).rotation.x = 0.105
  for (let i = 0; i < 4; i++) soft(leather, 4.63 + i * 0.93, 0.444, 7.43, 0.925, 0.135, 0.58, 0.048)
  function seat(x, z, side) {
    block(x, z, 0.5, 0.5)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        box(wood, x + a * 0.185, 0.24, z + b * 0.181, 0.041, 0.435, 0.041)
        if (b === side)
          box(wood, x + a * 0.185, 0.626, z + b * 0.208, 0.04, 0.49, 0.04).rotation.x = side * 0.12
      }
    for (const sign of [-1, 1]) {
      box(wood, x + 0.185 * sign, 0.221, z, 0.023, 0.033, 0.362)
      box(wood, x, 0.194, z + 0.181 * sign, 0.37, 0.033, 0.023)
      for (const t of [-1, 1]) {
        cyl(brass, x + 0.185 * sign, 0.049, z + 0.181 * t, 0.029, 0.034, 0.028, 8).rotation.y = pi / 8
        cyl(brass, x + 0.185 * sign, 0.195, z + 0.202 * t, 0.006, 0.004, 0.006, 8).rotation.x = pi / 2
      }
    }
    soft(wood, x, 0.405, z, 0.45, 0.065, 0.446)
    soft(leather, x, 0.46, z, 0.445, 0.093, 0.442, 0.04)
    soft(wood, x, 0.794, z + side * 0.23, 0.464, 0.172, 0.046).rotation.x = side * 0.12
    soft(leather, x, 0.794, z + side * 0.204, 0.384, 0.139, 0.043).rotation.x = side * 0.12
  }
  const vessel = (points) =>
    new T.LatheGeometry(
      points.map((p) => new T.Vector2(...p)),
      24,
    )
  const saucer = vessel([
    [0, 0.001],
    [0.039, 0.001],
    [0.078, 0.013],
    [0.084, 0.019],
    [0.083, 0.022],
    [0.061, 0.014],
    [0.038, 0.009],
    [0, 0.009],
  ])
  const teacup = vessel([
    [0, 0.009],
    [0.029, 0.009],
    [0.03, 0.015],
    [0.042, 0.034],
    [0.049, 0.075],
    [0.05, 0.093],
    [0.047, 0.094],
    [0.043, 0.056],
    [0.034, 0.03],
    [0, 0.02],
  ])
  const loop = new T.TorusGeometry(0.024, 0.005, 6, 16)
  const foam = mat(0xffffff, 0.18, 0, {
    map: paint(
      256,
      256,
      (g, w, h) => {
        const c = g.createRadialGradient(128, 128, 5, 128, 128, 128)
        c.addColorStop(0, '#4e200d')
        c.addColorStop(0.86, '#6e3313')
        c.addColorStop(1, '#da9954')
        g.fillStyle = c
        g.fillRect(0, 0, w, h)
        for (let i = 0; i < 360; i++) {
          const a = rand() * pi * 2,
            r = 121 - rand() ** 3 * 30
          g.fillStyle = i % 3 ? '#f0c18390' : '#43170280'
          g.beginPath()
          g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rand() * 4, 0, pi * 2)
          g.fill()
        }
      },
      12,
    ),
  })
  const goldLine = new T.TorusGeometry(1, 0.014, 4, 24).rotateX(pi / 2)
  function plate(x, y, z, size = 1) {
    mesh(saucer, china, x, y, z, size, 1, size)
    const r = 0.081 * size
    mesh(goldLine, brass, x, y + 0.0216, z, r, r, r)
  }
  function cup(x, y, z, filled = true) {
    plate(x, y, z)
    mesh(teacup, china, x, y, z)
    mesh(goldLine, brass, x, y + 0.088, z, 0.05, 0.05, 0.05)
    mesh(loop, china, x, y + 0.057, z - 0.056).rotation.y = pi / 2
    if (filled) {
      mesh(new T.CircleGeometry(0.046, 24), foam, x, y + 0.082, z).rotation.x = -pi / 2
      box(silver, x - 0.059, y + 0.02, z + 0.024, 0.006, 0.003, 0.099).rotation.x = -0.08
      ball(silver, x - 0.059, y + 0.017, z - 0.032, 0.011, 0.003, 0.016)
    }
  }
  const custard = mat(0xffffff, 0.28, 0, {
      map: paint(
        128,
        128,
        (g, w, h) => {
          const hue = g.createLinearGradient(0, 0, 0, h)
          hue.addColorStop(0, '#c5742d')
          hue.addColorStop(0.19, '#f8c774')
          hue.addColorStop(0.88, '#ffdf9a')
          hue.addColorStop(1, '#e1a051')
          g.fillStyle = hue
          g.fillRect(0, 0, w, h)
          for (let i = 0; i < 130; i++) {
            g.fillStyle = '#8e470f40'
            g.fillRect(rand() * w, rand() * h, 1, 1)
          }
        },
        11,
      ),
    }),
    syrup = mat(0x89300b, 0.14),
    cherry = mat(0xc81511, 0.16)
  const rosette = []
  for (let i = 0; i <= 36; i++) {
    const a = i * 0.48,
      r = 0.018 * (1 - i / 36)
    rosette.push(new T.Vector3(r * Math.sin(a), 0.079 + i * 0.00087, r * Math.cos(a)))
  }
  const swirl = new T.TubeGeometry(new T.CatmullRomCurve3(rosette), 42, 0.008, 7)
  function pudding(x, y, z) {
    plate(x, y, z, 1.23)
    cyl(syrup, x, y + 0.012, z, 0.062, 0.005)
    cyl(custard, x, y + 0.04, z, 0.039, 0.054, 0.05)
    cyl(syrup, x, y + 0.068, z, 0.039, 0.006, 0.04)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4
      ball(
        syrup,
        x + 0.04 * Math.sin(a),
        y + 0.065,
        z + 0.04 * Math.cos(a),
        0.003,
        0.005 + rand() * 0.009,
        0.003,
      )
    }
    mesh(swirl, china, x, y, z)
    ball(cherry, x + 0.005, y + 0.117, z, 0.014)
    cyl(dark, x + 0.011, y + 0.145, z, 0.001, 0.037, 0.0014, 6).rotation.z = -0.34
    box(silver, x - 0.119, y + 0.006, z - 0.014, 0.008, 0.004, 0.118)
    ball(silver, x - 0.119, y + 0.005, z + 0.053, 0.015, 0.005, 0.022)
  }
  const crust = mat(0xa15221),
    butter = mat(0xffdf76, 0.27)
  const crumb = mat(0xffffff, 0.74, 0, {
    map: paint(
      256,
      256,
      (g, w, h) => {
        g.fillStyle = '#ebb466'
        g.fillRect(0, 0, w, h)
        for (let i = 0; i < 2800; i++) {
          g.fillStyle = i % 3 ? '#fef1c138' : '#86310047'
          g.beginPath()
          g.arc(rand() * w, rand() * h, 0.4 + rand() ** 4 * 5, 0, pi * 2)
          g.fill()
        }
        for (let i = 0; i < 5; i++) {
          g.fillStyle = '#81310038'
          g.fillRect(18 + 45 * i, 9 + rand() * 20, 6, 191 + rand() * 25)
        }
      },
      60,
    ),
  })
  function toast(x, y, z) {
    plate(x, y, z, 1.52)
    soft(crust, x, y + 0.032, z, 0.139, 0.041, 0.136, 0.012)
    soft(crumb, x, y + 0.051, z, 0.13, 0.006, 0.127, 0.003)
    soft(butter, x + 0.01, y + 0.059, z - 0.01, 0.034, 0.01, 0.031, 0.003).rotation.y = 0.33
    for (let i = 0; i < 11; i++)
      box(
        crumb,
        x - 0.072 - rand() * 0.019,
        y + 0.014,
        z + rand() * 0.082 - 0.041,
        0.002,
        0.003,
        0.004,
      ).rotation.y = rand() * 3
  }
  function sugar(x, y, z) {
    cyl(china, x, y + 0.05, z, 0.045, 0.1, 0.05)
    ball(china, x, y + 0.099, z, 0.05, 0.016, 0.05)
    ball(brass, x, y + 0.119, z, 0.012)
    box(silver, x, y + 0.11, z + 0.055, 0.006, 0.095, 0.011).rotation.x = 0.37
  }
  for (const [x, z] of [
    [5.2, 6.8],
    [6.95, 6.8],
    [5.6, 1.45],
  ]) {
    block(x, z, 1, 0.68)
    cyl(iron, x, 0.06, z, 0.2, 0.07, 0.304)
    cyl(iron, x, 0.38, z, 0.064, 0.62)
    cyl(brass, x, 0.114, z, 0.074, 0.037)
    soft(dark, x, 0.663, z, 0.95, 0.064, 0.62)
    soft(wood, x, 0.709, z, 1, 0.058, 0.68)
    cup(x - 0.158, 0.739, z + 0.14)
    pudding(x + 0.115, 0.739, z + 0.14)
    if (x < 6) toast(x - 0.174, 0.739, z - 0.147)
    sugar(x + 0.351, 0.739, z - 0.032)
    seat(x - 0.08, z - 0.613, -1)
    if (z < 2) seat(x + 0.063, z + 0.625, 1)
    else cup(x + 0.105, 0.739, z - 0.169)
  }
  // Service bar, kick plate and foot rail
  block(9, 4.16, 0.96, 5.12)
  box(dark, 9, 0.492, 4.16, 0.76, 0.95, 4.99)
  for (let i = 0; i < 8; i++) {
    const z = 1.99 + i * 0.62
    box(wood, 8.61, 0.518, z, 0.046, 0.773, 0.562)
    box(dark, 8.58, 0.516, z, 0.029, 0.685, 0.474)
    box(wood, 8.56, 0.516, z, 0.028, 0.65, 0.44)
    if (i % 2 === 0) box(brass, 8.468, 0.201, z, 0.291, 0.03, 0.03)
  }
  cyl(brass, 8.33, 0.204, 4.16, 0.019, 4.99).rotation.x = pi / 2
  soft(wood, 9, 0.98, 4.16, 0.96, 0.092, 5.12)
  box(brass, 8.514, 0.961, 4.16, 0.015, 0.013, 5.03)
  for (let i = 0; i < 5; i++) {
    const z = 2 + i * 0.94
    block(8.2, z, 0.42, 0.42)
    cyl(iron, 8.2, 0.059, z, 0.145, 0.068, 0.218)
    cyl(brass, 8.2, 0.38, z, 0.037, 0.61)
    ring(brass, 8.2, 0.274, z, 0.168, 0.012)
    for (const a of [0, pi / 2]) box(brass, 8.2, 0.274, z, 0.33, 0.013, 0.013).rotation.y = a
    cyl(dark, 8.2, 0.658, z, 0.209, 0.076, 0.145)
    cyl(leather, 8.2, 0.708, z, 0.212, 0.072)
    ball(leather, 8.2, 0.742, z, 0.211, 0.038, 0.211)
    ring(brass, 8.2, 0.687, z, 0.209, 0.004)
    if (i % 2 === 1) {
      cup(8.768, 1.026, z - 0.115)
      if (i === 1) toast(8.788, 1.026, z + 0.14)
      else pudding(8.798, 1.026, z + 0.14)
    } else sugar(9.14, 1.026, z)
  }
  block(10.56, 4.04, 0.68, 7.6)
  box(dark, 10.56, 0.452, 4.04, 0.56, 0.87, 7.56)
  box(wood, 10.55, 0.907, 4.04, 0.66, 0.064, 7.59)
  const colors = [0x683029, 0xa2814a, 0x214037, 0x584039, 0x3b4b55, 0xd0b685].map((c) => mat(c))
  for (let i = 0; i < 12; i++) {
    const z = 0.605 + i * 0.62
    box(wood, 10.26, 0.484, z, 0.047, 0.72, 0.593)
    ball(brass, 10.213, 0.72, z, 0.027)
  }
  box(dark, 10.836, 2.017, 4.12, 0.042, 2.156, 7.05)
  for (const z of [0.61, 2.67, 5.05, 7.62]) box(dark, 10.66, 2.016, z, 0.354, 2.18, 0.075)
  const beans = mat(0xffffff, 0.61, 0, {
    map: paint(
      256,
      1152,
      (g, w, h) => {
        g.fillStyle = '#f1d7ab'
        g.fillRect(0, 0, w, h)
        const names = [
          'モカ',
          'コロンビア',
          'ブラジル',
          'グアテマラ',
          'エチオピア',
          'マンデリン',
          'キリマンジャロ',
          'コスタリカ',
          'ブレンド',
        ]
        names.forEach((name, i) => {
          const y = i * 128
          g.strokeStyle = '#893815'
          g.lineWidth = 3
          g.strokeRect(6, y + 6, 244, 116)
          label(g, '夕 凪 珈 琲', 128, y + 31, 23, '#7b3117')
          label(g, name, 128, y + 68, 31, '#2f221d')
          label(g, '自 家 焙 煎    No. 0' + (i + 1), 128, y + 101, 16, '#82311a')
        })
      },
      25,
    ),
  })
  for (const y of [1.465, 1.939, 2.41, 3.084]) {
    box(wood, 10.643, y, 4.12, 0.39, 0.052, 7.05)
    box(brass, 10.439, y - 0.011, 4.12, 0.014, 0.012, 7.05)
    if (y > 3) break
    for (let i = 0; i < 9; i++) {
      const z = 0.805 + i * 0.21
      if (y > 2) {
        cyl(coffee, 10.63, y + 0.184, z, 0.084, 0.314)
        cyl(brass, 10.63, y + 0.35, z, 0.087, 0.039)
        const tag = plane.clone()
        const uv = tag.attributes.uv
        for (let k = 0; k < uv.count; k++) uv.setY(k, (8 - i + uv.getY(k)) / 9)
        mesh(tag, beans, 10.532, y + 0.177, z, 0.14, 0.075).rotation.y = -pi / 2
      } else cup(10.582, y + 0.026, z, false)
    }
    for (let i = 0; i < 30; i++) {
      let h = 0.205 + rand() * 0.19,
        z = 5.217 + i * 0.076
      box(colors[Math.floor(rand() * 6)], 10.649, y + 0.03 + h / 2, z, 0.247, h, 0.071)
      box(brass, 10.523, y + 0.082, z, 0.006, 0.008, 0.067)
      box(brass, 10.523, y + h - 0.016, z, 0.006, 0.013, 0.067)
    }
  }
  const menu = mat(0xffffff, 0.82, 0, {
    map: paint(
      1024,
      768,
      (g, w, h) => {
        g.fillStyle = '#1c302b'
        g.fillRect(0, 0, w, h)
        g.strokeStyle = '#cea56b'
        g.lineWidth = 4
        g.strokeRect(22, 22, w - 44, h - 44)
        label(g, '―　喫 茶  夕 凪　―', 512, 102, 66)
        const list = [
          'ブレンド珈琲',
          'モカ・マタリ',
          'カフェオレ',
          'クリームソーダ',
          '厚切りトースト',
          '自家製プリン',
        ]
        list.forEach((t, i) => {
          g.textAlign = 'left'
          label(g, t, 108, 221 + 86 * i, 49, '#fff4d5')
          g.textAlign = 'right'
          label(g, '¥ ' + [450, 550, 500, 600, 350, 400][i], 900, 221 + 86 * i, 48)
        })
      },
      28,
    ),
  })
  box(dark, 10.39, 2.154, 3.87, 0.106, 1.524, 2.004)
  print(menu, 10.331, 2.154, 3.87, 1.927, 1.445)
  // Copper kettles, grinder and china
  const copper = mat(0xb76739, 0.29, 0.69)
  for (const z of [2.15, 2.54, 2.93]) {
    cyl(iron, 10.47, 0.976, z, 0.147, 0.074)
    cyl(copper, 10.47, 1.138, z, 0.087, 0.26, 0.131)
    ring(brass, 10.47, 1.269, z, 0.089, 0.009)
    ball(copper, 10.47, 1.273, z, 0.088, 0.017, 0.088)
    ball(iron, 10.47, 1.304, z, 0.024)
    mesh(loop, iron, 10.47, 1.154, z + 0.122, 2.9, 2.9, 2.9).rotation.y = pi / 2
    cyl(copper, 10.47, 1.157, z - 0.139, 0.013, 0.221, 0.039).rotation.x = -0.52
  }
  box(iron, 9.078, 1.058, 6.233, 0.292, 0.064, 0.363)
  soft(colors[0], 9.11, 1.241, 6.239, 0.191, 0.355, 0.246)
  cyl(iron, 9.11, 1.473, 6.239, 0.124, 0.147, 0.06)
  cyl(brass, 9.11, 1.559, 6.239, 0.128, 0.027)
  cyl(silver, 8.989, 1.284, 6.239, 0.07, 0.111).rotation.z = pi / 2
  const dial = mat(0xffffff, 0.36, 0, {
    map: paint(
      256,
      256,
      (g, w, h) => {
        g.fillStyle = '#fff2ce'
        g.fillRect(0, 0, w, h)
        g.translate(128, 128)
        for (let i = -16; i <= 16; i++) {
          g.save()
          g.rotate(i * 0.142)
          g.fillStyle = '#302414'
          g.fillRect(-2, -116, 4, i % 4 === 0 ? 24 : 12)
          g.restore()
          if (i % 4 === 0)
            label(g, '' + (i / 4 + 5), 77 * Math.sin(i * 0.142), -77 * Math.cos(i * 0.142), 26, '#342213')
        }
        label(g, '粗　細', 0, 84, 19, '#822512')
      },
      14,
    ),
  })
  mesh(new T.CircleGeometry(0.065, 28), dial, 8.932, 1.284, 6.239).rotation.y = -pi / 2
  ring(brass, 8.931, 1.284, 6.239, 0.066, 0.006).rotation.set(0, -pi / 2, 0)
  box(brass, 8.906, 1.306, 6.249, 0.009, 0.056, 0.006).rotation.x = 0.44
  ball(iron, 8.917, 1.284, 6.239, 0.019, 0.032, 0.032)
  cyl(silver, 8.977, 1.131, 6.239, 0.063, 0.134, 0.048)
  ring(iron, 8.977, 1.198, 6.239, 0.064, 0.004)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 7; j++) cyl(china, 10.47, 0.954 + j * 0.021, 4.16 + i * 0.302, 0.127, 0.023, 0.094)
  function pendant(x, y, z, on = true) {
    cyl(iron, x, (3.5 + y) / 2, z, 0.008, 3.5 - y)
    cyl(brass, x, 3.49, z, 0.061, 0.042, 0.034)
    cyl(brass, x, y + 0.211, z, 0.029, 0.12)
    cyl(brass, x, y + 0.152, z, 0.045, 0.065, 0.127)
    ball(glow, x, y, z, 0.176, 0.178, 0.176)
    ring(brass, x, y - 0.026, z, 0.174, 0.004)
    if (on) {
      const light = new T.PointLight(0xffaa57, 5, 4)
      light.position.set(x, y - 0.155, z)
      scene.add(light)
    }
  }
  pendant(5.2, 2.09, 6.8)
  pendant(6.95, 2.09, 6.8)
  pendant(5.6, 2.1, 1.45, false)
  for (let i = 0; i < 4; i++) pendant(8.91, 2.135, 2.2 + i * 1.323, i === 1 || i === 3)
  // A small upright price card on each table
  const card = mat(0xffffff, 0.62, 0, {
    map: paint(
      320,
      448,
      (g, w, h) => {
        g.fillStyle = '#ecd8ac'
        g.fillRect(0, 0, w, h)
        g.strokeStyle = '#963f28'
        g.lineWidth = 5
        g.strokeRect(12, 12, 296, 424)
        label(g, '本日の珈琲', 160, 80, 46, '#652719')
        label(g, '☕', 160, 185, 102, '#652719')
        label(g, 'キリマンジャロ', 160, 294, 34, '#47251a')
        label(g, '¥ 5 0 0', 160, 370, 43, '#652719')
      },
      17,
    ),
  })
  for (const [x, z] of [
    [5.57, 6.96],
    [7.32, 6.96],
    [5.96, 1.62],
  ]) {
    box(dark, x, 0.759, z, 0.075, 0.039, 0.158)
    box(wood, x, 0.868, z, 0.008, 0.189, 0.139)
    print(card, x - 0.0045, 0.868, z, 0.131, 0.182)
  }
  // Letterpress travel prints
  for (let i = 0; i < 2; i++) {
    let x = 5.2 + i * 1.75
    box(dark, x, 2.123, 7.806, 0.902, 1.179, 0.08)
    const art = paint(
      512,
      672,
      (g, w, h) => {
        g.fillStyle = '#e9d9b4'
        g.fillRect(0, 0, w, h)
        g.save()
        g.beginPath()
        g.rect(40, 40, 432, 527)
        g.clip()
        g.fillStyle = i ? '#a5b6ac' : '#efb169'
        g.fillRect(0, 0, w, h)
        g.fillStyle = i ? '#c84830' : '#ffedaf'
        g.beginPath()
        g.arc(i ? 162 : 325, 212, 78, 0, pi * 2)
        g.fill()
        for (let j = 0; j < 5; j++) {
          g.fillStyle = ['#96745b', '#746352', '#40484a', '#273e40', '#1e302f'][j]
          g.beginPath()
          g.moveTo(0, h)
          for (let a = 0; a <= 512; a += 4)
            g.lineTo(a, 274 + 65 * j + Math.sin(a / 95 + j + i * 3) * 59 + rand() * 4)
          g.lineTo(w, h)
          g.fill()
        }
        g.restore()
        label(g, i ? '信 州　・　上 高 地' : '瀬 戸 内　・　夕 凪', 256, 612, 30, '#463327')
      },
      25,
    )
    print(mat(0xffffff, 0.66, 0, { map: art }), x, 2.123, 7.76, 0.848, 1.113, pi)
  }
  const face = paint(
    384,
    384,
    (g) => {
      g.fillStyle = '#e6dab2'
      g.fillRect(0, 0, 384, 384)
      for (let i = 1; i <= 12; i++)
        label(g, i, 192 + 145 * Math.sin((pi * i) / 6), 192 - 145 * Math.cos((pi * i) / 6), 37, '#2d1814')
      g.translate(192, 192)
      g.fillStyle = '#271818'
      g.rotate(2.35)
      g.fillRect(-6, -90, 12, 114)
      g.rotate(1.67)
      g.fillRect(-3, -131, 6, 162)
    },
    14,
  )
  cyl(dark, 9.133, 2.413, 7.784, 0.326, 0.1).rotation.x = pi / 2
  ring(brass, 9.133, 2.413, 7.727, 0.295, 0.015).rotation.x = pi / 2
  mesh(
    new T.CircleGeometry(0.291, 48),
    mat(0xffffff, 0.51, 0, { map: face }),
    9.133,
    2.413,
    7.722,
  ).rotation.y = pi
  const leaves = [0x466039, 0x253f26, 0x697431].map((c) => mat(c, 0.43))
  function plant(x, y, z, s) {
    cyl(colors[1], x, y + 0.181 * s, z, 0.198 * s, 0.362 * s, 0.137 * s)
    cyl(coffee, x, y + 0.367 * s, z, 0.189 * s, 0.016 * s)
    ring(colors[1], x, y + 0.344 * s, z, 0.2 * s, 0.018 * s)
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        t = 0.14 + rand() * 0.23,
        h = 0.37 + rand() * 0.72
      const v = new T.Vector3(t * Math.cos(a), h, t * Math.sin(a)).multiplyScalar(s)
      const stem = cyl(
        leaves[1],
        x + v.x / 2,
        y + 0.34 * s + v.y / 2,
        z + v.z / 2,
        0.005 * s,
        v.length(),
        0.009 * s,
        6,
      )
      stem.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize())
      const leaf = ball(leaves[i % 3], x + v.x, y + 0.34 * s + v.y, z + v.z, 0.076 * s, 0.19 * s, 0.016 * s)
      leaf.rotation.order = 'YXZ'
      leaf.rotation.y = pi / 2 - a
      leaf.rotation.x = 1.05 + rand() * 1.02
    }
  }
  for (const [x, z, s] of [
    [4.61, 0.613, 1.12],
    [4.49, 5.446, 0.89],
    [9.898, 0.646, 1.24],
  ]) {
    plant(x, 0.025, z, s)
    block(x, z, 0.409, 0.409)
  }
  plant(9.003, 1.027, 1.788, 0.423)
  plant(10.54, 0.942, 6.922, 0.382)
}
