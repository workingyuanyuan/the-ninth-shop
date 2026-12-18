import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
// Local front is +Z. The listening room sits behind a pair of display windows.
export function records(scene, block, animations = []) {
  const cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    vinyl = new T.CylinderGeometry(0.154, 0.154, 0.018, 40)
  const m = (color, opt = {}) => new T.MeshStandardMaterial({ color, ...opt })
  const black = m(0x161719),
    gold = m(0xb49869, { metalness: 0.48 }),
    oak = m(0x8f5532),
    ash = m(0xb98753),
    kraft = m(0xe0d2b4),
    white = m(0xfff5e1),
    maroon = m(0x70251c),
    wall = m(0x374742),
    felt = m(0x45392f)
  const lamp = m(0xffc995, { emissive: 0xffcf89, emissiveIntensity: 3.4 })
  function mesh(geo, material, x, y, z, w, h, d, yaw = 0) {
    const o = new T.Mesh(geo, material)
    o.scale.set(w, h, d)
    o.position.set(x, y, z)
    o.rotation.y = yaw
    o.castShadow = o.receiveShadow = true
    scene.add(o)
    return o
  }
  const box = (...args) => mesh(cube, ...args)
  function solid(material, x, y, z, w, h, d) {
    box(material, x, y, z, w, h, d)
    block(x, z, w, d)
  }
  function print(w, h, draw, emission = 0) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    draw(g, w, h)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    return m(0xffffff, { map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: emission })
  }
  let seed = 123
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const sign = print(
    1536,
    150,
    (g) => {
      g.fillStyle = '#172420'
      g.fillRect(0, 0, 1536, 150)
      g.fillStyle = '#ffdc97'
      g.font = 'bold 92px Georgia'
      g.fillText('MELLOW   RECORDS', 94, 105, 960)
      g.font = 'bold 44px serif'
      g.fillText('中古レコード', 1168, 83)
      for (let i = 0; i < 18; i++) g.fillRect(1130 + i * 18, 96, 12, 7)
    },
    0.58,
  )
  const palette = [
    '#e3dfbd',
    '#171314',
    '#9a3c20',
    '#194864',
    '#ca9329',
    '#b94938',
    '#278979',
    '#251f3c',
    '#a37d5f',
    '#a4bba9',
  ]
  const sleeves = Array.from({ length: 32 }, (_, i) =>
    print(
      256,
      256,
      (g) => {
        g.fillStyle = palette[i % 10]
        g.fillRect(0, 0, 256, 256)
        for (let j = 0; j < 6; j++) {
          g.fillStyle = palette[(i + j + 3) % 10]
          g.beginPath()
          if (i > 15) g.rect(16 + rand() * 76, 58 + j * 24, 100 + rand() * 110, 21)
          else if (i % 3 === 0) g.rect(rand() * 206, rand() * 247, rand() * 96, 146)
          else g.arc(135 + Math.sin(j) * 60, 138 + Math.cos(j * 2) * 38, 10 + rand() * 75, 0, Math.PI * 2)
          g.fill()
        }
        g.fillStyle = i % 3 ? '#fff4d9' : '#171611'
        g.font = 'bold 28px Georgia'
        g.fillText(
          [
            'SUNDAY',
            'A.M.',
            '秋の風',
            'WAVES',
            'Echo',
            'NIGHT OWL',
            'Trio',
            '首都高速',
            'Sea Fog',
            'LOST',
            'IN BLUE',
            'ZIGZAG',
            '海岸線',
            'TIDE',
            'SOUTH',
            '羽',
          ][i % 16],
          12,
          41,
        )
        if (i % 2) {
          g.fillStyle = i % 3 ? '#b52718' : '#efe3bf'
          g.fillRect(208, 0, 33, 256)
          g.fillStyle = i % 3 ? '#fce5c2' : '#30231c'
          g.font = 'bold 19px serif'
          ;[...'限定盤夏の名曲'].forEach((t, j) => g.fillText(t, 215, 34 + j * 24))
          for (let j = 0; j < 8; j++) g.fillRect(211, 219 + j * 3, 24, 1)
        }
        if (i === 8) {
          // A three-colour woodcut of the places on the B side.
          const ink = '#183539',
            sun = '#e8532d',
            paper = '#ffdea0'
          const circle = (x, y, r, color) => {
            g.fillStyle = color
            g.beginPath()
            g.arc(x, y, r, 0, 2 * Math.PI)
            g.fill()
          }
          g.fillStyle = paper
          g.fillRect(0, 0, 256, 256)
          circle(156, 115, 87, sun)
          circle(156, 115, 74, paper)
          circle(156, 115, 70, ink)
          circle(156, 115, 65, paper)
          g.strokeStyle = ink
          g.lineWidth = 1.5
          for (let j = 0; j < 18; j++) {
            const a = (j * Math.PI) / 9,
              x = 156 + 76 * Math.cos(a),
              y = 115 + 76 * Math.sin(a)
            g.beginPath()
            g.moveTo(156, 115)
            g.lineTo(x, y)
            g.stroke()
            circle(x, y, 6, ink)
          }
          g.fillStyle = ink
          g.beginPath()
          g.moveTo(156, 108)
          g.lineTo(213, 219)
          g.lineTo(100, 219)
          g.fill()
          g.fillRect(0, 197, 256, 59)
          for (const x of [23, 96]) g.fillRect(x, 116, 10, 91)
          g.fillRect(5, 111, 120, 11)
          g.fillRect(14, 131, 103, 7)
          for (let i = 0; i < 9; i++) circle(24 + 26 * i, 222, 8, i % 2 ? paper : sun)
          g.font = 'bold 14px Georgia'
          g.fillStyle = ink
          g.fillText('MELLOW', 9, 20)
          g.fillText('MR-09', 9, 36)
          return
        }
        g.fillStyle = '#f9ecc9'
        g.fillRect(6, 184, 53, 25)
        g.font = 'bold 13px monospace'
        g.fillStyle = '#48372b'
        g.fillText('¥' + ((i % 7) * 250 + 800), 10, 201)
        g.font = '14px monospace'
        g.fillText('STEREO   •   MR 0' + (71 + i), 12, 240)
        for (let j = 0; j < 9000; j++) {
          g.fillStyle = rand() < 0.5 ? '#0002' : '#fff2'
          g.fillRect(rand() * 256, rand() * 256, 1, 1)
        }
      },
      0.13,
    ),
  )
  // Only the copy in the front window has the special sleeve.
  function stock() {
    const index = Math.floor(rand() * 32)
    return index === 8 ? 24 : index
  }
  const chrome = m(0xbdbcb5, { metalness: 0.62, roughness: 0.24 })
  const groove = print(768, 768, (g, w, h) => {
    g.fillStyle = '#0e1012'
    g.fillRect(0, 0, w, h)
    g.translate(w / 2, h / 2)
    for (let r = 111; r < 378; r += 1.29) {
      g.strokeStyle = r % 49 < 3 ? '#141415' : rand() > 0.5 ? '#29272a' : '#201f1d'
      g.beginPath()
      g.arc(0, 0, r, 0, 2 * Math.PI)
      g.stroke()
    }
    const gloss = g.createConicGradient(0.4, 0, 0)
    for (let j = 0; j <= 8; j++) gloss.addColorStop(j / 8, j % 4 === 1 ? '#ddd5b633' : '#2a160000')
    g.fillStyle = gloss
    g.fillRect(-384, -384, 768, 768)
  })
  groove.roughness = 0.24
  const spin = print(
    384,
    384,
    (g, w, h) => {
      g.fillStyle = '#912818'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#f0d7a5'
      g.textAlign = 'center'
      g.font = 'bold 50px Georgia'
      g.fillText('Mellow', 192, 99)
      g.font = 'bold 18px monospace'
      g.fillText('STEREO     33⅓ RPM', 192, 137)
      g.fillText('A                  MR-212', 192, 198)
      for (let i = 0; i < 5; i++) g.fillRect(108 + i * 7, 247 + i * 12, 168 - i * 14, 4)
    },
    0.16,
  )
  const vu = print(
    512,
    184,
    (g, w, h) => {
      const fade = g.createLinearGradient(0, 0, 0, h)
      fade.addColorStop(0, '#936137')
      fade.addColorStop(0.4, '#f4d69a')
      fade.addColorStop(1, '#cf9652')
      g.fillStyle = fade
      g.fillRect(0, 0, w, h)
      g.translate(256, 455)
      g.lineWidth = 5
      g.strokeStyle = '#281e19'
      g.textAlign = 'center'
      g.font = 'bold 15px Georgia'
      for (let j = -24; j < 25; j++) {
        g.save()
        g.rotate(j * 0.0209)
        g.fillStyle = j > 11 ? '#b52118' : '#241a13'
        g.fillRect(-1, -375, 3, j % 4 ? 12 : 26)
        if (j % 4 === 0) g.fillText(String(j / 4 - 3), 0, -382)
        g.restore()
      }
      g.font = '28px Georgia'
      g.fillText('VU', 0, -300)
    },
    0.32,
  )
  const face = print(
    1024,
    332,
    (g, w, h) => {
      g.fillStyle = '#b9b2a1'
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < h; i++) {
        g.fillStyle = rand() < 0.5 ? '#fff1dc29' : '#39210912'
        g.fillRect(0, i, w, 1)
      }
      g.textAlign = 'center'
      g.font = 'bold 11px sans-serif'
      g.fillStyle = '#231f1b'
      ;['VOLUME', 'BASS', 'MID', 'TREBLE', 'BALANCE', 'TAPE', 'MODE', 'INPUT', 'LEVEL'].forEach((s, i) => {
        const u = 512 + (i - 4) * 109
        g.fillText(s, u, 308)
        for (let j = -8; j <= 8; j++) {
          g.save()
          g.translate(u, 254)
          g.rotate(j * 0.29)
          g.fillRect(-1, i === 0 || i === 8 ? -68 : -36, 2, 6)
          g.restore()
        }
      })
      g.fillText('M E L L O W     •     S T E R E O      A M P L I F I E R      M A - 7 5 0', 512, 15)
    },
    0.07,
  )
  function veneer(material, base) {
    material.map = print(1024, 512, (g, w, h) => {
      g.fillStyle = base
      g.fillRect(0, 0, w, h)
      for (let k = 0; k < 4600; k++) {
        const x = rand() * w,
          y = rand() * h
        g.strokeStyle = rand() < 0.43 ? '#fdf5bc16' : '#31160825'
        g.lineWidth = 0.4 + rand() * 1.3
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo(x - 55, y + 3 * Math.cos(y * 0.11), x - rand() * 430, y + 6 * rand())
        g.stroke()
      }
      const shade = g.createLinearGradient(0, 0, 0, h)
      shade.addColorStop(0, '#23160977')
      shade.addColorStop(0.08, '#23160905')
      shade.addColorStop(0.7, '#34180108')
      shade.addColorStop(1, '#22120866')
      g.fillStyle = shade
      g.fillRect(0, 0, w, h)
    }).map
    material.color.set(0xffffff)
    material.roughness = 0.42
  }
  veneer(ash, '#b4865a')
  veneer(oak, '#94532e')
  const genres = ['歌 謡 曲', 'JAZZ', '和 モ ノ', 'ROCK', 'SOUL', 'CLASSIC'].map((name) =>
    print(
      320,
      91,
      (g, w, h) => {
        g.fillStyle = '#e6ce98'
        g.fillRect(0, 0, w, h)
        g.fillStyle = '#34231a'
        g.textAlign = 'center'
        g.font = 'bold 43px Georgia'
        g.fillText(name, 160, 60, 282)
      },
      0.09,
    ),
  )
  const rounded = (m, x, y, z, w, h, d, r = 0.014) =>
    mesh(new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z, 1, 1, 1)
  const planks = print(1024, 1024, (g) => {
    for (let i = 0; i < 24; i++) {
      g.fillStyle = palette[8]
      g.fillRect(i * 43, 0, 42, 1024)
      for (let j = 0; j < 540; j++) {
        g.fillStyle = rand() < 0.42 ? '#ffd79918' : '#23150027'
        g.fillRect(i * 43 + rand() * 41, rand() * 1024, 1, rand() * 134)
      }
    }
  })
  wall.userData.surface = 'plaster'
  oak.userData.surface = 'wood'
  ash.userData.surface = 'plank'
  planks.userData.surface = 'plank'
  box(planks, 0, 0.013, -3.5, 7.5, 0.054, 7)
  box(felt, 0, 3.29, -3.5, 7.5, 0.12, 7)
  solid(wall, 0, 1.65, -6.92, 7.5, 3.3, 0.16)
  for (const s of [-1, 1]) {
    solid(wall, 3.67 * s, 1.65, -3.5, 0.16, 3.3, 7)
    solid(oak, 2.35 * s, 0.29, -0.11, 2.78, 0.57, 0.22)
    for (let j = 0; j < 4; j++) box(black, (0.97 + 0.9 * j) * s, 1.48, -0.09, 0.055, 2.84, 0.11)
    for (const y of [0.58, 2.36, 2.63]) box(gold, s * 2.34, y, -0.1, 2.74, 0.062, 0.14)
    const glass = m(0x94c3db, { transparent: true, opacity: 0.12, depthWrite: false, roughness: 0.11 })
    mesh(plane, glass, 2.35 * s, 1.6, -0.1, 2.71, 2, 1).castShadow = false
    solid(oak, s * 2.34, 0.5, -0.55, 2.58, 0.91, 0.57)
    for (let j = 0; j < 6; j++) {
      const x = s * (1.31 + 0.406 * j)
      box(sleeves[j + (s > 0 ? 6 : 0)], x, 1.13, -0.45, 0.35, 0.35, 0.027).rotation.x = -0.16
      box(gold, x, 1.93, -0.42, 0.014, 1.24, 0.014)
      mesh(vinyl, black, x, 1.83, -0.42, 1, 1, 1).rotation.x = Math.PI / 2
      mesh(vinyl, j % 2 ? maroon : kraft, x, 1.83, -0.406, 0.35, 0.75, 0.35).rotation.x = Math.PI / 2
    }
    solid(black, s * 3.25, 1.14, -3.97, 0.57, 2.2, 4.95)
    for (let j = 0; j < 6; j++) {
      const y = 0.21 + j * 0.39
      box(ash, s * 3.21, y, -3.97, 0.68, 0.035, 4.95)
      for (let k = 0; k < 13; k++) {
        const z = -1.72 - k * 0.37
        box(sleeves[stock()], s * 2.91, y + 0.18, z, 0.332, 0.33, 0.038, (-s * Math.PI) / 2)
      }
    }
    const center = s * 1.67
    solid(oak, center, 0.463, -3.1, 1.065, 0.738, 2.66)
    box(black, center, 0.066, -3.1, 0.96, 0.126, 2.52)
    for (const dx of [-0.53, -0.171, 0.171, 0.53]) box(ash, center + dx, 0.87, -3.1, 0.022, 0.22, 2.66)
    for (const z of [-1.77, -4.43]) box(ash, center, 0.852, z, 1.09, 0.221, 0.027)
    for (let j = 0; j < 3; j++) {
      const x = center + (j - 1) * 0.35
      for (let k = 0; k < 4; k++) {
        const front = -1.903 - k * 0.632
        box(kraft, x, 1.013, front + 0.046, 0.322, 0.363, 0.011).rotation.x = -0.09
        box(black, x, 1.198, front + 0.033, 0.192, 0.063, 0.018)
        mesh(plane, genres[j + (s > 0 ? 3 : 0)], x, 1.198, front + 0.043, 0.181, 0.052, 1)
        box(sleeves[stock()], x, 1.013, front + 0.056, 0.322, 0.322, 0.007).rotation.x = -0.09
        for (let l = 0; l < 28; l++) {
          const color = [ash, black, kraft, wall, maroon, white][Math.floor(rand() * 6)]
          const z = front + 0.028 - l * 0.0211
          box(color, x, 0.99 + rand() * 0.019, z, 0.313, 0.31, 0.013).rotation.x = -0.13
          box(kraft, x, 0.99, z - 0.008, 0.313, 0.305, 0.003).rotation.x = -0.13
        }
      }
      box(gold, x, 0.78, -1.747, 0.198, 0.075, 0.011)
      mesh(plane, genres[j + (s > 0 ? 3 : 0)], x, 0.78, -1.74, 0.174, 0.054, 1)
      box(ash, x, 0.427, -1.761, 0.331, 0.574, 0.037)
      box(black, x, 0.573, -1.731, 0.132, 0.035, 0.031)
      box(gold, x, 0.581, -1.714, 0.139, 0.022, 0.013)
    }
    for (let j = 0; j < 3; j++) box(lamp, s * 1.78, 3.125, -1.18 - j * 2.18, 0.051, 0.06, 1.36)
    solid(black, 2.72 * s, 1.16, -6.12, 0.69, 2.23, 0.73)
    for (const y of [0.55, 1.3, 1.94]) {
      mesh(vinyl, ash, 2.72 * s, y, -5.75, 1.6, 3, 1.6).rotation.x = Math.PI / 2
      mesh(vinyl, black, 2.72 * s, y, -5.72, 1.4, 2, 1.4).rotation.x = Math.PI / 2
      mesh(vinyl, felt, 2.72 * s, y, -5.69, 0.55, 2, 0.55).rotation.x = Math.PI / 2
    }
  }
  solid(oak, 0, 0.56, -5.21, 3.53, 1.06, 0.71)
  box(black, 0, 1.1, -5.21, 3.64, 0.067, 0.83)
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.67
    box(ash, x, 0.56, -4.844, 0.655, 0.93, 0.038)
    box(oak, x, 0.56, -4.819, 0.559, 0.84, 0.022)
    box(gold, x, 0.862, -4.798, 0.165, 0.025, 0.032)
  }
  box(ash, 0, 1.099, -4.79, 3.62, 0.036, 0.019)
  for (const s of [-1, 1]) {
    mesh(new T.TorusGeometry(0.103, 0.009, 6, 28, Math.PI), black, s * 1.43, 0.805, -4.733, 1, 1, 1)
    box(chrome, s * 1.43, 0.902, -4.77, 0.029, 0.025, 0.118)
    for (const k of [-1, 1]) {
      box(chrome, s * 1.43 + k * 0.103, 0.762, -4.733, 0.012, 0.096, 0.014)
      for (let j = 0; j < 3; j++)
        mesh(
          vinyl,
          j === 1 ? chrome : black,
          s * 1.43 + k * (0.102 - j * 0.013),
          0.699,
          -4.733,
          0.35,
          1,
          0.35,
        ).rotation.z = Math.PI / 2
    }
    const cord = new T.CatmullRomCurve3([
      new T.Vector3(s * 1.43 + 0.1, 0.68, -4.733),
      new T.Vector3(s * 1.43, 0.349, -4.677),
      new T.Vector3(s * 1.15, 0.31, -4.73),
      new T.Vector3(s * 1.08, 0.849, -4.781),
    ])
    mesh(new T.TubeGeometry(cord, 36, 0.004, 6), black, 0, 0, 0, 1, 1, 1)
  }
  // Belt drives, pickup arms and a central stereo receiver.
  for (const s of [-1, 1]) {
    const x = s * 1.12
    rounded(ash, x, 1.21, -5.21, 0.83, 0.151, 0.59)
    box(black, x, 1.29, -5.21, 0.804, 0.021, 0.565)
    mesh(vinyl, gold, x - 0.07, 1.31, -5.21, 1.45, 1.6, 1.45)
    mesh(vinyl, groove, x - 0.07, 1.333, -5.21, 1.4, 1.3, 1.4)
    const label = mesh(vinyl, s < 0 ? spin : kraft, x - 0.07, 1.35, -5.21, 0.44, 0.5, 0.44)
    if (s < 0) {
      label.userData.moving = true
      label.castShadow = false
      animations.push((time, story, dt) => {
        label.rotation.y += ((story.phase === 'sleeve' ? -1 : 1) * dt * Math.PI * 10) / 9
      })
    }
    for (let i = 0; i < 62; i++) {
      const a = (i * Math.PI) / 31
      box(chrome, x - 0.07 + 0.224 * Math.cos(a), 1.31, -5.21 + 0.224 * Math.sin(a), 0.003, 0.014, 0.012, -a)
    }
    for (let j = 0; j < 6; j++) box(black, x - 0.276 + j * 0.052, 1.212, -4.911, 0.032, 0.012, 0.009)
    box(gold, x + 0.178, 1.217, -4.911, 0.254, 0.033, 0.011)
    for (let j = 0; j < 18; j++) box(black, x + 0.074 + j * 0.012, 1.217, -4.904, 0.006, 0.012, 0.003)
    mesh(vinyl, gold, x - 0.07, 1.37, -5.21, 0.039, 1.61, 0.039)
    mesh(vinyl, gold, x + 0.28, 1.345, -5.38, 0.362, 4.71, 0.362)
    box(gold, x + 0.204, 1.392, -5.212, 0.016, 0.016, 0.36, -0.421)
    box(white, x + 0.129, 1.372, -5.05, 0.035, 0.037, 0.065, -0.42)
    for (let i = 0; i < 3; i++)
      box(i === 0 ? lamp : gold, x + 0.243 + i * 0.052, 1.311, -4.995, 0.043, 0.025, 0.056)
  }
  box(black, 0, 1.326, -5.2, 1.1, 0.38, 0.569)
  box(gold, 0, 1.329, -4.91, 1.1, 0.359, 0.035)
  mesh(plane, face, 0, 1.329, -4.891, 1.098, 0.355, 1)
  for (let j = -1; j <= 1; j += 2) {
    box(black, j * 0.25, 1.39, -4.883, 0.429, 0.153, 0.029)
    mesh(plane, vu, j * 0.25, 1.39, -4.859, 0.394, 0.126, 1)

    box(maroon, j * 0.25, 1.378, -4.856, 0.008, 0.096, 0.006).rotation.z = j * 0.36
  }
  for (let i = -4; i <= 4; i++) {
    const r = Math.abs(i) === 4 ? 0.391 : 0.158
    mesh(vinyl, chrome, i * 0.117, 1.233, -4.86, r, 3.32, r).rotation.x = Math.PI / 2
  }
  for (let i = -4; i <= 4; i++) box(black, i * 0.117, 1.248, -4.829, 0.004, 0.016, 0.002)
  for (let k = -10; k <= 10; k++) box(felt, k * 0.036, 1.52, -5.2, 0.02, 0.01, 0.289)
  box(ash, 0, 2.94, -0.1, 7.5, 0.76, 0.38)
  mesh(plane, sign, 0, 2.94, 0.097, 7.38, 0.676, 1)
  for (let j = 0; j < 5; j++) box(sleeves[j + 11], (j - 2) * 0.815, 2.06, -6.812, 0.73, 0.73, 0.055)
  const light = new T.PointLight(0xffd796, 8, 6)
  light.position.set(0, 2.71, -3)
  scene.add(light)
}
