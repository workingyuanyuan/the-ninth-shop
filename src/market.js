import * as T from 'three'

const cube = new T.BoxGeometry()
const plane = new T.PlaneGeometry()
const round = new T.SphereGeometry(1, 8, 6)
const pipe = new T.CylinderGeometry(1, 1, 1, 16)
const pi = Math.PI
const sides = [-1, 1]

function text(g, value, x, y, size, color, width = 2000) {
  g.fillStyle = color
  g.font = 'bold ' + size + 'px "Noto Serif CJK JP",serif'
  g.fillText(value, x, y, width)
}

function shop(scene, block, book) {
  let state = book ? 129 : 875
  const rand = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  function paint(w, h, bg, draw, noise = 20) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    draw(g, w, h)
    const pixels = g.getImageData(0, 0, w, h)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = noise * (rand() - 0.5)
      for (let j = 0; j < 3; j++) pixels.data[i + j] += v
    }
    g.putImageData(pixels, 0, 0)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
    return tex
  }
  const mat = (color, roughness = 0.66, metalness = 0, props = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...props })
  function ink(map, strength = 0.22) {
    return mat(0xffffff, 0.63, 0, {
      map,
      emissive: 0xffdeb0,
      emissiveMap: map,
      emissiveIntensity: strength,
    })
  }
  const grain = paint(
    512,
    256,
    '#edd7b4',
    (g, w, h) => {
      for (let i = 0; i < 1800; i++) {
        g.fillStyle = rand() < 0.5 ? '#3f1e091b' : '#fff1d426'
        g.fillRect(rand() * w, rand() * h, rand() * 250 - 125, rand() * 3)
      }
      for (let i = 0; i < 80; i++) {
        let y = rand() * h
        g.strokeStyle = '#3b1b0e22'
        g.beginPath()
        g.moveTo(0, y)
        g.bezierCurveTo(180, y - 10, 255, y + 9, w, y)
        g.stroke()
      }
    },
    32,
  )
  const wood = mat(book ? 0x915840 : 0xe4b875, 0.47, 0, { map: grain })
  const dark = mat(book ? 0x50302a : 0x805636, 0.51, 0, { map: grain })
  const green = mat(book ? 0x515937 : 0x217756, 0.53, 0, { map: grain })
  const ivory = mat(0xfff5dc, 0.54, 0, { map: grain })
  const iron = mat(0x302b28, 0.43, 0.56),
    metal = mat(book ? 0xe2b96e : 0xb3b6b2, 0.32, 0.72)
  const lamp = mat(0xfff4d8, 0.2, 0, {
    emissive: book ? 0xffae57 : 0xffeac3,
    emissiveIntensity: 3,
  })
  function mesh(geo, m, x, y, z, w, h, d = 1, parent = scene) {
    const a = new T.Mesh(geo, m)
    a.position.set(x, y, z)
    a.scale.set(w, h, d)
    a.castShadow = m !== lamp && !m.transparent && geo !== plane
    a.receiveShadow = true
    parent.add(a)
    return a
  }
  const box = (...a) => mesh(cube, ...a)
  const ball = (...a) => mesh(round, ...a)
  const cyl = (m, x, y, z, r, h, p) => mesh(pipe, m, x, y, z, r, h, r, p)
  const sign = (m, x, y, z, w, h, p) => mesh(plane, m, x, y, z, w, h, 1, p)
  function group(x, y, z, angle = 0, parent = scene) {
    const a = new T.Group()
    a.position.set(x, y, z)
    a.rotation.y = angle
    parent.add(a)
    return a
  }
  function atlas(cols, rows, w, h, draw, geo = plane) {
    const map = paint(cols * w, rows * h, '#eee1bf', (g) => {
      for (let i = 0; i < cols * rows; i++) {
        g.save()
        g.translate((i % cols) * w, Math.floor(i / cols) * h)
        g.beginPath()
        g.rect(0, 0, w, h)
        g.clip()
        draw(g, i)
        g.restore()
      }
    })
    const material = ink(map, 0.14)
    const tiles = Array.from({ length: cols * rows }, (_, i) => {
      const tile = geo.clone(),
        uv = tile.attributes.uv
      for (let j = 0; j < uv.count; j++)
        uv.setXY(
          j,
          ((i % cols) + 0.016 + 0.968 * uv.getX(j)) / cols,
          1 - (Math.floor(i / cols) + 0.984 - 0.968 * uv.getY(j)) / rows,
        )
      return tile
    })
    return (id, ...a) => mesh(tiles[id], material, ...a)
  }
  const wall = mat(book ? 0xd9bb93 : 0xe3e1c9, 0.93, 0, {
    map: paint(
      512,
      512,
      '#fff8e9',
      (g, w, h) => {
        for (let i = 0; i < 1800; i++) {
          g.fillStyle = '#3b271209'
          g.fillRect(rand() * w, rand() * h, rand() * 7, rand() * 72)
        }
        let a = g.createLinearGradient(0, 0, 0, h)
        a.addColorStop(0, '#2917068c')
        a.addColorStop(0.22, '#29170600')
        a.addColorStop(0.67, '#29170600')
        a.addColorStop(1, '#291706bb')
        g.fillStyle = a
        g.fillRect(0, 0, w, h)
      },
      32,
    ),
  })
  const floor = mat(0xffffff, book ? 0.44 : 0.32, 0, {
    map: paint(
      1024,
      1024,
      '#382c22',
      (g, w, h) => {
        const n = book ? 40 : 16,
          s = w / n
        for (let i = 0; i < n; i++) {
          let y = book ? -rand() * 180 : 0
          while (y < h) {
            let l = book ? 142 + rand() * 180 : s
            g.fillStyle = (
              book ? ['#8f6240', '#785239', '#7c4f34'] : ['#a2a198', '#98978b', '#a5a399']
            )[Math.floor(rand() * 3)]
            g.fillRect(i * s + 1, y + 1, s - 2, l - 2)
            if (book)
              for (let k = 0; k < 46; k++) {
                g.fillStyle = '#260a0017'
                g.fillRect((i + rand()) * s, y + rand() * l, 1, rand() * 54)
              }
            y += l
          }
        }
        const shade = g.createRadialGradient(520, 600, 120, 520, 600, 600)
        shade.addColorStop(0, '#180e0400')
        shade.addColorStop(1, '#180e04bb')
        g.fillStyle = shade
        g.fillRect(0, 0, w, h)
      },
      36,
    ),
  })
  box(floor, 0, 0.02, -3.5, 7.5, 0.04, 7)
  box(wall, 0, 1.655, -6.93, 7.5, 3.23, 0.14)
  block(0, -6.93, 7.5, 0.14)
  box(ivory, 0, 3.31, -3.5, 7.5, 0.08, 7)
  for (const s of sides) {
    box(wall, s * 3.68, 1.655, -3.5, 0.14, 3.23, 6.72)
    block(s * 3.68, -3.5, 0.14, 6.72)
    box(dark, s * 3.58, 0.13, -3.5, 0.06, 0.18, 6.72)
    box(green, s * 3.54, 2.92, -3.5, 0.14, 0.23, 6.72)
    for (const x of [1.04, 3.6]) {
      box(book ? dark : green, x * s, 1.227, -0.105, x > 3 ? 0.29 : 0.16, 2.374, 0.21)
      box(metal, x * s, 0.22, -0.106, x > 3 ? 0.3 : 0.17, 0.36, 0.212)
    }
    block(2.35 * s, -0.11, 2.78, 0.22)
  }
  const board = ink(
    paint(
      2048,
      192,
      book ? '#39462f' : '#f2e8c8',
      (g, w, h) => {
        const color = book ? '#ffe2a0' : '#155641'
        g.strokeStyle = color
        g.lineWidth = 3
        g.strokeRect(14, 11, w - 28, h - 22)
        text(g, book ? '松 風 書 店' : '八 百 伊', 1024, 100, 141, color)
        text(g, book ? '和 本 ・ 古 書' : '新 鮮 青 果', 330, 99, 57, color)
        text(g, book ? '古 書 買 入' : '産 地 直 送', 1718, 99, 57, color)
        for (let i = 0; i < 1100; i++) {
          g.fillStyle = '#32190c13'
          g.fillRect(w * rand(), 0, 5 * rand(), h * rand() ** 4)
        }
      },
      27,
    ),
    0.52,
  )
  box(dark, 0, 2.94, -0.205, 7.5, 0.795, 0.34)
  sign(board, 0, 2.949, -0.03, 7.31, 0.683)
  box(metal, 0, 2.592, -0.021, 7.43, 0.024, 0.038)
  box(book ? wood : green, 0, 2.474, -0.086, 7.48, 0.13, 0.17)
  const light = new T.PointLight(book ? 0xffbf83 : 0xffe6b9, 7, 6)
  light.position.set(0, 2.49, -2.63)
  scene.add(light)
  for (const z of [-1.1, -3.45, -5.88]) {
    box(dark, 0, 3.16, z, 7.2, 0.22, 0.14)
    if (!book) {
      for (const x of [-1.8, 1.8]) {
        box(metal, x, 2.985, z, 1.66, 0.105, 0.24)
        for (const k of sides) cyl(lamp, x, 2.914, z + k * 0.067, 0.026, 1.52).rotation.z = pi / 2
      }
    } else {
      cyl(iron, 0, 2.93, z, 0.012, 0.3)
      cyl(metal, 0, 2.75, z, 0.066, 0.112)
      ball(lamp, 0, 2.612, z, 0.185, 0.13, 0.185)
      cyl(green, 0, 2.68, z, 0.235, 0.095)
      cyl(metal, 0, 2.637, z, 0.241, 0.015)
    }
  }
  // Register, receipt roll, keys, cash drawer
  const desk = group(1.84, 0, -3.51, -pi / 2)
  block(1.84, -3.51, 0.89, 1.8)
  box(dark, 0, 0.498, 0, 1.73, 0.916, 0.78, desk)
  for (let j = -5; j <= 5; j++) box(wood, j * 0.15, 0.49, 0.4, 0.142, 0.78, 0.038, desk)
  box(wood, 0, 0.981, 0, 1.8, 0.072, 0.89, desk)
  box(metal, 0, 0.93, 0.418, 1.71, 0.018, 0.023, desk)
  box(iron, 0.34, 1.077, 0, 0.57, 0.12, 0.46, desk)
  box(ivory, 0.34, 1.19, -0.079, 0.5, 0.11, 0.26, desk)
  box(iron, 0.34, 1.29, -0.139, 0.49, 0.117, 0.114, desk)
  box(green, 0.34, 1.29, -0.077, 0.38, 0.074, 0.014, desk)
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 3; j++)
      box(
        i === 6 ? green : ivory,
        0.17 + 0.054 * i,
        1.155,
        0.076 + j * 0.049,
        0.046,
        0.038,
        0.038,
        desk,
      )
  return {
    rand,
    mat,
    ink,
    paint,
    box,
    ball,
    cyl,
    sign,
    group,
    atlas,
    wood,
    dark,
    ivory,
    iron,
    green,
    lamp,
    metal,
    desk,
  }
}

