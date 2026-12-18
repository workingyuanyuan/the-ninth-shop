import { batch } from './street'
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
  wall.userData.surface = 'plaster'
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
  function turned(m, x, y, z, profile, n = 20) {
    const geo = shape(
      'turned' + n + '-' + profile.join(),
      () =>
        new T.LatheGeometry(
          profile.map(([r, h]) => new T.Vector2(r, h)),
          n,
        ),
    )
    return mesh(geo, m, x, y, z)
  }
  function ring(m, x, y, z, r, t, n = 32) {
    return mesh(
      shape('ring' + [r, t, n].join(), () => new T.TorusGeometry(r, t, 6, n)),
      m,
      x,
      y,
      z,
    )
  }
  const labels = (
    salon
      ? [
          ['柳　屋', 'HAIR TONIC', '#194744', '#f6dea5'],
          ['シトラス', 'AFTER SHAVE', '#fff1c5', '#196178'],
          ['椿　油', 'CAMELLIA', '#f5d99f', '#91262a'],
          ['銀　座', 'HAIR MILK', '#902e24', '#fff0c6'],
          ['月　光', 'BRILLIANTINE', '#161f25', '#ddad68'],
        ]
      : [
          ['白さ一番', 'WASH PLUS', '#e7faff', '#1b569a'],
          ['そよ風', 'SOFT FLORAL', '#1a56a5', '#fff282'],
          ['みどり', 'FRESH HERB', '#e6efb8', '#187855'],
          ['花の香り', 'ROSE SOFT', '#aa3e63', '#ffe9ed'],
          ['泡パワー', 'ACTIVE FOAM', '#f3b535', '#952525'],
        ]
  ).map(([name, en, bg, ink]) =>
    paint(
      384,
      384,
      (g, w, h) => {
        rect(g, bg, 0, 0, w, h)
        for (const y of [12, 18, 362, 368]) rect(g, ink, 12, y, w - 24, 2)
        if (!salon) {
          for (let i = 0; i < 40; i++) {
            g.beginPath()
            g.arc(rand() * w, rand() * h, rand() * 46, 0, Math.PI * 2)
            g.fillStyle = '#ffffff26'
            g.fill()
            g.strokeStyle = '#ffffff7f'
            g.lineWidth = 2
            g.stroke()
          }
          g.translate(192, 182)
          g.rotate(-0.14)
          g.translate(-192, -182)
        }
        text(g, salon ? '銀 座 理 髪' : '酵素配合', 192, 60, 24, ink, 240)
        text(g, name, 192, 151, 81, ink, 318)
        rect(g, ink, 46, 208, 292, 51)
        text(g, en, 192, 235, 30, bg, 264)
        text(g, salon ? 'TOKYO   •   150 mL' : '衣料用洗剤   500 g', 192, 302, 20, ink, 206)
      },
      10,
    ),
  )
  function bottle(x, y, z, i) {
    const k = i % 5,
      m = [ivory, blue, green, red, gold][k],
      h = (salon ? 0.12 : 0.194) + rand() * 0.059,
      r = salon ? 0.036 + rand() * 0.012 : 0.056 + rand() * 0.009
    turned(m, x, y, z, [
      [0, 0],
      [r * 0.91, 0],
      [r, 0.006],
      [r, h * 0.78],
      [r * 0.93, h * 0.88],
      [r * 0.49, h * 0.96],
      [r * 0.4, h],
      [r * 0.4, h + 0.021],
      [0, h + 0.021],
    ])
    const label = mesh(
      shape('label', () => new T.CylinderGeometry(1, 1, 1, 16, 1, true, -1.37, 2.74)),
      labels[k],
      x,
      y + h * 0.414,
      z,
      r + 0.0005,
      h * 0.64,
      r + 0.0005,
    )
    label.rotation.y = rand() * 0.5 - 0.25
    cyl(steel, x, y + h + 0.006, z, r * 0.46, 0.006)
    cyl(k % 2 ? ivory : black, x, y + h + 0.026, z, r * 0.52, 0.033)
    if (i % 2 === 0) {
      cyl(steel, x, y + h + 0.05, z, 0.009, 0.021)
      soft(ivory, x + 0.017, y + h + 0.063, z, 0.078, 0.012, 0.022, 0.005)
      cyl(ivory, x + 0.049, y + h + 0.055, z, 0.006, 0.016)
    }
  }
  if (salon) barbershop()
  else washroom()
  function washroom() {
    const rim = mat(0xbcd3da, 0.14, 0.82),
      window = mat(0x183044, 0.09, 0.43, {
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      }),
      aqua = mat(0x78aba9, 0.35)
    const panel = paint(
      1024,
      240,
      (g, w, h) => {
        rect(g, '#152e42', 0, 0, w, h)
        for (const y of [6, 231]) rect(g, '#a5c3d4', 7, y, 1010, 3)
        text(g, '全自動', 137, 78, 55, '#f6f5ed', 216)
        text(g, '洗濯・乾燥', 137, 155, 32, '#a4dafa', 215)
        rect(g, '#080e11', 270, 34, 280, 120)
        text(g, '0:30', 408, 99, 99, '#ff8442', 235)
        text(g, '残り時間', 408, 190, 26, '#c5d7e1', 180)
        ;['標準', '毛布', 'スタート'].forEach((name, i) => {
          text(g, name, 636 + i * 148, 60, 28, '#ebefe8', 135)
          rect(g, '#091624', 575 + i * 148, 93, 120, 114)
        })
      },
      8,
      0.42,
    )
    const guide = paint(
      1024,
      212,
      (g, w, h) => {
        rect(g, '#fffae5', 0, 0, w, h)
        ;['衣類を入れる', 'ドアを閉める', '硬貨を入れる', 'スタート'].forEach((title, j) => {
          const x = 256 * j
          rect(g, '#25688a', x + 5, 5, 246, 61)
          text(g, j + 1 + '  ' + title, x + 128, 36, 30, '#fffde6', 227)
          text(
            g,
            ['ポケットを確認', 'はさみ込み注意', '100円玉専用', '終了までお待ちください'][j],
            x + 128,
            104,
            24,
            '#123154',
            231,
          )
        })
        rect(g, '#b12a1c', 5, 143, 1014, 62)
        text(g, '注意　運転中はドアを開けないでください', 512, 175, 36, '#fffaf0', 955)
      },
      8,
    )
    const punched = paint(
      512,
      128,
      (g, w, h) => {
        rect(g, '#616e76', 0, 0, w, h)
        for (let j = 0; j < 8; j++)
          for (let i = 0; i < 32; i++) {
            rect(g, '#9aabae', i * 16 + 2 + (j % 2) * 8, j * 16 + 5, 6, 6)
            rect(g, '#19222b', i * 16 + 2 + (j % 2) * 8, j * 16 + 4, 6, 6)
          }
      },
      29,
    )
    punched.side = T.DoubleSide
    const fabrics = ['#cf6252', '#e8dec7', '#465b84', '#7dafac', '#dbb860'].map((color, i) => {
      const cloth = paint(
        256,
        256,
        (g, w, h) => {
          rect(g, color, 0, 0, w, h)
          for (let y = 0; y < 256; y += 32) {
            rect(g, i % 2 ? '#15315981' : '#ffefd970', 0, y, w, i % 2 ? 3 : 8)
            rect(g, '#fffbeb88', 0, y + 12, w, 2)
            if (i === 2) rect(g, '#13295380', y, 0, 12, h)
          }
          for (let x = 0; x < w; x += 3) rect(g, '#ffffff22', x, 0, 1, h)
        },
        48,
        0.07,
      )
      cloth.roughness = 0.95
      return cloth
    })
    // Gather the cloth along curved pleats, twisting the ends in opposite directions.
    function folds(k) {
      return shape('fold' + k, () => {
        const geo = new T.SphereGeometry(1, 22, 16)
        const p = geo.attributes.position
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            y = p.getY(i),
            z = p.getZ(i)
          const a = x * 1.3 + k * 0.7,
            v = y * Math.cos(a) - z * Math.sin(a),
            u = y * Math.sin(a) + z * Math.cos(a)
          const ridge = Math.sin(13 * v + 4 * x + 2 * Math.cos(x * 4 + k))
          const f = 0.86 - 0.33 * ridge ** 4 + 0.14 * Math.sin(8 * u + 7 * x)
          p.setXYZ(
            i,
            x + 0.11 * Math.sin(7 * y + z),
            f * v + 0.23 * Math.sin(5 * x + k),
            u * f + 0.17 * Math.sin(5 * y + 2 * x),
          )
        }
        geo.computeVertexNormals()
        return geo
      })
    }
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
      const shell = i % 3 === 0 ? aqua : ivory
      // Recessed drum with an open front. The gasket covers the inner corners.
      soft(shell, 0, height / 2 + 0.138, -0.154, 0.976, height, 0.66, 0.036)
      for (const s of [-1, 1]) box(shell, s * 0.394, y, 0.33, 0.188, 0.604, 0.308)
      box(shell, 0, (height + 0.138 + y + 0.302) / 2, 0.33, 0.976, height + 0.138 - y - 0.302, 0.308)
      box(shell, 0, (0.138 + y - 0.302) / 2, 0.33, 0.976, y - 0.44, 0.308)
      box(blue, 0, height - 0.05, 0.485, 0.946, 0.273, 0.026)
      poster(panel, -0.081, height - 0.047, 0.501, 0.641, 0.163)
      for (let j = 0; j < 3; j++)
        soft([aqua, ivory, red][j], -0.003 + 0.0925 * j, height - 0.068, 0.508, 0.067, 0.061, 0.015, 0.007)
      soft(steel, 0.358, height - 0.049, 0.505, 0.158, 0.215, 0.033, 0.014)
      disk(black, 0.358, height - 0.023, 0.523, 0.058, 0.007, 24)
      disk(rim, 0.358, height - 0.023, 0.53, 0.05, 0.012, 24)
      box(black, 0.358, height - 0.023, 0.537, 0.008, 0.077, 0.004)
      box(black, 0.358, height - 0.125, 0.522, 0.078, 0.013, 0.004)
      if (tall) poster(guide, 0, 1.553, 0.486, 0.821, 0.17)
      const ventY = tall ? 0.348 : 0.19
      box(steel, 0, ventY, 0.489, 0.807, tall ? 0.275 : 0.074, 0.015)
      for (let j = 0; j < (tall ? 9 : 2); j++)
        box(black, 0, ventY + (j - (tall ? 4 : 0.5)) * 0.028, 0.498, 0.754, 0.011, 0.005)
      disk(black, 0, y, 0.192, 0.302, 0.026, 40)
      mesh(
        shape('barrel', () => new T.CylinderGeometry(0.298, 0.298, 0.3, 40, 1, true)),
        punched,
        0,
        y,
        0.351,
      ).rotation.x = half
      turned(
        black,
        0,
        y,
        0.484,
        [
          [0.398, -0.003],
          [0.396, 0.027],
          [0.307, 0.064],
          [0.285, 0.047],
        ],
        40,
      ).rotation.x = half
      ring(rim, 0, y, 0.53, 0.348, 0.04, 40)
      ring(steel, 0, y, 0.566, 0.353, 0.009, 40)
      ring(black, 0, y, 0.548, 0.299, 0.018, 40)
      const active = tall ? i === 1 || i === 4 : i === 2
      for (let j = 0; j < 7; j++) {
        const cloth = mesh(
          folds(j % 4),
          fabrics[(i + j) % 5],
          0,
          y,
          0.311 + (j % 2) * 0.127,
          0.127,
          0.078,
          0.087,
        )
        if (active) {
          cloth.userData.moving = cloth.userData.skipGI = true
          cloth.castShadow = false
          animations.push((time) => {
            // Carry each bundle up the wall, then let it drop through the center.
            const t = (time * 0.39 + j * 0.413 + i * 0.63) % 1
            const a = Math.min(1, t / 0.68) * 3.65 - 0.85,
              fall = Math.max(0, (t - 0.68) / 0.32)
            const radius = 0.17 + 0.018 * Math.sin(j * 8)
            cloth.position.x = radius * (Math.sin(a) * (1 - fall) - Math.sin(0.85) * fall)
            cloth.position.y = y - radius * (Math.cos(a) * (1 - fall ** 2) + Math.cos(0.85) * fall ** 2)
            cloth.rotation.z = a + fall * (2 * Math.PI - 3.65) + j * 0.47
            cloth.rotation.x = 0.57 * Math.sin(t * 2 * Math.PI + j)
          })
        } else {
          cloth.position.x = ((j % 3) - 1) * 0.145
          cloth.position.y = y - 0.155 + 0.099 * Math.floor(j / 3) + Math.abs(cloth.position.x) * 0.33
          cloth.rotation.z = rand() * 1.9 - 0.95
        }
      }
      ball(window, 0, y, 0.547, 0.293, 0.293, 0.072)
      soft(steel, -0.368, y, 0.553, 0.063, 0.166, 0.066)
      soft(black, 0.352, y, 0.576, 0.072, 0.228, 0.072)
      soft(ivory, 0.348, y, 0.611, 0.064, 0.204, 0.051)
    }
    for (let i = 0; i < 6; i++) local(i - 2.5, -6.301, 0, () => machine(true, i))
    block(0, -6.211, 6, 1.31)
    for (let i = 0; i < 4; i++) local(-3.048, -1.05 - i, half, () => machine(false, i))
    block(-2.988, -2.55, 1.31, 4)
    local(-2.73, -1.05, half, () => {
      for (let j = 0; j < 5; j++) bottle(0.158 * j - 0.316, 1.418, 0, j)
    })
    box(steel, -3.185, 2.327, -2.6, 0.044, 0.044, 3.7)
    for (const z of [-4.39, -0.81]) box(steel, -3.185, 2.732, z, 0.032, 0.817, 0.032)
    for (let i = 0; i < 7; i++) {
      const z = -1.085 - i * 0.405,
        m = fabrics[i % 5]
      box(steel, -3.185, 2.245, z, 0.014, 0.17, 0.015)
      soft(m, -3.185, 1.906, z, 0.428, 0.56, 0.092, 0.044)
      for (const s of [-1, 1]) soft(m, -3.185 + s * 0.25, 2.059, z, 0.122, 0.223, 0.096).rotation.z = s * 0.54
    }
    // Folding bench and partitioned soap dispenser
    block(3, -2.43, 1.05, 3.66)
    box(ivory, 3, 0.881, -2.43, 1.045, 0.102, 3.66)
    for (const x of [2.574, 3.423]) for (const z of [-0.73, -4.14]) box(steel, x, 0.437, z, 0.06, 0.796, 0.06)
    for (let i = 0; i < 6; i++)
      soft(fabrics[i % 3], 3, 0.969 + 0.074 * i, -1.303, 0.496, 0.074, 0.66).rotation.y = rand() * 0.114
    local(3.22, -3, -half, () => {
      for (let i = 0; i < 11; i++) bottle(0.155 * i - 0.8, 0.932, rand() * 0.124, i)
    })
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
        poster(labels[i], i * 0.21 - 0.42, 1.21, 0.442, 0.178, 0.25)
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
          mesh(
            folds(j % 4),
            fabrics[j % 5],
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
    timber.userData.surface = 'plank'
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
    mirror.userData.barberMirror = true
    mirror.metalness = 0.64
    mirror.roughness = 0.1
    const matPiping = mat(0xcfaa83, 0.43)
    const pomade = paint(256, 256, (g, w, h) => {
      rect(g, '#741f19', 0, 0, w, h)
      g.strokeStyle = '#efc674'
      g.lineWidth = 3
      for (const r of [108, 117]) {
        g.beginPath()
        g.arc(128, 128, r, 0, 2 * Math.PI)
        g.stroke()
      }
      text(g, '銀 座', 128, 73, 35, '#fff2cf', 132)
      text(g, 'POMADE', 128, 127, 47, '#ffd483', 188)
      text(g, 'EXTRA HARD', 128, 177, 18, '#fff2cf', 158)
    })
    const bristles = paint(
      256,
      128,
      (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h)
        grad.addColorStop(0, '#f3dbb2')
        grad.addColorStop(0.39, '#dec3a2')
        grad.addColorStop(0.68, '#42312b')
        grad.addColorStop(1, '#c5986c')
        rect(g, grad, 0, 0, w, h)
        for (let j = 0; j < 240; j++) rect(g, rand() < 0.5 ? '#2f170d60' : '#ffedbe73', rand() * w, 0, 1, h)
      },
      24,
    )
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
      // Ribbed rubber work mat and steel clipper.
      soft(black, 0.011, 0.978, 0.218, 0.566, 0.007, 0.258, 0.003)
      soft(ivory, 0.699, 1.006, 0.238, 0.089, 0.059, 0.164, 0.029)
      soft(black, 0.699, 1.027, 0.238, 0.078, 0.044, 0.16, 0.022)
      box(steel, 0.699, 1.021, 0.163, 0.085, 0.03, 0.041)
      for (let j = 0; j < 16; j++) box(steel, 0.662 + 0.005 * j, 1.01, 0.137, 0.003, 0.007, 0.021)
      soft(steel, 0.699, 1.049, 0.234, 0.029, 0.007, 0.074, 0.003)
      box(red, 0.699, 1.055, 0.224, 0.018, 0.008, 0.021)
      for (let i = 0; i < 3; i++) {
        const y = 1.008 + i * 0.066
        cyl(ivory, -0.709, y, 0.206, 0.079, 0.065, 28)
        cyl(red, -0.709, y + 0.024, 0.206, 0.081, 0.019, 28)
        cyl(gold, -0.709, y + 0.013, 0.206, 0.081, 0.004, 28)
      }
      const cap = mesh(
        shape('pomade', () => new T.CircleGeometry(0.076, 28)),
        pomade,
        -0.709,
        1.175,
        0.206,
      )
      cap.rotation.x = -half
      turned(timber, -0.372, 0.975, 0.207, [
        [0, 0],
        [0.046, 0],
        [0.052, 0.01],
        [0.046, 0.033],
        [0.03, 0.055],
        [0.029, 0.081],
        [0.046, 0.119],
        [0.045, 0.132],
        [0, 0.132],
      ])
      cyl(gold, -0.372, 1.102, 0.207, 0.048, 0.026)
      turned(
        bristles,
        -0.372,
        1.113,
        0.207,
        [
          [0.042, 0],
          [0.049, 0.038],
          [0.063, 0.086],
          [0.056, 0.102],
          [0.03, 0.115],
          [0, 0.12],
        ],
        26,
      )
      for (const s of [-1, 1]) {
        ring(steel, 0.193, 0.989, 0.194 + s * 0.026, 0.023, 0.004, 16).rotation.x = half
        box(steel, 0.095, 0.99 + s * 0.003, 0.194, 0.165, 0.005, 0.012).rotation.y = -s * 0.311
      }
      cyl(gold, 0.096, 0.999, 0.194, 0.007, 0.009)
      soft(black, 0.517, 0.981, 0.166, 0.212, 0.012, 0.018, 0.006)
      for (let j = 0; j < 32; j++) box(black, 0.421 + j * 0.0062, 0.979, 0.204, 0.003, 0.006, 0.069)
      soft(timber, -0.128, 0.99, 0.125, 0.206, 0.017, 0.028, 0.008)
      box(steel, -0.207, 1, 0.202, 0.034, 0.004, 0.153).rotation.y = 0.251
      cyl(gold, -0.226, 1.004, 0.129, 0.007, 0.005)
      cyl(gold, -0.042, 0.999, 0.125, 0.005, 0.003)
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
      // Pressed chrome shell, piping and the sliding neck-rest carriage.
      soft(steel, 0, 1.013, -0.403, 0.716, 0.706, 0.132, 0.061).rotation.x = -0.147
      soft(hide, 0, 1.012, -0.421, 0.684, 0.68, 0.122, 0.058).rotation.x = -0.147
      soft(black, 0, 1.282, -0.527, 0.125, 0.2, 0.054, 0.016).rotation.x = -0.147
      box(steel, 0, 1.436, -0.538, 0.082, 0.298, 0.036)
      for (let j = 0; j < 4; j++) disk(black, 0, 1.404 + j * 0.028, -0.558, 0.009, 0.006)
      soft(steel, 0, 1.555, -0.533, 0.25, 0.103, 0.046, 0.021)
      disk(gold, 0, 1.259, -0.56, 0.036, 0.042, 20)
      for (const s of [-1, 1]) {
        disk(gold, s * 0.258, 1.231, -0.508, 0.016, 0.012)
        disk(gold, s * 0.258, 0.789, -0.444, 0.016, 0.012)
        soft(matPiping, s * 0.394, 0.988, 0, 0.141, 0.012, 0.684, 0.006)
        for (const z of [-0.234, 0.221]) {
          cyl(black, s * 0.427, 0.676, z, 0.029, 0.012).rotation.z = half
          cyl(gold, s * 0.435, 0.676, z, 0.017, 0.012).rotation.z = half
        }
      }
      for (let j = -2; j <= 2; j++) {
        soft(hide, j * 0.117, 1.087, -0.253, 0.114, 0.534, 0.071, 0.035).rotation.x = -0.147
        soft(hide, j * 0.117, 0.766, 0.028, 0.114, 0.05, 0.514, 0.024)
      }
      ring(steel, 0, 0.169, 0, 0.391, 0.012).rotation.x = half
      ring(black, 0, 0.185, 0, 0.221, 0.009).rotation.x = half
      cyl(gold, 0, 0.37, 0, 0.142, 0.029, 24)
      box(steel, -0.438, 0.702, -0.257, 0.027, 0.316, 0.026).rotation.x = -0.517
      ball(black, -0.438, 0.835, -0.337, 0.037, 0.057, 0.037)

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
      if (z === -3.456) {
        // Swing the middle chair away from the mirror as the last print develops.
        const salon = group
        const swivel = new T.Group()
        group = swivel
        chair()
        batch(swivel)
        group = salon
        swivel.traverse((o) => {
          o.userData.moving = true
        })
        swivel.position.set(1.879, 0, z)
        swivel.rotation.y = half - 0.394
        salon.add(swivel)
        animations.push((time, story, dt) => {
          if (story.count === 3) swivel.rotation.y = T.MathUtils.damp(swivel.rotation.y, 0, 2.8, dt)
        })
      } else local(1.879, z, half - 0.394, chair)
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
