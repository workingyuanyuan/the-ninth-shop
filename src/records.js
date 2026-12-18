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
    draw(g)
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
        box(sleeves[Math.floor(rand() * 32)], s * 2.91, y + 0.18, z, 0.332, 0.33, 0.038, (-s * Math.PI) / 2)
      }
    }
    solid(oak, s * 1.67, 0.44, -3.1, 1.04, 0.8, 2.66)
    for (let j = 0; j < 3; j++) {
      let x = s * 1.67 + (j - 1) * 0.338
      for (let k = 0; k < 96; k++)
        box(
          [ash, black, kraft, wall, maroon, white][Math.floor(rand() * 6)],
          x,
          0.918 + rand() * 0.017,
          -1.88 - k * 0.026,
          0.319,
          0.32,
          0.025,
        ).rotation.x = -0.083
      for (let k = 0; k < 4; k++)
        box(sleeves[Math.floor(rand() * 32)], x, 0.994, -1.84 - k * 0.64, 0.32, 0.32, 0.012).rotation.x =
          -0.115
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
  // Belt drives, pickup arms and a central stereo receiver.
  for (const s of [-1, 1]) {
    const x = s * 1.12
    box(ash, x, 1.21, -5.21, 0.83, 0.151, 0.59)
    box(black, x, 1.29, -5.21, 0.804, 0.021, 0.565)
    mesh(vinyl, gold, x - 0.07, 1.31, -5.21, 1.45, 1.6, 1.45)
    mesh(vinyl, black, x - 0.07, 1.333, -5.21, 1.4, 1.3, 1.4)
    mesh(vinyl, s < 0 ? maroon : kraft, x - 0.07, 1.349, -5.21, 0.44, 1, 0.44)
    if (s === -1) {
      const mark = box(kraft, x - 0.07, 1.36, -5.21, 0.042, 0.003, 0.012)
      mark.userData.moving = true
      mark.castShadow = false
      animations.push((time) => {
        const angle = (time * Math.PI * 10) / 9
        mark.rotation.y = -angle
        mark.position.x = x - 0.07 + 0.037 * Math.cos(angle)
        mark.position.z = -5.21 + 0.037 * Math.sin(angle)
      })
    }
    mesh(vinyl, gold, x - 0.07, 1.37, -5.21, 0.039, 1.61, 0.039)
    mesh(vinyl, gold, x + 0.28, 1.345, -5.38, 0.362, 4.71, 0.362)
    box(gold, x + 0.204, 1.392, -5.212, 0.016, 0.016, 0.36, -0.421)
    box(white, x + 0.129, 1.372, -5.05, 0.035, 0.037, 0.065, -0.42)
    for (let i = 0; i < 3; i++)
      box(i === 0 ? lamp : gold, x + 0.243 + i * 0.052, 1.311, -4.995, 0.043, 0.025, 0.056)
  }
  box(black, 0, 1.326, -5.2, 1.1, 0.38, 0.569)
  box(gold, 0, 1.329, -4.91, 1.1, 0.359, 0.035)
  for (let j = -1; j <= 1; j += 2) {
    box(black, j * 0.25, 1.39, -4.883, 0.429, 0.153, 0.029)
    box(lamp, j * 0.25, 1.39, -4.866, 0.394, 0.126, 0.013)
    for (let k = 0; k < 15; k++)
      box(black, j * 0.25 + (k - 7) * 0.023, 1.42, -4.857, 0.004, k % 5 ? 0.023 : 0.048, 0.007)
    box(maroon, j * 0.25, 1.378, -4.856, 0.008, 0.096, 0.006).rotation.z = j * 0.36
  }
  for (let i = -4; i <= 4; i++) {
    const r = Math.abs(i) === 4 ? 0.391 : 0.158
    mesh(vinyl, black, i * 0.117, 1.233, -4.86, r, 3.32, r).rotation.x = Math.PI / 2
  }
  for (let k = -10; k <= 10; k++) box(felt, k * 0.036, 1.52, -5.2, 0.02, 0.01, 0.289)
  box(ash, 0, 2.94, -0.1, 7.5, 0.76, 0.38)
  mesh(plane, sign, 0, 2.94, 0.097, 7.38, 0.676, 1)
  for (let j = 0; j < 5; j++) box(sleeves[j + 11], (j - 2) * 0.815, 2.06, -6.812, 0.73, 0.73, 0.055)
  const light = new T.PointLight(0xffd796, 8, 6)
  light.position.set(0, 2.71, -3)
  scene.add(light)
}