export function produce(scene, block) {
  const {
    rand,
    mat,
    ink,
    paint,
    box,
    ball,
    cyl,
    sign,
    group,
    atlas,
    wood,
    dark,
    ivory,
    iron,
    green,
    lamp,
    metal,
    desk,
  } = shop(scene, block, false)
  // Stitched awning and curved valance.
  for (let i = -12; i <= 12; i++) {
    const x = i * 0.296,
      m = i % 2 === 0 ? green : ivory
    box(m, x, 2.427, 0.48, 0.296, 0.034, 1.009).rotation.x = 0.315
    box(m, x, 2.198, 0.955, 0.296, 0.176, 0.034)
    cyl(m, x, 2.112, 0.955, 0.148, 0.033).rotation.x = pi / 2
  }
  for (const x of [-3.55, 3.55]) {
    cyl(metal, x, 2.26, 0.445, 0.021, 1.015).rotation.x = 1.53
    cyl(metal, x, 2.155, 0.413, 0.016, 0.952).rotation.x = 1.32
  }
  const names = ['トマト', 'みかん', 'りんご', 'レモン', 'キャベツ', 'なす', 'きゅうり', '大根']
  const prices = [198, 298, 150, 98, 178, 158, 120, 180]
  const cards = atlas(4, 2, 288, 208, (g, i) => {
    g.strokeStyle = '#bc3918'
    g.lineWidth = 4
    g.strokeRect(8, 8, 272, 192)
    text(g, names[i], 144, 51, 52, '#261e14')
    text(g, prices[i], 126, 137, 101, '#c82d0c')
    text(g, '円', 246, 157, 30, '#271508')
  })
  const skin = paint(
    128,
    128,
    '#fffcee',
    (g, w, h) => {
      for (let i = 0; i < 750; i++) {
        g.fillStyle = '#4c2a093a'
        g.fillRect(w * rand(), h * rand(), 1, 1)
      }
      const a = g.createLinearGradient(0, 0, 0, h)
      a.addColorStop(0, '#ffff8888')
      a.addColorStop(0.39, '#ffd88700')
      a.addColorStop(1, '#261100aa')
      g.fillStyle = a
      g.fillRect(0, 0, w, h)
    },
    30,
  )
  const fruit = [
    0xf73d19, 0xff9821, 0xd91b22, 0xffe034, 0xb5dc76, 0x532657, 0x418339, 0xfffdee,
  ].map((c) => mat(c, 0.39, 0, { map: skin }))
  const leaf = mat(0x427e24, 0.58, 0, { map: skin })
  function stand(x, z, angle, cols, first) {
    const rack = group(x, 0, z, angle)
    const w = cols * 0.764
    block(x, z, angle ? 1.27 : w, angle ? w : 1.27)
    box(dark, 0, 0.369, 0, w, 0.658, 1.22, rack)
    box(green, 0, 0.87, -0.286, w, 0.35, 0.64, rack)
    for (let k = 0; k < 4; k++)
      box(k === 0 ? green : wood, 0, 0.15 + k * 0.15, 0.619, w, 0.142, 0.028, rack)
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < 2; j++) {
        const id = (first + i + 4 * j) % 8,
          X = (i - (cols - 1) / 2) * 0.764
        const crate = group(X, 0.695 + 0.351 * j, 0.316 - j * 0.635, 0, rack)
        crate.rotation.x = 0.17
        box(wood, 0, 0.032, 0, 0.738, 0.064, 0.6, crate)
        box(dark, 0, 0.067, 0, 0.68, 0.009, 0.54, crate)
        for (const s of sides) {
          box(wood, s * 0.353, 0.126, 0, 0.033, 0.16, 0.598, crate)
          for (let a = 0; a < 2; a++)
            box(wood, 0, 0.093 + a * 0.076, s * 0.281, 0.68, 0.058, 0.032, crate)
          for (const t of sides) box(wood, t * 0.307, 0.134, s * 0.232, 0.053, 0.169, 0.052, crate)
        }
        const nx = id === 4 ? 3 : id >= 5 ? 6 : 5,
          nz = id === 4 ? 2 : id >= 5 ? 1 : 4
        for (let k = 0; k < nx; k++)
          for (let l = 0; l < nz; l++) {
            const u = ((k - (nx - 1) / 2) * 0.63) / nx,
              v = ((l - (nz - 1) / 2) * 0.5) / nz
            const r = (id === 4 ? 0.103 : id >= 5 ? 0.048 : 0.062) * (0.92 + rand() * 0.14)
            const y = 0.089 + r + rand() * 0.018
            const b = ball(
              fruit[id],
              u,
              y,
              v,
              r,
              r * (id === 0 ? 0.86 : 1),
              id >= 5 ? 0.202 : r,
              crate,
            )
            b.rotation.y = (rand() - 0.5) * 0.1
            if (id === 0 || id === 2 || id >= 5) {
              const stem = box(
                leaf,
                u,
                y + (id >= 5 ? 0.012 : r),
                id >= 5 ? -0.189 : v,
                0.058,
                0.012,
                id >= 5 ? 0.099 : 0.026,
                crate,
              )
              stem.rotation.y = rand() * (id >= 5 ? 0.45 : pi)
            }
            if (id === 4)
              for (const s of sides)
                ball(leaf, u + s * 0.08, y - 0.018, v, 0.029, 0.089, 0.091, crate).rotation.z =
                  -s * 0.43
          }
        if (id < 4)
          for (let k = 0; k < 4; k++)
            ball(fruit[id], (k - 1.5) * 0.126, 0.247, 0, 0.062, 0.061, 0.062, crate)
        box(iron, 0.107, 0.22, 0.31, 0.015, 0.244, 0.013, crate)
        cards(id, 0.107, 0.239, 0.327, 0.252, 0.182, 1, crate).rotation.z = 0.075 * (rand() - 0.5)
        box(metal, 0.107, 0.326, 0.33, 0.045, 0.031, 0.013, crate)
      }
  }
  for (const s of sides) stand(s * 2.294, -0.74, 0, 3, s < 0 ? 0 : 4)
  stand(-2.906, -3.359, pi / 2, 4, 3)
  stand(0, -6.171, 0, 5, 1)
  // Dial scale and metal tray.
  box(green, -0.407, 1.06, 0, 0.432, 0.084, 0.41, desk)
  cyl(green, -0.407, 1.255, 0.012, 0.194, 0.256, desk).rotation.x = pi / 2
  cyl(metal, -0.407, 1.255, 0.148, 0.183, 0.022, desk).rotation.x = pi / 2
  const dial = ink(
    paint(256, 256, '#eee2bf', (g) => {
      g.translate(128, 128)
      for (let i = 0; i < 60; i++) {
        g.fillStyle = '#181411'
        g.fillRect(-1, -105, 2, i % 5 ? 7 : 15)
        if (i % 5 === 0) text(g, i / 5, 0, -77, 19, '#23201d')
        g.rotate(pi / 30)
      }
      g.rotate(0.34)
      g.fillStyle = '#ad2d14'
      g.fillRect(-3, -89, 6, 106)
    }),
  )
  sign(dial, -0.407, 1.255, 0.162, 0.306, 0.306, desk)
  box(metal, -0.407, 1.478, 0, 0.474, 0.056, 0.426, desk)
  const red = mat(0xa32914)
  for (let i = 0; i < 4; i++) {
    const p = group(3.131, 0, -2.2 - i * 0.85)
    block(3.131, -2.2 - i * 0.85, 0.74, 0.71)
    for (let j = 0; j < 2 + (i % 3); j++) {
      const y = 0.23 + j * 0.39
      box(i % 2 ? green : red, 0, y, 0, 0.68, 0.35, 0.64, p)
      box(iron, -0.345, y + 0.087, 0, 0.016, 0.052, 0.187, p)
      for (let k = -3; k <= 3; k++)
        box(i % 2 ? green : red, -0.35, y, k * 0.096, 0.021, 0.36, 0.013, p)
      for (const s of sides) box(i % 2 ? green : red, 0, y + s * 0.165, 0, 0.73, 0.033, 0.676, p)
    }
  }
  const banner = ink(
    paint(320, 832, '#952b18', (g) => {
      text(g, '本日', 160, 77, 84, '#ffdd82')
      ;[...'特売日'].forEach((c, i) => text(g, c, 160, 242 + i * 216, 205, '#fff1d9'))
    }),
  )
  for (const s of sides) {
    sign(banner, s * 3.088, 1.834, -1.683, 0.608, 1.58)
    cyl(metal, s * 3.088, 2.656, -1.68, 0.019, 0.73).rotation.z = pi / 2
    cyl(iron, s * 3.088, 2.94, -1.68, 0.007, 0.56)
  }
  const mural = ink(
    paint(1024, 224, '#245843', (g) => {
      text(g, '旬 の 味 覚', 512, 119, 131, '#f5e7ba')
    }),
  )
  sign(mural, 0, 2.229, -6.844, 3.48, 0.762)
}

