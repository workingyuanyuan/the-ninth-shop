import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export function laundry(scene, block, animations) {
  shop(scene, block, false, animations)
}
export function barber(scene, block, animations) {
  shop(scene, block, true, animations)
}

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry(),
  globe = new T.SphereGeometry(1, 12, 8)
const half = Math.PI / 2
function shop(scene, block, salon, animations = []) {
  let seed = 673
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const mat = (color, roughness = 0.55, metalness = 0, opt = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...opt })
  function paint(w, h, draw, noise = 15, light = 0) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    draw(g, w, h)
    const pixels = g.getImageData(0, 0, w, h)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = (rand() - 0.5) * noise
      for (let k = 0; k < 3; k++) pixels.data[i + k] += v
    }
    g.putImageData(pixels, 0, 0)
    const map = new T.CanvasTexture(c)
    map.anisotropy = 8
    map.colorSpace = T.SRGBColorSpace
    return mat(0xffffff, 0.39, 0, {
      map,
      emissive: 0xffffff,
      emissiveIntensity: light,
      emissiveMap: light ? map : null,
    })
  }
  function rect(g, color, x, y, w, h) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function text(g, str, x, y, size, color, width, serif = salon) {
    g.font = 'bold ' + size + 'px ' + (serif ? '"Noto Serif CJK JP",serif' : '"Noto Sans CJK JP",sans-serif')
    g.fillStyle = color
    g.fillText(str, x, y, width)
  }
  function weather(g, w, h) {
    for (let i = 0; i < 800; i++)
      rect(g, '#26190a0b', rand() * w, rand() * h, rand() * 4, rand() ** 5 * h * 0.6)
    const shade = g.createLinearGradient(0, 0, 0, h)
    for (const [s, c] of [
      [0, '#2c190c52'],
      [0.13, '#45240000'],
      [0.84, '#321a0000'],
      [1, '#1f130453'],
    ])
      shade.addColorStop(s, c)
    rect(g, shade, 0, 0, w, h)
  }
  const cache = new Map()
  function shape(key, make) {
    if (!cache.has(key)) cache.set(key, make())
    return cache.get(key)
  }
  let group = scene
  function local(x, z, a, draw) {
    const prev = group
    group = new T.Group()
    prev.add(group)
    group.position.set(x, 0, z)
    group.rotation.y = a
    draw()
    group = prev
  }
  function mesh(geo, m, x, y, z, w = 1, h = 1, d = 1) {
    const obj = new T.Mesh(geo, m)
    obj.castShadow = !m.transparent && geo !== plane && m !== lamp
    obj.receiveShadow = true
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    group.add(obj)
    return obj
  }
  const box = (m, ...args) => mesh(cube, m, ...args)
  const soft = (m, x, y, z, w, h, d, r = 0.025) =>
    mesh(
      shape([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 1, r)),
      m,
      x,
      y,
      z,
    )
  const cyl = (m, x, y, z, r, h, n = 12) =>
    mesh(
      shape('c' + n, () => new T.CylinderGeometry(1, 1, 1, n)),
      m,
      x,
      y,
      z,
      r,
      h,
      r,
    )
  const disk = (...args) => {
    const o = cyl(...args)
    o.rotation.x = half
    return o
  }
  const ball = (m, x, y, z, r, h = r, d = r) => mesh(globe, m, x, y, z, r, h, d)
  const poster = (m, x, y, z, w, h, a = 0) => {
    const p = mesh(plane, m, x, y, z, w, h)
    p.rotation.y = a
    return p
  }
  const steel = mat(0xd2ccc2, 0.24, 0.68),
    black = mat(0x241f22, 0.4, 0.15),
    ivory = mat(0xf6e6c6, 0.29),
    red = mat(0xba4332, 0.32),
    blue = mat(0x25629b, 0.31),
    gold = mat(0xd4a361, 0.3, 0.61)
  const green = mat(0x345952, 0.4),
    accent = salon ? green : blue
  const lamp = mat(0xfff5dc, 0.25, 0, {
    emissive: salon ? 0xffdda2 : 0xd7f6ff,
    emissiveIntensity: 3,
  })
  const glass = mat(0x9ddae4, 0.08, 0.38, {
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const wall = paint(
    768,
    512,
    (g, w, h) => {
      rect(g, salon ? '#b8d6bb' : '#e3d6b5', 0, 0, w, h)
      weather(g, w, h)
    },
    28,
  )
  function tiles(nx, ny, floor = false) {
    return paint(
      nx * 48,
      ny * 48,
      (g, w, h) => {
        rect(g, '#887e68', 0, 0, w, h)
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < ny; j++) {
            const col = floor
              ? salon
                ? (i + j) % 2
                  ? '#e3ccac'
                  : '#486358'
                : i % 5 === 2 && j % 5 === 2
                  ? '#507791'
                  : '#cbc6b2'
              : salon
                ? '#83b59e'
                : j === 1 || j === ny - 2
                  ? '#376392'
                  : '#9abec4'
            const x = i * 48,
              y = j * 48
            rect(g, col, x, y, 47, 47)
            g.fillStyle = '#291303'
            g.globalAlpha = rand() * 0.11
            g.fillRect(x, y, 47, 47)
            g.globalAlpha = 1
            rect(g, '#ffffff40', x, y, 47, 1)
          }
        weather(g, w, h)
      },
      23,
    )
  }
  const floor = tiles(salon ? 18 : 30, salon ? 17 : 28, true),
    trim = tiles(16, 4),
    tileWall = tiles(48, 9)
  box(floor, 0, 0.02, -3.5, 7.5, 0.04, 7)
  box(wall, 0, 3.2, -3.5, 7.5, 0.12, 7)
  function partition(x, z, w, d) {
    box(wall, x, 1.59, z, w, 3.12, d)
    block(x, z, w, d)
  }
  partition(0, -6.93, 7.5, 0.14)
  box(tileWall, 0, 0.7, -6.84, 7.2, 1.32, 0.04)
  box(accent, 0, 1.39, -6.81, 7.2, 0.06, 0.06)
  for (const s of [-1, 1]) {
    partition(3.68 * s, -3.43, 0.14, 6.86)
    box(tileWall, s * 3.59, 0.7, -3.43, 0.04, 1.32, 6.85)
    box(accent, s * 3.56, 1.39, -3.43, 0.06, 0.06, 6.85)
    const x = s * 2.29
    block(s * 2.26, -0.11, 2.7, 0.22)
    box(trim, x, 0.32, -0.12, 2.64, 0.56, 0.22)
    box(accent, x, 0.63, -0.13, 2.66, 0.06, 0.26)
    for (const u of [0.96, 2.35, 3.55]) box(salon ? green : steel, s * u, 1.51, -0.107, 0.1, 1.7, 0.14)
    poster(glass, x, 1.5, -0.1, 2.56, 1.68)
    for (const y of [0.69, 2.08, 2.32]) box(accent, x, y, -0.099, 2.66, 0.05, 0.14)
    box(salon ? gold : steel, s * 0.936, 1.18, -0.091, 0.034, 2.36, 0.18)
  }
  box(accent, 0, 2.74, -0.15, 7.24, 0.8, 0.3)
  const sign = paint(
    2048,
    192,
    (g, w, h) => {
      const bg = salon ? '#173930' : '#f6e5ba',
        ink = salon ? '#ffdfa5' : '#164e80'
      rect(g, bg, 0, 0, w, h)
      for (const y of [10, 177]) rect(g, ink, 10, y, w - 20, 5)
      text(g, salon ? '理 髪　銀 座' : 'コインランドリー', 1024, 99, 145, ink, 1190)
      text(g, salon ? 'BARBER' : '24 H', 212, 96, 77, salon ? ink : '#c4422b', 355)
      text(g, salon ? 'Since 1963' : 'WASH & DRY', 1825, 97, 60, ink, 372)
      weather(g, w, h)
    },
    21,
    salon ? 0.42 : 1.25,
  )
  poster(sign, 0, 2.775, 0.012, 7.16, 0.67)
  for (const y of [2.417, 3.132]) box(salon ? gold : steel, 0, y, -0.02, 7.38, 0.045, 0.15)
  if (!salon) {
    for (let i = 0; i < 30; i++) {
      const m = i % 5 === 0 ? ivory : blue,
        x = (i - 14.5) * 0.244
      box(m, x, 2.36, 0.39, 0.244, 0.046, 0.84).rotation.x = 0.17
      box(m, x, 2.229, 0.801, 0.244, 0.138, 0.035)
    }
  } else {
    box(green, 0, 3.224, 0.16, 7.45, 0.119, 0.67)
    box(gold, 0, 3.18, 0.5, 7.45, 0.029, 0.03)
  }
  const hours = paint(
    384,
    224,
    (g, w, h) => {
      rect(g, '#fff0c7', 0, 0, w, h)
      text(g, '営業中', 192, 67, 83, '#b32e23', 330)
      text(g, salon ? '9:00 ― 19:30' : '24時間営業', 192, 166, 45, '#1f4559', 335)
    },
    12,
    0.25,
  )
  poster(hours, 1.336, 1.521, -0.075, 0.514, 0.3)
  for (const s of [-1, 1])
    box(black, 1.336 + s * 0.12, 1.865, -0.08, 0.006, 0.396, 0.006).rotation.z = s * 0.46
  const light = new T.PointLight(salon ? 0xffddb4 : 0xe6faff, 7, 6)
  light.position.set(0, 2.61, -3.18)
  scene.add(light)
  for (const x of [-1.85, 1.85])
    for (const z of [-1.62, -4.98]) {
      box(steel, x, 3.1, z, 1.56, 0.08, 0.31)
      for (const v of [-0.092, 0.092]) cyl(lamp, x, 3.037, z + v, 0.03, 1.48).rotation.z = half
    }
  if (salon) barbershop()
  else washroom()
  function bottle(x, y, z, i) {
    const m = [ivory, blue, green, red, gold][i % 5],
      h = 0.11 + 0.12 * rand(),
      r = 0.031 + rand() * 0.023
    cyl(m, x, y + h / 2, z, r, h)
    cyl(ivory, x, y + h * 0.51, z, r + 0.001, h * 0.48)
    cyl(m, x, y + h + 0.017, z, r * 0.47, 0.04)
    cyl(black, x, y + h + 0.041, z, r * 0.56, 0.023)
    if (i % 2 === 0) box(steel, x + 0.017, y + h + 0.058, z, 0.06, 0.009, 0.012)
  }
  function washroom() {
    const rim = mat(0xbcd3da, 0.14, 0.82),
      window = mat(0x183044, 0.09, 0.43, {
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
      aqua = mat(0x78aba9, 0.35)
    const panel = paint(
      512,
      112,
      (g, w, h) => {
        rect(g, '#233c4b', 0, 0, w, h)
        text(g, '全自動', 77, 35, 34, '#efe8cf', 141)
        text(g, '洗濯・乾燥', 77, 81, 22, '#efe8cf', 142)
        rect(g, '#151918', 170, 17, 156, 78)
        text(g, '0:30', 247, 58, 55, '#f98646', 140)
        for (let i = 0; i < 3; i++) rect(g, ['#81cdb1', '#eee2c6', '#de724d'][i], 353 + 49 * i, 22, 37, 67)
      },
      8,
      0.35,
    )
    const price = paint(
      1024,
      240,
      (g, w, h) => {
        rect(g, '#fff3ce', 0, 0, w, h)
        text(g, '洗濯  8kg  300円    /    乾燥  10分  100円', 512, 79, 66, '#275283', 930)
        rect(g, '#a83422', 49, 139, 926, 3)
        text(g, '毛布・ふとんも洗えます', 512, 190, 54, '#b93d27', 850)
      },
      14,
      0.48,
    )
    poster(price, 0, 2.588, -6.85, 3.09, 0.724)
    function machine(tall, i) {
      const height = tall ? 1.94 : 1.28,
        y = tall ? 1.01 : 0.607
      box(black, 0, 0.098, 0, 0.922, 0.116, 0.86)
      soft(i % 3 === 0 ? aqua : ivory, 0, height / 2 + 0.138, 0, 0.976, height, 0.968, 0.045)
      box(blue, 0, height - 0.05, 0.485, 0.946, 0.273, 0.026)
      poster(panel, -0.081, height - 0.047, 0.501, 0.641, 0.163)
      disk(steel, 0.342, height - 0.045, 0.525, 0.079, 0.063, 20)
      box(black, 0.342, height - 0.045, 0.558, 0.012, 0.089, 0.007).rotation.z = -0.54
      for (let j = 0; j < (tall ? 10 : 3); j++) box(steel, 0, 0.215 + 0.027 * j, 0.49, 0.731, 0.011, 0.012)
      disk(black, 0, y, 0.502, 0.393, 0.041, 32)
      disk(rim, 0, y, 0.526, 0.366, 0.047, 32)
      disk(black, 0, y, 0.551, 0.309, 0.019, 32)
      const first = group.children.length
      for (let j = -1; j <= 1; j++)
        ball(
          [red, ivory, blue, aqua][(j + i + 1) % 4],
          j * 0.114,
          y - 0.158 + rand() * 0.061,
          0.579,
          0.119,
          0.091,
          0.033,
        ).rotation.z = rand() - 0.5
      for (let k = 0; k < 5; k++) {
        ball(
          [aqua, ivory, blue, red][(i + k) % 4],
          (rand() - 0.5) * 0.297,
          y - 0.068 + rand() * 0.125,
          0.591,
          0.088,
          0.047,
          0.031,
        ).rotation.z = rand() * 2 - 1
      }
      if (tall ? i === 1 || i === 4 : i === 2) {
        const drum = new T.Group()
        drum.position.y = y
        for (const cloth of group.children.slice(first)) {
          cloth.userData.moving = true
          cloth.userData.skipGI = true
          cloth.castShadow = false
          cloth.position.y -= y
          drum.add(cloth)
        }
        group.add(drum)
        // Accelerate, pause, then reverse the load in alternating cycles.
        animations.push((time) => {
          drum.rotation.z = 4.6 * Math.sin(0.49 * time + i * 2.16)
        })
      }
      ball(window, 0, y, 0.565, 0.284, 0.284, 0.089)
      mesh(
        shape('ring', () => new T.TorusGeometry(0.33, 0.028, 6, 32)),
        steel,
        0,
        y,
        0.557,
      )
      soft(ivory, 0.317, y, 0.601, 0.078, 0.205, 0.061)
    }
    for (let i = 0; i < 6; i++) local(i - 2.5, -6.301, 0, () => machine(true, i))
    block(0, -6.211, 6, 1.31)
    for (let i = 0; i < 4; i++) local(-3.048, -1.05 - i, half, () => machine(false, i))
    block(-2.988, -2.55, 1.31, 4)
    for (let j = 0; j < 9; j++) bottle(0.165 * j - 3.38, 1.418, -1.04, j)
    box(steel, -3.185, 2.327, -2.6, 0.044, 0.044, 3.7)
    for (const z of [-4.39, -0.81]) box(steel, -3.185, 2.732, z, 0.032, 0.817, 0.032)
    for (let i = 0; i < 7; i++) {
      const z = -1.085 - i * 0.405,
        m = [red, ivory, blue, aqua][i % 4]
      box(steel, -3.185, 2.245, z, 0.014, 0.17, 0.015)
      soft(m, -3.185, 1.906, z, 0.428, 0.56, 0.092, 0.044)
      for (const s of [-1, 1]) soft(m, -3.185 + s * 0.25, 2.059, z, 0.122, 0.223, 0.096).rotation.z = s * 0.54
    }
    // Folding bench and partitioned soap dispenser
    block(3, -2.43, 1.05, 3.66)
    box(ivory, 3, 0.881, -2.43, 1.045, 0.102, 3.66)
    for (const x of [2.574, 3.423]) for (const z of [-0.73, -4.14]) box(steel, x, 0.437, z, 0.06, 0.796, 0.06)
    for (let i = 0; i < 6; i++)
      soft([ivory, aqua, blue][i % 3], 3, 0.969 + 0.074 * i, -1.303, 0.496, 0.074, 0.66).rotation.y =
        rand() * 0.114
    for (let i = 0; i < 12; i++) bottle(3.33 - rand() * 0.233, 0.932, -2.3 - i * 0.14, i)
    const soap = paint(
      512,
      180,
      (g, w, h) => {
        rect(g, '#b63727', 0, 0, w, h)
        text(g, '洗剤  50円', 256, 94, 86, '#ffe09f', 482)
      },
      15,
      0.55,
    )
    local(3, -5.062, -half, () => {
      box(red, 0, 1, 0, 1.172, 1.92, 0.801)
      poster(soap, 0, 1.698, 0.404, 1.105, 0.377)
      box(black, 0, 1.127, 0.407, 1.071, 0.69, 0.019)
      for (let i = 0; i < 5; i++) {
        box(i % 2 ? blue : ivory, i * 0.21 - 0.42, 1.21, 0.423, 0.182, 0.42, 0.035)
        disk(lamp, i * 0.21 - 0.42, 0.902, 0.433, 0.037, 0.021)
      }
      box(black, 0, 0.488, 0.409, 0.725, 0.24, 0.032)
      box(steel, 0, 0.358, 0.453, 0.781, 0.03, 0.12)
    })
    block(3, -5.062, 0.94, 1.172)
    for (const [x, z] of [
      [1.693, -1.896],
      [-1.598, -4.88],
    ]) {
      block(x, z, 0.798, 0.658)
      local(x, z, 0.13, () => {
        for (const s of [-1, 1]) {
          for (const t of [-1, 1]) {
            disk(black, s * 0.29, 0.101, t * 0.204, 0.061, 0.046)
            box(steel, s * 0.29, 0.294, t * 0.204, 0.023, 0.354, 0.023)
          }
          for (let j = 0; j <= 12; j++) box(steel, 0.058 * j - 0.348, 0.673, s * 0.259, 0.009, 0.453, 0.009)
          for (let j = 0; j <= 8; j++) box(steel, s * 0.35, 0.673, 0.062 * j - 0.248, 0.009, 0.45, 0.009)
          for (let j = 0; j <= 3; j++) {
            box(steel, 0, 0.447 + j * 0.15, s * 0.261, 0.712, 0.015, 0.015)
            box(steel, s * 0.35, 0.447 + j * 0.15, 0, 0.014, 0.015, 0.52)
          }
        }
        box(steel, 0, 0.454, 0, 0.691, 0.014, 0.49)
        for (let j = 0; j < 6; j++)
          ball(
            [aqua, ivory, blue][j % 3],
            0.303 * (j % 2) - 0.15,
            0.543 + Math.floor(j / 2) * 0.113,
            0,
            0.167,
            0.089,
            0.211,
          ).rotation.x = rand() - 0.5
      })
    }
  }
  function barbershop() {
    const hide = paint(128, 128, (g, w, h) => rect(g, '#802733', 0, 0, w, h), 34)
    const timber = paint(
      512,
      256,
      (g, w, h) => {
        rect(g, '#643a29', 0, 0, w, h)
        for (let i = 0; i < 700; i++)
          rect(g, rand() < 0.6 ? '#341c1218' : '#e3986520', rand() * w, rand() * h, rand() * 211, 1)
        weather(g, w, h)
      },
      14,
    )
    const stripes = paint(
      256,
      512,
      (g, w, h) => {
        rect(g, '#fff7d1', 0, 0, w, h)
        g.transform(1, -1, 0, 1, 0, 0)
        for (let i = 0; i < 6; i++) {
          rect(g, '#cb2129', 0, i * 128, w, 33)
          rect(g, '#17539e', 0, i * 128 + 64, w, 33)
        }
      },
      8,
      1.45,
    )
    for (const y of [0.87, 2.11]) {
      box(black, -3.451, y, 0.133, 0.072, 0.065, 0.39)
      cyl(steel, -3.451, y, 0.287, 0.177, 0.14, 24)
      cyl(gold, -3.451, y + 0.051, 0.287, 0.182, 0.016, 24)
    }
    const pole = cyl(stripes, -3.451, 1.49, 0.287, 0.132, 1.12, 32)
    pole.userData.moving = true
    animations.push((time) => {
      pole.rotation.y = -time * 1.74
    })
    cyl(glass, -3.451, 1.49, 0.287, 0.155, 1.119, 32)
    ball(lamp, -3.451, 2.187, 0.287, 0.135)
    const mirror = paint(
      384,
      448,
      (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, w, h)
        for (const [s, c] of [
          [0, '#424f4c'],
          [0.28, '#8eada6'],
          [0.31, '#bbc4b0'],
          [0.42, '#95b0ab'],
          [0.8, '#486462'],
          [1, '#889987'],
        ])
          grad.addColorStop(s, c)
        rect(g, grad, 0, 0, w, h)
        rect(g, '#f7f7d775', 65, 28, 245, 11)
        for (let i = 0; i < 600; i++)
          rect(g, '#283e3933', rand() * w, h - rand() ** 4 * h, rand() * 5, rand() * 6)
        weather(g, w, h)
      },
      7,
      0.21,
    )
    mirror.metalness = 0.64
    mirror.roughness = 0.1
    function station() {
      box(timber, 0, 0.474, 0, 1.698, 0.853, 0.618)
      box(ivory, 0, 0.936, 0, 1.774, 0.077, 0.721)
      for (const x of [-0.56, 0, 0.56])
        for (const y of [0.248, 0.505, 0.762]) {
          box(timber, x, y, 0.326, 0.523, 0.232, 0.035)
          box(gold, x, y, 0.37, 0.14, 0.027, 0.059)
        }
      box(timber, 0, 1.786, -0.201, 1.316, 1.49, 0.156)
      box(gold, 0, 1.786, -0.107, 1.234, 1.413, 0.044)
      poster(mirror, 0, 1.786, -0.081, 1.167, 1.341)
      for (const s of [-1, 1]) {
        cyl(lamp, s * 0.734, 1.84, -0.155, 0.046, 1.087)
        for (const y of [1.269, 2.411]) box(gold, s * 0.734, y, -0.209, 0.111, 0.073, 0.202)
        for (let i = 0; i < 4; i++) bottle(s * (0.364 + 0.133 * i), 0.975, -0.026 + rand() * 0.087, i)
      }
      // Pomade tins, shaving brush, folding razor, scissors and comb
      for (let i = 0; i < 3; i++) {
        cyl(ivory, -0.709, 1.008 + i * 0.066, 0.206, 0.079, 0.065)
        cyl(red, -0.709, 1.032 + i * 0.066, 0.206, 0.081, 0.019)
      }
      cyl(timber, -0.372, 1.049, 0.207, 0.044, 0.143)
      cyl(gold, -0.372, 1.111, 0.207, 0.052, 0.032)
      ball(ivory, -0.372, 1.176, 0.207, 0.068, 0.075, 0.068)
      for (const s of [-1, 1]) {
        const ring = mesh(
          shape('scissors', () => new T.TorusGeometry(0.023, 0.005, 5, 16)),
          steel,
          0.193,
          0.983,
          0.194 + s * 0.026,
        )
        ring.rotation.x = half
        box(steel, 0.095, 0.989 + s * 0.003, 0.194, 0.165, 0.005, 0.012).rotation.y = -s * 0.311
      }
      disk(gold, 0.096, 0.992, 0.198, 0.006, 0.012)
      box(black, 0.517, 0.986, 0.166, 0.212, 0.017, 0.018)
      for (let j = 0; j < 19; j++) box(black, 0.421 + j * 0.011, 0.986, 0.204, 0.005, 0.012, 0.069)
      box(black, -0.128, 0.989, 0.104, 0.206, 0.021, 0.024)
      box(steel, -0.207, 0.998, 0.164, 0.036, 0.009, 0.153).rotation.y = 0.251
    }
    function chair() {
      cyl(black, 0, 0.085, 0, 0.441, 0.09, 32)
      cyl(steel, 0, 0.142, 0, 0.424, 0.047, 32)
      cyl(steel, 0, 0.247, 0, 0.224, 0.187, 24)
      cyl(black, 0, 0.339, 0, 0.232, 0.036, 24)
      cyl(steel, 0, 0.44, 0, 0.124, 0.214, 24)
      box(steel, 0.354, 0.208, 0, 0.426, 0.034, 0.053)
      box(black, 0.548, 0.231, 0, 0.106, 0.046, 0.247)
      soft(steel, 0, 0.541, 0, 0.741, 0.09, 0.724)
      soft(hide, 0, 0.679, 0, 0.728, 0.196, 0.72, 0.072)
      soft(hide, 0, 1.038, -0.351, 0.765, 0.774, 0.202, 0.081).rotation.x = -0.147
      soft(hide, 0, 0.452, 0.365, 0.634, 0.378, 0.132, 0.039).rotation.x = -0.2
      box(steel, 0, 1.391, -0.461, 0.154, 0.384, 0.062)
      soft(ivory, 0, 1.555, -0.431, 0.415, 0.167, 0.146, 0.047)
      soft(hide, 0, 1.55, -0.467, 0.478, 0.2, 0.144, 0.048)
      for (const s of [-1, 1]) {
        for (const z of [-0.234, 0.221]) box(steel, s * 0.397, 0.751, z, 0.058, 0.456, 0.078)
        soft(steel, s * 0.397, 0.942, 0, 0.134, 0.091, 0.703)
        soft(hide, s * 0.397, 1.011, 0, 0.128, 0.09, 0.68)
        disk(gold, s * 0.204, 1.192, -0.261, 0.023, 0.019)
        box(steel, s * 0.271, 0.363, 0.443, 0.043, 0.539, 0.047).rotation.x = -0.526
      }
      soft(steel, 0, 0.169, 0.615, 0.71, 0.059, 0.264)
      for (let i = 0; i < 12; i++) box(black, i * 0.054 - 0.297, 0.207, 0.615, 0.036, 0.019, 0.226)
    }
    for (const z of [-1.39, -3.456, -5.52]) {
      local(3.247, z, -half, station)
      block(3.247, z, 0.73, 1.775)
      local(1.879, z, half - 0.394, chair)
      block(1.948, z, 1.372, 1.21)
    }
    local(-1.827, -6.491, 0, station)
    block(-1.827, -6.491, 1.78, 0.74)
    local(-1.827, -5.079, 2.51, chair)
    block(-1.788, -5.133, 1.352, 1.36)
    // Waiting area
    block(-3.019, -2.088, 1.062, 2.756)
    local(-3.019, -2.088, half, () => {
      box(timber, 0, 0.217, 0, 2.635, 0.35, 0.841)
      soft(green, 0, 0.754, -0.386, 2.67, 1.039, 0.219, 0.08)
      for (let i = -1; i <= 1; i++) {
        soft(green, i * 0.811, 0.484, 0.058, 0.806, 0.197, 0.783, 0.068)
        for (const y of [0.835, 1.084]) ball(gold, i * 0.81, y, -0.27, 0.019)
      }
      for (const s of [-1, 1]) soft(timber, s * 1.289, 0.46, 0, 0.127, 0.638, 0.842)
    })
    const menu = paint(
      512,
      640,
      (g, w, h) => {
        rect(g, '#f1e2bd', 0, 0, w, h)
        text(g, '御 料 金', 256, 84, 68, '#812523', 425)
        rect(g, '#912721', 32, 155, 448, 4)
        ;['総 合 調 髪　 3,500', '顔 そ り　　 1,500', '白 髪 染 め　 4,500', '小 学 生　　 1,800'].forEach(
          (t, i) => text(g, t, 256, 230 + 83 * i, 43, '#192c27', 425),
        )
        text(g, '月曜定休', 256, 569, 39, '#812523', 388)
        weather(g, w, h)
      },
      23,
    )
    box(timber, -3.58, 2.028, -1.918, 0.055, 1.114, 0.914)
    poster(menu, -3.547, 2.03, -1.918, 0.821, 1.022, half)
    // Open cabinet for rolled towels and tonics beneath the clock.
    block(0.234, -6.481, 1.83, 0.65)
    box(timber, 0.234, 0.879, -6.741, 1.83, 1.664, 0.085)
    for (const x of [-0.655, 1.123]) box(timber, x, 0.879, -6.443, 0.056, 1.664, 0.535)
    for (const y of [0.098, 0.504, 0.91, 1.316, 1.722]) box(timber, 0.234, y, -6.435, 1.834, 0.052, 0.573)
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 3; j++) {
        const x = -0.503 + i * 0.211,
          y = 0.228 + j * 0.406
        disk((i + j) % 4 ? ivory : green, x, y, -6.409, 0.101, 0.421, 16)
        disk((i + j) % 4 ? ivory : green, x, y, -6.193, 0.054, 0.016, 16)
      }
      bottle(-0.509 + i * 0.209, 1.342, -6.413 + rand() * 0.13, i)
    }
    disk(timber, 0.158, 2.339, -6.79, 0.324, 0.12, 40)
    disk(ivory, 0.158, 2.339, -6.72, 0.291, 0.031, 40)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      box(
        black,
        0.158 + 0.253 * Math.sin(a),
        2.339 + 0.253 * Math.cos(a),
        -6.697,
        0.014,
        0.04,
        0.008,
      ).rotation.z = -a
    }
    box(black, 0.087, 2.376, -6.682, 0.179, 0.019, 0.017).rotation.z = -0.47
    box(black, 0.225, 2.256, -6.667, 0.019, 0.24, 0.012).rotation.z = 0.679
  }
}
