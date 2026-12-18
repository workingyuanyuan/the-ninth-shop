import * as T from 'three'

// The sign writer's lettering and the printed dials share one texture each.
function printing(size, height, draw) {
  const paper = document.createElement('canvas')
  paper.width = size
  paper.height = height
  const ctx = paper.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  draw(ctx)
  const map = new T.CanvasTexture(paper)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.16,
  })
}

export function clockshop(c) {
  const { box, mesh, paint, teak, black, gold } = c
  const front = new T.Group(),
    door = new T.Group()
  const build = (m, ...args) => box(front, m, ...args)
  const timber = paint(0x885133),
    plaster = paint(0xc6b59a),
    green = paint(0x38645c),
    zinc = paint(0x706963, 0.41),
    cream = paint(0xe8dcbc),
    shade = paint(0x24353e)
  timber.userData.surface = 'wood'
  plaster.userData.surface = 'plaster'
  const frost = paint(0xbbad93),
    lining = paint(0xc48b55),
    strip = paint(0xffedc9)
  frost.emissive.setHex(0x745537)
  lining.emissive.setHex(0x693f1c)
  strip.emissive.setHex(0xffc586).multiplyScalar(1.8)
  const plane = new T.PlaneGeometry()
  const sign = printing(1024, 192, (ctx) => {
    ctx.fillStyle = '#365e53'
    ctx.fillRect(0, 0, 1024, 192)
    ctx.strokeStyle = ctx.fillStyle = '#ece2bb'
    ctx.lineWidth = 4
    ctx.strokeRect(11, 11, 1002, 170)
    ctx.font = 'bold 122px "Noto Serif CJK JP", serif'
    ;[...'森時計店'].forEach((letter, i) => ctx.fillText(letter, 286 + i * 150, 97))
    ctx.font = 'bold 42px "Noto Sans CJK JP", sans-serif'
    ctx.fillText('腕時計', 114, 68)
    ctx.fillText('掛時計', 114, 124)
    ctx.fillText('修 理', 910, 68)
    ctx.fillText('電池交換', 910, 124)
    for (const x of [207, 817]) ctx.fillRect(x, 39, 3, 114)
  })
  const dial = printing(256, 256, (ctx) => {
    ctx.fillStyle = '#f6eccb'
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = '#281f1d'
    ctx.font = 'bold 32px Georgia,serif'
    ctx.translate(128, 128)
    for (let i = 0; i < 60; i++) {
      ctx.fillRect(-1.5, -124, 3, i % 5 ? 5 : 12)
      ctx.rotate(Math.PI / 30)
    }
    for (let i = 1; i <= 12; i++)
      ctx.fillText(i, 89 * Math.sin((i * Math.PI) / 6), -89 * Math.cos((i * Math.PI) / 6))
  })
  const round = new T.CylinderGeometry(1, 1, 1, 32),
    face = new T.CircleGeometry(1, 32)
  function clock(x, y, r, color, hour, minute) {
    mesh(front, round, color, x, y, 0.273, r, 0.082, r).rotation.x = Math.PI / 2
    mesh(front, round, gold, x, y, 0.315, r * 0.89, 0.008, r * 0.89).rotation.x = Math.PI / 2
    mesh(front, face, dial, x, y, 0.32, r * 0.84, r * 0.84, 1)
    for (const [a, l, w, z] of [
      [((hour + minute / 60) * Math.PI) / 6, 0.48, 0.064, 0.324],
      [(minute * Math.PI) / 30, 0.73, 0.037, 0.329],
    ]) {
      build(
        black,
        x + 0.4 * r * l * Math.sin(a),
        y + 0.4 * r * l * Math.cos(a),
        z,
        w * r,
        l * r,
        0.005,
      ).rotation.z = -a
    }
    mesh(front, round, gold, x, y, 0.334, r * 0.049, 0.009, r * 0.049).rotation.x = Math.PI / 2
  }

  // Lower sliding track, transom and two pockets between the cases and room.
  build(zinc, 0, 0.046, 0.087, 1.7, 0.035, 0.21)
  build(teak, 0, 2.94, 0.033, 5.44, 1.28, 0.25)
  build(frost, 0, 2.497, 0.171, 1.67, 0.272, 0.029)
  for (let i = -4; i <= 4; i++) build(timber, i * 0.202, 2.497, 0.197, 0.032, 0.292, 0.036)
  const pane = new T.MeshStandardMaterial({
    color: 0xbaccd4,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    metalness: 0.3,
    roughness: 0.14,
  })
  for (const s of [-1, 1]) {
    // Keep leaves at the origin for batch(), then ninth positions each on its rail.
    const leaf = new T.Group()
    door.add(leaf)
    const part = (m, ...args) => box(leaf, m, ...args)
    part(teak, 0, 1.177, 0.055, 0.832, 2.28, 0.074)
    for (const a of [-1, 1]) {
      part(frost, 0, 1.451, 0.055 + a * 0.041, 0.713, 1.537, 0.019)
      part(timber, 0, 0.36, 0.055 + a * 0.043, 0.688, 0.463, 0.021)
      for (const y of [0.65, 1.067, 2.24]) part(timber, 0, y, 0.055 + a * 0.054, 0.828, 0.064, 0.027)
      for (const x of [-0.24, 0, 0.24]) part(teak, x, 1.45, 0.055 + a * 0.055, 0.019, 1.535, 0.021)
    }
    for (const y of [0.935, 1.196]) part(gold, -s * 0.362, y, 0.132, 0.041, 0.031, 0.055)
    part(gold, -s * 0.362, 1.066, 0.163, 0.026, 0.293, 0.026)

    const x = s * 1.78
    build(teak, x, 1.18, -0.063, 1.88, 2.36, 0.116)
    build(teak, 2.64 * s, 1.18, 0.102, 0.16, 2.36, 0.194)
    build(lining, x, 1.47, 0.197, 1.82, 1.82, 0.026)
    build(teak, x, 0.31, 0.288, 1.86, 0.62, 0.193)
    for (let i = -5; i <= 5; i++) build(timber, x + i * 0.149, 0.336, 0.391, 0.141, 0.451, 0.029)
    for (const u of [0.896, 2.66]) build(teak, s * u, 1.336, 0.312, 0.119, 2.672, 0.245)
    for (const y of [0.624, 1.217, 2.325]) {
      build(timber, x, y, 0.322, 1.759, 0.063, 0.274)
      build(gold, x, y, 0.461, 1.723, 0.011, 0.009)
      if (y > 1) build(strip, x, y - 0.042, 0.37, 1.54, 0.019, 0.033)
    }
    mesh(front, plane, pane, x, 1.475, 0.404, 1.661, 1.685, 1)
    build(zinc, x + 0.07 * s, 1.78, 0.417, 0.021, 1.05, 0.023)
    // Low mantel clocks on stepped plinths with folded stock cards.
    for (let i = -1; i <= 1; i++) {
      const u = x + 0.532 * i,
        r = (s === 1 ? [0.125, 0.164, 0.179] : [0.148, 0.195, 0.127])[i + 1]
      build(teak, u, 0.685, 0.286, 2.4 * r, 0.058, 0.137)
      build(timber, u, 0.755, 0.276, 1.59 * r, 0.09, 0.099)
      clock(u, 0.746 + r, r, [green, teak, shade][1 + i * s], 10 + i, 8 + 3 * i * s)
      build(cream, u + 0.144, 0.69, 0.376, 0.125, 0.068, 0.01).rotation.x = -0.29
    }
    if (s < 0) {
      const u = x - 0.395
      build(teak, u, 1.744, 0.247, 0.484, 0.877, 0.066)
      build(shade, u, 1.552, 0.283, 0.372, 0.384, 0.018)
      build(gold, u, 1.59, 0.3, 0.018, 0.315, 0.017)
      mesh(front, round, gold, u, 1.478, 0.306, 0.086, 0.023, 0.086).rotation.x = Math.PI / 2
      clock(u, 1.94, 0.261, teak, 7, 17)
      clock(x + 0.313, 1.787, 0.285, timber, 10, 8)
    } else {
      clock(x + 0.34, 1.86, 0.316, green, 10, 12)
      // Pair of leather watch straps on each padded display board.
      for (const i of [-1, 1]) {
        const u = x - 0.384 + i * 0.163
        build(shade, u, 1.693, 0.251, 0.302, 0.747, 0.06)
        build(i < 0 ? timber : black, u, 1.705, 0.292, 0.093, 0.59, 0.021)
        for (let j = 0; j < 4; j++) build(gold, u, 1.431 + j * 0.034, 0.306, 0.009, 0.008, 0.005)
        clock(u, 1.723, 0.108, i < 0 ? zinc : gold, 4 + i, 17)
        build(cream, u, 1.302, 0.378, 0.163, 0.087, 0.01).rotation.x = -0.3
      }
    }
  }

  build(green, 0, 3.21, 0.225, 4.52, 0.815, 0.18)
  mesh(front, plane, sign, 0, 3.21, 0.319, 4.42, 0.803, 1)
  for (const y of [2.802, 3.62]) build(zinc, 0, y, 0.236, 4.586, 0.042, 0.235)
  build(green, 0, 2.695, 0.588, 5.4, 0.065, 1.08).rotation.x = 0.185
  build(green, 0, 2.524, 1.114, 5.4, 0.182, 0.042)
  build(cream, 0, 2.468, 1.138, 5.4, 0.021, 0.012)
  for (let i = -5; i <= 5; i++) build(zinc, i * 0.532, 2.732, 0.588, 0.019, 0.021, 1.08).rotation.x = 0.185

  // Upstairs flat, sliding sash windows and narrow drying rails.
  build(plaster, 0, 5.126, -3.506, 5.44, 3.012, 7.012)
  build(zinc, 0, 6.661, -3.374, 5.44, 0.157, 7.514)
  for (const s of [-1, 1]) {
    const x = s * 1.229
    build(teak, x, 5.063, 0.058, 1.976, 1.714, 0.136)
    for (const a of [-1, 1]) {
      build(shade, x + a * 0.47, 5.074, 0.134, 0.892, 1.55, 0.023)
      build(zinc, x + a * 0.47, 4.932, 0.152, 0.931, 0.046, 0.024)
    }
    for (const y of [4.197, 5.978]) build(zinc, x, y, 0.166, 2.105, 0.082, 0.369)
    build(zinc, x, 4.79, 0.37, 2.028, 0.045, 0.041)
    for (let i = -6; i <= 6; i++) build(zinc, x + i * 0.164, 4.51, 0.37, 0.02, 0.577, 0.02)
    mesh(front, round, zinc, 2.526 * s, 4.657, 0.209, 0.054, 3.974, 0.054)
    for (const y of [3.75, 5.19, 6.48]) build(teak, s * 2.526, y, 0.138, 0.147, 0.051, 0.282)
  }
  build(zinc, 0, 5.655, 0.066, 0.356, 0.401, 0.134)
  for (let i = 0; i < 6; i++) build(shade, 0, 5.522 + i * 0.053, 0.146, 0.288, 0.025, 0.061)
  return { front, door }
}
