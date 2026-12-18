import * as T from 'three'
import { batch } from './street'

const pi = Math.PI

// The printing stays on the enamel, with the hands casting their own shadows.
function enamel(roman) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.translate(256, 256)
  const wash = ctx.createRadialGradient(-40, -46, 35, 0, 0, 256)
  wash.addColorStop(0, roman ? '#fffaf0' : '#ffefcf')
  wash.addColorStop(0.86, roman ? '#e5e1cf' : '#eddbb6')
  wash.addColorStop(1, '#ad865c')
  ctx.fillStyle = wash
  ctx.fillRect(-256, -256, 512, 512)
  ctx.strokeStyle = '#86663e'
  for (const r of [155, 159, 219, 238]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, pi * 2)
    ctx.stroke()
  }
  ctx.fillStyle = '#251c17'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = roman ? 'bold 40px serif' : 'bold 54px serif'
  for (let i = 0; i < 60; i++) {
    ctx.rotate(pi / 30)
    const n = (i + 1) / 5
    if (!Number.isInteger(n)) {
      ctx.fillRect(-1, -238, 2, 12)
      continue
    }
    ctx.fillRect(-4, -238, 8, 19)
    ctx.save()
    ctx.translate(0, -188)
    if (!roman) ctx.rotate((-n * pi) / 6)
    ctx.fillText(
      roman ? ['I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][n - 1] : String(n),
      0,
      1,
    )
    ctx.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshStandardMaterial({ map, roughness: 0.37 })
}

export function workshop(c) {
  const { mesh, box, paint, teak, black, gold, slate } = c
  const root = new T.Group()
  function at(parent, x, y, z, scale = 1) {
    const g = new T.Group()
    g.position.set(x, y, z)
    g.scale.setScalar(scale)
    parent.add(g)
    return g
  }
  const oak = paint(0x995132),
    ivory = paint(0xe9d6b0),
    steel = paint(0xc0c6c7, 0.46, 0.31),
    felt = paint(0x25504a),
    brass = paint(0xf1b95c, 0.5, 0.24)
  oak.userData.surface = 'wood'
  const faces = [enamel(false), enamel(true)]
  const cylinder = new T.CylinderGeometry(1, 1, 1, 24),
    print = new T.CircleGeometry(1, 48),
    bead = new T.SphereGeometry(1, 12, 8)
  function round(g, m, x, y, z, r, d, geo = cylinder) {
    mesh(g, geo, m, x, y, z, r, d, r).rotation.x = pi / 2
  }
  function dial(parent, x, y, z, r, hour, min, style = 0, metal = brass) {
    const g = at(parent, x, y, z, r)
    round(g, metal, 0, 0, 0, 1.09, 0.21)
    round(g, black, 0, 0, 0.1, 1.025, 0.04)
    mesh(g, print, faces[style], 0, 0, 0.122)
    for (const small of [true, false]) {
      const hand = at(g, 0, 0, small ? 0.16 : 0.2)
      hand.rotation.z = -pi * (small ? (hour + min / 60) / 6 : min / 30)
      const length = small ? 0.58 : 0.9
      box(hand, black, 0, length * 0.4, 0, small ? 0.067 : 0.033, length * 1.2, 0.022)
      mesh(hand, bead, black, 0, length * 0.77, 0, small ? 0.073 : 0.048, 0.123, 0.018)
    }
    round(g, metal, 0, 0, 0.23, 0.076, 0.054)
  }

  // Octagonal regulator with a recessed pendulum and turned brass bob.
  const wall = at(root, 0, 2.1, -6.72)
  box(wall, teak, 0, -0.29, 0, 0.69, 1.12, 0.22)
  box(wall, black, 0, -0.375, 0.114, 0.55, 0.83, 0.015)
  for (const s of [-1, 1]) {
    box(wall, oak, s * 0.31, -0.34, 0.14, 0.088, 1, 0.105)
    for (const x of [0.273, 0.337]) box(wall, gold, s * x, -0.34, 0.195, 0.009, 0.94, 0.012)
    for (const y of [-0.74, -0.09]) box(wall, teak, s * 0.31, y, 0.16, 0.116, 0.052, 0.13)
  }
  for (const [y, w, d, m] of [
    [-0.82, 0.79, 0.31, oak],
    [-0.875, 0.71, 0.27, teak],
    [-0.92, 0.57, 0.24, oak],
    [-0.78, 0.735, 0.32, gold],
  ]) {
    box(wall, m, 0, y, 0.047, w, m === gold ? 0.014 : 0.064, d)
  }
  const pendulum = at(wall, 0, 0, 0)
  box(pendulum, brass, 0, -0.27, 0.156, 0.028, 0.61, 0.023)
  round(pendulum, gold, 0, -0.535, 0.165, 0.191, 0.038)
  mesh(pendulum, c.sphere, brass, 0, -0.535, 0.188, 0.176, 0.176, 0.045)
  round(pendulum, gold, 0, -0.535, 0.235, 0.03, 0.015)
  pendulum.children.forEach((part) => {
    part.userData.moving = true
  })
  const octagon = new T.CylinderGeometry(1, 1, 1, 8, 1, false, pi / 8)
  for (const [m, r, z, d] of [
    [teak, 0.566, 0.056, 0.304],
    [oak, 0.549, 0.214, 0.04],
    [gold, 0.515, 0.238, 0.01],
    [teak, 0.502, 0.251, 0.022],
  ]) {
    round(wall, m, 0, 0.411, z, r, d, octagon)
  }
  dial(wall, 0, 0.411, 0.271, 0.407, 9, 0)
  mesh(wall, new T.TorusGeometry(0.429, 0.014, 8, 64), brass, 0, 0.411, 0.317)
  for (const x of [-0.108, 0.108]) {
    round(wall, gold, x, 0.325, 0.323, 0.018, 0.009)
    round(wall, black, x, 0.325, 0.329, 0.013, 0.005)
  }

  function drawers(g) {
    box(g, teak, 0, 0.191, 0, 0.561, 0.382, 0.282)
    box(g, oak, 0, 0.39, 0, 0.582, 0.028, 0.306)
    for (let i = 0; i < 9; i++) {
      const x = ((i % 3) - 1) * 0.18,
        y = 0.071 + Math.floor(i / 3) * 0.12
      const z = i === 5 ? 0.205 : 0.15
      box(g, oak, x, y, z - 0.06, 0.169, 0.11, 0.124)
      box(g, gold, x, y + 0.018, z + 0.005, 0.095, 0.042, 0.008)
      box(g, ivory, x, y + 0.018, z + 0.01, 0.079, 0.027, 0.005)
      box(g, brass, x, y - 0.024, z + 0.017, 0.052, 0.013, 0.032)
    }
  }
  function mantel(g, k) {
    const casing = k % 2 ? oak : teak
    box(g, teak, 0, 0.023, 0, 0.556, 0.046, 0.203)
    box(g, gold, 0, 0.05, 0, 0.533, 0.009, 0.19)
    box(g, casing, 0, 0.071, 0, 0.526, 0.034, 0.187)
    if (k % 2) {
      round(g, casing, 0, 0.243, 0, 0.184, 0.164)
      box(g, casing, 0, 0.16, 0, 0.368, 0.16, 0.164)
      for (const s of [-1, 1]) {
        box(g, casing, s * 0.209, 0.134, 0, 0.063, 0.11, 0.142)
        box(g, gold, s * 0.209, 0.193, 0, 0.063, 0.009, 0.142)
      }
    } else {
      box(g, casing, 0, 0.251, 0, 0.417, 0.338, 0.15)
      box(g, oak, 0, 0.426, 0, 0.462, 0.036, 0.192)
      box(g, teak, 0, 0.452, 0, 0.396, 0.024, 0.164)
      for (const x of [-0.19, 0.19]) {
        mesh(g, cylinder, oak, x, 0.25, 0.077, 0.023, 0.33, 0.023)
        for (const y of [0.103, 0.394]) mesh(g, cylinder, brass, x, y, 0.077, 0.028, 0.03, 0.028)
      }
    }
    dial(g, 0, 0.247, 0.091, 0.139, k % 12, (k * 17) % 60, k % 2)
  }
  function display(g, k, boxed) {
    for (const s of [-1, 1]) {
      const stand = at(g, s * 0.127, 0, s * 0.024)
      const leather = s < 0 ? teak : black
      const finish = s < 0 ? brass : steel
      if (boxed) {
        box(stand, leather, 0, 0.042, 0, 0.216, 0.084, 0.213)
        box(stand, ivory, 0, 0.085, 0, 0.187, 0.016, 0.19)
        box(stand, gold, 0, 0.059, 0.108, 0.043, 0.018, 0.008)
        const lid = at(stand, 0, 0.081, -0.092)
        lid.rotation.x = -0.18
        box(lid, leather, 0, 0.101, 0, 0.216, 0.205, 0.043)
        box(lid, ivory, 0, 0.101, 0.022, 0.185, 0.166, 0.011)
      } else {
        box(stand, teak, 0, 0.016, 0, 0.146, 0.032, 0.143)
        box(stand, finish, 0, 0.138, -0.014, 0.019, 0.229, 0.017)
      }
      const cuff = at(stand, 0, boxed ? 0.138 : 0.214, boxed ? 0.013 : 0.008)
      cuff.rotation.x = boxed ? -0.79 : -0.21
      mesh(cuff, cylinder, ivory, 0, 0, 0, 0.055, 0.098, 0.055).rotation.z = pi / 2
      mesh(cuff, cylinder, leather, 0, 0, 0, 0.059, 0.039, 0.059).rotation.z = pi / 2
      dial(cuff, 0, 0, 0.06, 0.035, k + s, 13, 0, finish)
    }
  }
  function books(g, k) {
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.06,
        h = 0.252 + 0.058 * Math.cos(i * 2 + k),
        m = [teak, slate, felt, oak][(i + k) % 4]
      box(g, m, x, h / 2, 0, 0.059, h, 0.21)
      box(g, ivory, x, h - 0.003, 0, 0.05, 0.009, 0.19)
      for (const y of [0.031, h - 0.041, h - 0.051]) box(g, gold, x, y, 0.106, 0.054, 0.004, 0.003)
    }
  }
  // Lay out each shelf separately so that stock clusters by use.
  const stock = ['DBMMDBDM', 'WMXWMMXW', 'MBMMWMBM', 'BMDDBDMD', 'MXWWMXMW', 'MMBMMWBM']
  stock.forEach((row, j) => {
    const s = j < 3 ? -1 : 1
    Array.from(row).forEach((item, i) => {
      const k = j * 8 + i + 1
      const g = at(root, s * 2.258, 0.686 + (j % 3) * 0.638, -1.361 - i * 0.676)
      g.rotation.y = (-s * pi) / 2 + 0.075 * Math.sin(k)
      if (item === 'D') drawers(g)
      if (item === 'B') books(g, k)
      if (item === 'M') {
        g.scale.setScalar(0.87 + 0.17 * Math.cos(k * 3.7))
        mantel(g, k)
      }
      if (item === 'W' || item === 'X') display(g, k, item === 'X')
    })
  })
  const bench = at(root, 0, 1.033, -4.61)
  box(bench, felt, 0, 0.003, 0, 0.924, 0.006, 0.746)
  const wheels = []
  function wheel(parent, x, y, z, r, n) {
    const g = new T.Group()
    const rim = new T.CylinderGeometry(0.94, 0.94, 0.103, n, 1, true)
    mesh(g, rim, gold, 0, 0, 0)
    mesh(g, new T.RingGeometry(0.81, 0.94, n), brass, 0, 0.0515, 0).rotation.x = -pi / 2
    for (let i = 0; i < n; i++) {
      const a = (2 * pi * i) / n
      box(g, gold, 0.96 * Math.sin(a), 0, 0.96 * Math.cos(a), pi / n, 0.106, 0.113).rotation.y = a
    }
    for (let i = 0; i < 3; i++) box(g, brass, 0, 0, 0, 0.091, 0.095, 1.73).rotation.y = (i * pi) / 3
    mesh(g, cylinder, gold, 0, 0, 0, 0.18, 0.19, 0.18)
    mesh(g, cylinder, steel, 0, 0.103, 0, 0.079, 0.042, 0.079)
    if (parent === mechanism) {
      batch(g)
      g.children.forEach((o) => {
        o.userData.moving = true
      })
      wheels.push(g)
    }
    g.position.set(x, y, z)
    g.scale.setScalar(r)
    parent.add(g)
  }
  const mechanism = at(bench, -0.065, 0.006, 0.058)
  c.disk(mechanism, teak, 0.031, 0.187, 0.062)
  c.disk(mechanism, gold, 0.068, 0.176, 0.018)
  c.disk(mechanism, slate, 0.078, 0.159, 0.006)
  c.ring(mechanism, brass, 0.087, 0.169, 0.008)
  wheel(mechanism, -0.054, 0.092, 0.027, 0.092, 36)
  wheel(mechanism, 0.075, 0.104, -0.022, 0.071, 28)
  wheel(mechanism, 0.069, 0.116, 0.085, 0.046, 18)
  wheel(mechanism, -0.027, 0.127, -0.091, 0.052, 20)
  for (const [x, z] of [
    [-0.14, -0.055],
    [0.012, 0.134],
    [0.134, -0.072],
  ]) {
    mesh(mechanism, cylinder, brass, x, 0.112, z, 0.011, 0.064, 0.011)
    box(mechanism, black, x, 0.145, z, 0.015, 0.002, 0.003).rotation.y = x * 8
  }
  wheel(bench, 0.206, 0.012, 0.183, 0.064, 26)
  wheel(bench, 0.133, 0.011, 0.28, 0.042, 18)
  // Removed dial, screw tray and a black flared eye loupe.
  const removed = at(bench, -0.234, 0.023, -0.209)
  removed.rotation.x = -pi / 2
  dial(removed, 0, 0, 0, 0.135, 5, 42, 1, steel)
  const tray = at(bench, 0.058, 0.006, -0.229)
  c.disk(tray, steel, 0.006, 0.106, 0.012)
  c.ring(tray, steel, 0.021, 0.1, 0.012)
  for (let i = 0; i < 13; i++) {
    const r = 0.026 + 0.005 * i
    mesh(
      tray,
      cylinder,
      i % 3 ? black : gold,
      r * Math.sin(i * 4),
      0.02,
      r * Math.cos(i * 4),
      0.008,
      0.016,
      0.008,
    )
  }
  const loupe = at(bench, 0.299, 0.006, -0.249)
  mesh(loupe, new T.CylinderGeometry(0.047, 0.082, 0.123, 32), black, 0, 0.062, 0)
  c.disk(loupe, slate, 0.125, 0.039, 0.004)
  c.ring(loupe, brass, 0.129, 0.043, 0.005)
  c.ring(loupe, black, 0.012, 0.079, 0.009)
  for (let i = 0; i < 3; i++) {
    const tool = at(bench, 0.286 + i * 0.063, 0.024, 0.067 - i * 0.056)
    tool.rotation.y = 0.23 - 0.13 * i
    round(tool, steel, 0, 0, -0.056, 0.006, 0.197)
    round(tool, [oak, black, teak][i], 0, 0, 0.08, 0.017, 0.17)
    round(tool, brass, 0, 0, 0.01, 0.018, 0.022)
    round(tool, steel, 0, 0, 0.17, 0.018, 0.016)
    box(tool, steel, 0, 0, -0.16, 0.011, 0.003, 0.025)
  }
  const tweezers = at(bench, -0.346, 0.014, 0.136)
  tweezers.rotation.y = 0.318
  for (const s of [-1, 1]) box(tweezers, steel, s * 0.012, 0, 0, 0.007, 0.015, 0.304).rotation.y = -s * 0.067
  return { stock: root, pendulum, wheels }
}