export function books(scene, block) {
  const {
    rand,
    mat,
    ink,
    paint,
    box,
    cyl,
    sign,
    group,
    atlas,
    wood,
    dark,
    ivory,
    iron,
    green,
    lamp,
    metal,
    desk,
  } = shop(scene, block, true)
  const colors = [
    '#8e3626',
    '#304546',
    '#d1ac67',
    '#21404c',
    '#635238',
    '#e4d6b2',
    '#6f7234',
    '#793e39',
    '#343436',
    '#d4ab8a',
    '#364d33',
    '#af5d31',
    '#e8d696',
    '#6b2633',
    '#4e6977',
    '#dec7b0',
  ]
  const titles = [
    '風の記憶',
    '山の便り',
    '銀河鉄道',
    '雨の街',
    '野鳥図鑑',
    '月光',
    '草木集',
    '遠い海',
    '東京散歩',
    '暮しの本',
    '森と人',
    '古都巡礼',
    '日本の庭',
    '文藝選集',
    '写真時代',
    '珈琲日記',
  ]
  const fg = (i) => ([2, 5, 9, 12, 15].includes(i) ? '#311e14' : '#fce5b4')
  const spine = atlas(
    8,
    2,
    80,
    480,
    (g, i) => {
      g.fillStyle = colors[i]
      g.fillRect(0, 0, 80, 480)
      g.fillStyle = fg(i)
      for (const y of [19, 24, 399, 453]) g.fillRect(0, y, 80, 3)
      ;[...titles[i]].forEach((c, j) => text(g, c, 40, 69 + 55 * j, 49, fg(i)))
      text(g, '松風', 40, 425, 25, fg(i))
      if (i % 3 === 0) {
        g.fillStyle = '#efe5cd'
        g.fillRect(0, 326, 80, 59)
        text(g, i + 136, 40, 358, 27, '#462b21')
      }
      const shade = g.createLinearGradient(0, 0, 80, 0)
      shade.addColorStop(0, '#160a0399')
      shade.addColorStop(0.28, '#fffbea26')
      shade.addColorStop(0.72, '#00000000')
      shade.addColorStop(1, '#160a03ab')
      g.fillStyle = shade
      g.fillRect(0, 0, 80, 480)
    },
    cube,
  )
  const cover = atlas(4, 4, 288, 416, (g, i) => {
    g.fillStyle = colors[i]
    g.fillRect(0, 0, 288, 416)
    g.strokeStyle = fg(i)
    g.lineWidth = 3
    g.strokeRect(14, 15, 260, 386)
    g.fillStyle = i % 2 ? '#e08c58' : '#edd599'
    g.beginPath()
    g.arc(155, 210, 86, 0, 2 * pi)
    g.fill()
    for (let h = 0; h < 3; h++) {
      g.fillStyle = ['#798075', '#394d42', '#202e32'][h]
      g.beginPath()
      g.moveTo(17, 333)
      for (let x = 17; x <= 271; x++)
        g.lineTo(x, 220 + h * 40 + 24 * Math.sin(0.033 * x + h + i) - rand() * 7)
      g.lineTo(271, 333)
      g.fill()
    }
    text(g, titles[i], 144, 74, 54, fg(i), 231)
    text(g, '松 風 文 庫', 144, 366, 23, fg(i))
  })
  const jackets = colors.map((c) => mat(c, 0.51))
  function feature(id, x, y, z, h, p) {
    const a = group(x, y, z, (rand() - 0.5) * 0.23, p)
    a.rotation.x = -0.18
    box(jackets[id], 0, h * 0.5, 0, h * 0.69, h, 0.062, a)
    cover(id, 0, h * 0.5, 0.032, h * 0.69, h, 1, a)
  }
  function pile(x, y, z, n, p) {
    for (let i = 0; i < n; i++) {
      const id = Math.floor(rand() * 16),
        a = group(x, y + 0.023 + i * 0.047, z, (rand() - 0.5) * 0.39, p)
      box(ivory, 0, 0, 0, 0.281, 0.039, 0.195, a)
      for (const s of sides) box(jackets[id], 0, s * 0.021, 0, 0.291, 0.005, 0.21, a)
      box(jackets[id], 0, 0, -0.098, 0.291, 0.04, 0.014, a)
      if (i === n - 1) cover(id, 0, 0.024, 0, 0.2, 0.287, 1, a).rotation.set(-pi / 2, 0, pi / 2)
    }
  }
  function shelf(x, z, angle, n, rows) {
    const a = group(x, 0, z, angle),
      w = n * 1.014 + 0.035
    block(x, z, angle ? 0.43 : w, angle ? w : 0.43)
    box(dark, 0, 0.138 + rows * 0.178, -0.183, w, rows * 0.356 + 0.194, 0.057, a)
    for (let i = 0; i <= n; i++)
      box(wood, (i - n * 0.5) * 1.014, 0.14 + rows * 0.178, 0, 0.034, rows * 0.356 + 0.2, 0.37, a)
    for (let j = 0; j <= rows; j++) {
      const y = 0.178 + 0.356 * j
      box(wood, 0, y, 0, w, 0.036, 0.424, a)
      if (j === rows) break
      for (let i = 0; i < n; i++) {
        const left = (i - n * 0.5) * 1.014 + 0.021
        let pos = 0
        const series = rand() < 0.26,
          color = Math.floor(rand() * 16)
        if (rand() < 0.16) {
          feature(color, left + 0.14, y + 0.036, 0.12, 0.294, a)
          pos = 0.28
        }
        while (pos < 0.91) {
          const b = series ? 0.05 : 0.026 + rand() * 0.039
          const h = series ? 0.289 : 0.203 + 0.108 * rand()
          spine(
            series ? color : Math.floor(rand() * 16),
            left + pos + b / 2,
            y + 0.018 + h / 2,
            0.022 + rand() * 0.044,
            b,
            h,
            0.246,
            a,
          )
          pos += b + 0.0025
        }
      }
    }
  }
  shelf(0, -6.602, 0, 6, 7)
  shelf(-3.374, -3.415, pi / 2, 5, 7)
  shelf(3.374, -3.415, -pi / 2, 5, 7)
  // Sliding ladder on the rear brass rail.
  cyl(metal, 0, 2.45, -6.287, 0.026, 6.28).rotation.z = pi / 2
  const ladder = group(-1.327, 0.049, -5.583)
  ladder.rotation.x = -0.273
  block(-1.327, -5.93, 0.598, 0.93)
  for (const s of sides) {
    box(wood, s * 0.254, 1.274, 0, 0.055, 2.549, 0.091, ladder)
    cyl(iron, s * 0.254, 2.53, 0.012, 0.062, 0.066, ladder).rotation.z = pi / 2
  }
  for (let i = 0; i < 8; i++) box(wood, 0, 0.216 + i * 0.295, 0, 0.46, 0.038, 0.104, ladder)
  const glass = mat(0xbfdccb, 0.12, 0.23, {
    transparent: true,
    opacity: 0.084,
    depthWrite: false,
    side: T.DoubleSide,
  })
  for (const s of sides) {
    const a = group(2.295 * s, 0, -0.564)
    block(s * 2.295, -0.577, 2.34, 1.044)
    box(dark, 0, 0.297, 0, 2.32, 0.514, 0.917, a)
    box(wood, 0, 0.565, 0, 2.336, 0.055, 0.937, a)
    box(green, 0, 0.306, 0.47, 2.315, 0.44, 0.04, a)
    for (let i = -2; i <= 2; i++) {
      box(wood, i * 0.45, 0.306, 0.493, 0.024, 0.434, 0.024, a)
      feature(i + 2 + (s + 1) * 3, i * 0.43, 0.6, 0.309, 0.349, a)
      pile(i * 0.425, 0.591, -0.288, 4 + Math.floor(rand() * 6), a)
    }
    for (const x of [-1.147, 0, 1.147]) box(wood, x, 1.47, 0.513, 0.052, 1.871, 0.067, a)
    box(wood, 0, 2.016, 0.512, 2.29, 0.062, 0.068, a)
    for (let i = -4; i <= 4; i++) box(wood, i * 0.239, 2.223, 0.514, 0.019, 0.352, 0.041, a)
    box(glass, 0, 1.453, 0.51, 2.28, 1.815, 0.007, a)
    box(metal, 0, 1.992, 0.419, 1.903, 0.064, 0.112, a)
    cyl(lamp, 0, 1.954, 0.413, 0.016, 1.79, a).rotation.z = pi / 2
    cover(s > 0 ? 14 : 10, s * 0.558, 1.517, 0.384, 0.564, 0.814, 1, a)
    for (const k of sides) cyl(iron, s * 0.558 + k * 0.211, 2.14, 0.382, 0.004, 0.473, a)
  }
  pile(-0.363, 1.018, 0.057, 6, desk)
  const table = group(-1.636, 0, -3.182)
  block(-1.636, -3.182, 1.054, 2.086)
  for (const s of sides)
    for (const k of sides) box(dark, s * 0.42, 0.408, k * 0.905, 0.098, 0.736, 0.092, table)
  box(wood, 0, 0.794, 0, 1.054, 0.073, 2.086, table)
  for (let i = -1; i <= 1; i++)
    for (let j = -3; j <= 3; j++)
      pile(0.327 * i, 0.831, j * 0.277, 2 + Math.floor(rand() * 6), table)
  const tag = ink(
    paint(288, 512, '#f2d899', (g) => {
      ;[...'営業中'].forEach((c, i) => text(g, c, 144, 98 + 151 * i, 124, '#482713'))
    }),
  )
  sign(tag, 1.39, 1.849, -0.033, 0.259, 0.461)
  for (const s of sides) cyl(iron, 1.39 + s * 0.083, 2.25, -0.034, 0.005, 0.351)
}
