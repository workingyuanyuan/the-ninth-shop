import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function transit() {
  const root = new T.Group()
  const traffic = []
  const pi = Math.PI
  const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.21, metalness: 0.42 })
  const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 })
  const glass = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.08,
    metalness: 0.29,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const lamp = new Map()
  const ivory = 0xf9edd0,
    mint = 0x369988,
    navy = 0x18384b,
    black = 0x101619,
    silver = 0xd2d7d8,
    red = 0xff2511,
    amber = 0xffab31
  function canvas(w, h, draw) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d'), w, h)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }
  const shadow = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: canvas(128, 64, (g, w, h) => {
      g.scale(w, h)
      const grad = g.createRadialGradient(0.5, 0.5, 0.21, 0.5, 0.5, 0.5)
      grad.addColorStop(0, '#090604eb')
      grad.addColorStop(1, '#09060400')
      g.fillStyle = grad
      g.fillRect(0, 0, 1, 1)
    }),
  })
  function vehicle(type, length, width, radius, axles, lane, sign, phase) {
    const bus = type === 'bus',
      truck = type === 'truck',
      taxi = type === 'taxi'
    const body = new T.Group(),
      wheels = []
    body.name = type
    const l = length / 2,
      b = width / 2
    const paint = bus ? mint : truck ? ivory : black
    const bins = new Map()
    function add(geometry, color, x, y, z, material = metal, rz = 0, rx = 0, ry = 0) {
      let geo = geometry.index ? geometry.toNonIndexed() : geometry
      geo.rotateZ(rz)
      geo.rotateX(rx)
      geo.rotateY(ry)
      geo.translate(x, y, z)
      if (material === lamp) {
        if (!lamp.has(color))
          lamp.set(color, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 3 }))
        material = lamp.get(color)
      }
      if (material.vertexColors) {
        const c = new T.Color(color),
          a = new Float32Array(geo.attributes.position.count * 3)
        for (let i = 0; i < a.length; i += 3) c.toArray(a, i)
        geo.setAttribute('color', new T.BufferAttribute(a, 3))
      }
      if (!bins.has(material)) bins.set(material, [])
      bins.get(material).push(geo)
    }
    const box = (c, x, y, z, w, h, d, m = metal, round = 0, angle = 0) =>
      add(
        round ? new RoundedBoxGeometry(w, h, d, 1, round) : new T.BoxGeometry(w, h, d),
        c,
        x,
        y,
        z,
        m,
        angle,
      )
    const oval = (c, x, y, z, w, h, d, m = matte) =>
      add(new T.SphereGeometry(1, 12, 8).scale(w, h, d), c, x, y, z, m)
    function flush(group) {
      for (const [m, list] of bins) {
        const mesh = new T.Mesh(mergeGeometries(list), m)
        group.add(mesh)
      }
      bins.clear()
    }
    function label(str, bg, fg, shine = 0) {
      const map = canvas(512, 128, (g, w, h) => {
        g.fillStyle = bg
        g.fillRect(0, 0, w, h)
        g.font = 'bold 88px "Noto Sans CJK JP", sans-serif'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillStyle = fg
        g.fillText(str, w / 2, h / 2, w - 14)
      })
      return new T.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: 0xffecd8,
        emissiveIntensity: shine,
      })
    }
    function decal(m, x, y, z, w, h, angle) {
      add(new T.PlaneGeometry(w, h), 0xffffff, x, y, z, m, 0, 0, angle)
    }
    // Build both tyres on an axle in local coordinates so they rotate as one.
    for (const x of axles) {
      const axle = new T.Group()
      axle.position.set(x, radius, 0)
      for (const s of [-1, 1]) {
        const rim = (c, r, d, offset, mat = metal) =>
          add(new T.CylinderGeometry(r, r, d, 28), c, 0, 0, s * (b + offset), mat, 0, pi / 2)
        rim(0x151516, radius, 0.21, -0.068, matte)
        rim(0x272423, radius * 0.89, 0.025, 0.03, matte)
        rim(silver, radius * 0.65, 0.04, 0.043)
        rim(black, radius * 0.54, 0.03, 0.053)
        rim(silver, radius * 0.28, 0.045, 0.071)
        for (let j = 0; j < 9; j++) {
          const a = (2 * pi * j) / 9
          box(
            silver,
            Math.cos(a) * radius * 0.38,
            Math.sin(a) * radius * 0.38,
            s * (b + 0.074),
            radius * 0.34,
            radius * 0.099,
            0.018,
            metal,
            0,
            a,
          )
        }
      }
      flush(axle)
      body.add(axle)
      wheels.push(axle)
    }
    add(new T.PlaneGeometry(length * 1.49, width * 1.67), 0, 0, 0.019, 0, shadow, 0, -pi / 2)
    const sill = bus ? 1.36 : truck ? 1.15 : 0.89
    box(black, 0, 0.36, 0, length - 0.32, 0.23, width - 0.35, matte, 0.07)
    box(paint, 0, (sill + 0.34) / 2, 0, length, sill - 0.34, width, metal, 0.098)
    const plate = label(
      bus ? '練馬  12-58' : truck ? '足立  63-42' : '品川  18-06',
      truck ? '#f5bb38' : '#154637',
      truck ? '#17181b' : '#fffce5',
      0.32,
    )
    for (const s of [-1, 1]) {
      box(taxi ? silver : black, s * l, 0.409, 0, 0.114, 0.13, width - 0.09, metal, 0.033)
      decal(plate, s * (l + 0.067), 0.484, 0, 0.395, 0.177, (s * pi) / 2)
      for (const x of axles) {
        oval(black, x, radius, s * (b - 0.018), radius * 1.09, radius * 1.09, 0.043)
      }
      const y = bus ? 0.87 : 0.662
      box(ivory, l + 0.02, y, s * (b - 0.29), 0.075, 0.16, 0.324, lamp, 0.036)
      box(red, -l - 0.02, y, s * (b - 0.27), 0.063, 0.174, 0.299, lamp, 0.035)
      for (const t of [-1, 1]) box(amber, t * (l - 0.02), y, s * (b - 0.09), 0.118, 0.147, 0.123, lamp, 0.024)
      box(silver, 0, sill - 0.113, s * b, length - 0.16, 0.026, 0.023)
      box(black, l - 0.273, sill + 0.041, s * (b - 0.043), 0.045, 0.21, 0.034)
      box(black, l - 0.273, sill + 0.14, s * (b + 0.076), 0.051, 0.047, 0.26)
      box(black, l - 0.265, sill + 0.212, s * (b + 0.198), 0.097, bus ? 0.341 : 0.136, 0.148, metal, 0.038)
    }
    for (let j = 0; j < 5; j++) box(black, l + 0.008, 0.583 + 0.056 * j, 0, 0.031, 0.032, width - 0.976)
    function passenger(x, z, y) {
      oval(0x2a2625, x, y - 0.268, z, 0.162, 0.262, 0.198)
      oval(0x815140, x + 0.034, y, z, 0.105, 0.137, 0.098)
      oval(0x201b18, x, y + 0.034, z, 0.126, 0.138, 0.103)
      box(navy, x - 0.134, y - 0.22, z, 0.122, 0.511, 0.445, matte, 0.057)
    }
    if (bus) {
      const dest = label('東 ０８　東京駅北口', '#201c17', '#ffc76b', 1.6)
      const badge = label('都 市 交 通', '#369988', '#fff7d2')
      box(ivory, 0, 2.76, 0, length, 0.388, width, metal, 0.092)
      box(ivory, -0.82, 3.038, 0, 4.84, 0.239, 1.84, metal, 0.107)
      box(black, 0, 1.37, 0, length - 0.1, 0.134, width - 0.132, matte)
      for (const s of [-1, 1]) {
        box(ivory, 0, 1.166, s * b, length - 0.127, 0.31, 0.036)
        box(navy, 0, 0.95, s * b, length - 0.12, 0.062, 0.033)
        box(black, 0, 1.417, s * b, length - 0.06, 0.13, 0.035)
        box(0x527781, 0, 2.012, s * (b - 0.037), length - 0.138, 1.123, 0.028, glass)
        box(black, 0, 2.314, s * b, length - 0.088, 0.033, 0.037)
        for (let j = 0; j <= 10; j++) {
          const x = (length - 0.146) * (j / 10 - 0.5)
          box(black, x, 2.01, s * b, 0.1, 1.19, 0.044)
          if (j === 10) continue
          if ((j === 5 || j === 9) && s === -1) {
            for (const t of [0.25, 0.75]) {
              box(black, x + t, 0.993, s * (b + 0.03), 0.493, 1.289, 0.037)
              box(0x344348, x + t, 1.188, s * (b + 0.058), 0.407, 0.828, 0.021)
              box(silver, x + t, 0.554, s * (b + 0.059), 0.39, 0.05, 0.022)
            }
            box(black, x + 0.5, 2, s * b, 0.057, 1.166, 0.065)
          } else if (j % 3 !== 1 && j !== 9) passenger(x + 0.45, s * 0.798, 1.856 + (j % 4) * 0.035)
        }
        box(0x507279, s * (l - 0.026), 2, 0, 0.028, 1.144, width - 0.059, glass)
        box(black, s * l, 2, 0, 0.024, 1.206, 0.052)
        decal(dest, s * (l + 0.006), 2.755, 0, 1.943, 0.284, (s * pi) / 2)
        decal(dest, 3.07, 2.766, s * (b + 0.005), 1.73, 0.24, s < 0 ? pi : 0)
        decal(badge, -1.412, 0.745, s * (b + 0.011), 1.57, 0.28, s < 0 ? pi : 0)
        box(ivory, 0, 2.589, s * 0.64, 8.7, 0.067, 0.082, lamp)
        for (let j = 0; j < 7; j++) box(black, -4.36, 0.542 + j * 0.063, s * (b + 0.005), 0.836, 0.027, 0.022)
        for (let j = 0; j < 11; j++) box(silver, -2.36 + j * 0.32, 3.044, s * 0.924, 0.073, 0.146, 0.021)
      }
      passenger(l - 0.637, 0.63, 1.989)
    }
    if (truck) {
      const badge = label('東 京　青 果 便', '#f7eddb', '#194838')
      box(ivory, -0.631, 1.376, 0, 2.081, 1.664, width + 0.029, metal, 0.055)
      box(ivory, 1.043, 1.817, 0, 1.103, 0.132, width, metal, 0.065)
      box(0x587686, 1.571, 1.44, 0, 0.027, 0.712, width - 0.068, glass, 0, 0.21)
      for (const s of [-1, 1]) {
        box(black, 1.571, 1.44, s * (b - 0.034), 0.083, 0.717, 0.068, metal, 0, 0.21)
        box(ivory, 0.563, 1.418, s * (b - 0.048), 0.137, 0.684, 0.089)
        box(0x587686, 1.071, 1.422, s * (b - 0.046), 0.914, 0.657, 0.027, glass)
        box(black, 0.749, 1.009, s * (b + 0.018), 0.135, 0.047, 0.031)
        box(mint, -0.631, 0.968, s * (b + 0.023), 2.036, 0.166, 0.025)
        decal(badge, -0.631, 1.469, s * (b + 0.033), 1.842, 0.426, s < 0 ? pi : 0)
        for (const x of [-1.624, 0.35]) box(silver, x, 1.389, s * (b + 0.018), 0.084, 1.604, 0.046)
        for (const y of [0.674, 2.148]) box(silver, -0.631, y, s * (b + 0.018), 2.056, 0.058, 0.036)
        box(silver, -1.687, 1.398, s * 0.335, 0.047, 1.41, 0.049)
        for (let j = 0; j < 3; j++) box(silver, -1.69, 0.841 + j * 0.548, s * 0.631, 0.057, 0.067, 0.156)
      }
      passenger(0.99, 0.295, 1.514)
    }
    if (taxi) {
      const badge = label('都 南 タ ク シ ー', '#111517', '#f6d485')
      const sign = label('無 線', '#ffeba2', '#103f52', 1.45)
      box(black, -0.181, 1.444, 0, 2.144, 0.131, 1.578, metal, 0.063)
      box(black, -0.206, 1.56, 0, 0.506, 0.155, 0.468, metal, 0.05)
      box(amber, -0.206, 1.65, 0, 0.462, 0.18, 0.416, lamp, 0.056)
      for (const s of [-1, 1]) {
        decal(sign, -0.206, 1.65, s * 0.212, 0.397, 0.136, s < 0 ? pi : 0)
        box(0x446574, -0.171, 1.136, s * 0.776, 2.082, 0.525, 0.036, glass)
        box(silver, -0.184, 0.91, s * 0.798, 2.976, 0.038, 0.05)
        box(black, -0.179, 1.13, s * 0.792, 0.112, 0.555, 0.071)
        box(0x446574, -0.182 + s * 1.29, 1.143, 0, 0.037, 0.716, 1.551, glass, 0, s * 0.719)
        for (const t of [-1, 1]) {
          box(black, -0.182 + t * 1.29, 1.143, s * 0.781, 0.093, 0.762, 0.081, metal, 0, t * 0.719)
          box(silver, -0.528 + t * 0.589, 0.72, s * (b + 0.016), 0.172, 0.032, 0.032)
          const wedge = new T.BufferGeometry()
          wedge.setAttribute(
            'position',
            new T.Float32BufferAttribute([0, 0, 0, t * 0.463, 0, 0, 0, 0.523, 0], 3),
          )
          wedge.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2))
          wedge.computeVertexNormals()
          add(wedge, 0x446574, -0.182 + t * 1.034, 0.891, s * 0.776, glass)
        }
        box(0xc7a348, 0, 0.576, s * b, length - 0.183, 0.026, 0.017)
        decal(badge, 0.585, 0.696, s * (b + 0.014), 0.749, 0.145, s < 0 ? pi : 0)
      }
      passenger(0.304, 0.367, 1.174)
      passenger(-0.782, -0.418, 1.183)
    }
    flush(body)
    body.rotation.y = sign === 1 ? 0 : pi
    body.position.z = lane
    root.add(body)
    traffic.push({ body, wheels, radius, sign, phase })
  }
  vehicle('bus', 10.15, 2.42, 0.467, [-2.96, 3.08], 37.56, 1, 58)
  vehicle('truck', 3.36, 1.46, 0.282, [-1.064, 1.141], 41.25, -1, 37)
  vehicle('taxi', 4.64, 1.714, 0.328, [-1.396, 1.346], 37.56, 1, 128)
  function update(timeSeconds) {
    for (const { body, wheels, radius, sign, phase } of traffic) {
      const distance = timeSeconds * (sign > 0 ? 8.9 : 10.41)
      body.position.x = sign * (((distance + phase) % 150) - 75)
      for (const axle of wheels) axle.rotation.z = -distance / radius
    }
  }
  update(0)
  return { root, update, bus:traffic[0].body }
}
