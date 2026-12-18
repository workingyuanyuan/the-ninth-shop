import * as T from 'three'
import { lots } from './layout'

export function trim({ mat, add, box, post, line, span, block, steel, ink, wood, cream, red, dark }) {
  const finish = (color, surface, metalness = 0, roughness = 0.61) => {
    const m = mat(color, { roughness, metalness })
    m.userData.surface = surface
    return m
  }
  const bronze = finish(0xb88a4d, 'metal', 0.65, 0.29),
    enamel = finish(0x285052, 'paint', 0.19, 0.29),
    zinc = finish(0xa1a59d, 'metal', 0.53, 0.32),
    cedar = finish(0x965932, 'wood'),
    slate = finish(0x334153, 'paint'),
    ochre = finish(0xe7a331, 'paint'),
    opal = mat(0xffebba, { emissive: 0xffb365, emissiveIntensity: 2.7 })
  const sides = [-1, 1],
    pi = Math.PI

  function umbrellas(x, z, colors) {
    block(x, z, 0.274, 0.45)
    box(x, 0.067, z, 0.268, 0.073, 0.446, enamel)
    box(x, 0.106, z, 0.23, 0.01, 0.41, ink)
    for (const s of sides) {
      for (const t of sides) post(x + s * 0.117, 0.293, z + t * 0.205, 0.012, 0.435, zinc)
      for (const h of [0.171, 0.475]) {
        box(x + s * 0.117, h, z, 0.023, 0.037, 0.428, enamel)
        box(x, h, z + s * 0.205, 0.236, 0.037, 0.02, enamel)
      }
      box(x, 0.475, z + s * 0.069, 0.23, 0.018, 0.013, zinc)
    }
    for (const [j, color] of colors.entries()) {
      const u = z + (j - 1) * 0.136,
        h = [0.655, 0.595, 0.62][j],
        X = x + 0.047 * (j % 2 ? 1 : -1)
      post(X, 0.23, u, 0.007, 0.25, zinc)
      // Pleated fabric gathered under a snap band.
      const g = new T.CylinderGeometry(1, 1, h, 24, 6, true)
      const p = g.attributes.position
      for (let k = 0; k < p.count; k++) {
        const a = k % 25,
          row = Math.floor(k / 25)

        const r = (a % 2 ? 0.71 : 1) * [0.013, 0.058, 0.043, 0.04, 0.029, 0.019, 0.006][row]
        p.setXYZ(
          k,
          p.getX(k) * r,
          h * ([1, a % 2 ? 0.908 : 0.971, 0.75, 0.5, 0.33, 0.16, 0][row] - 0.5),
          p.getZ(k) * r,
        )
      }
      g.computeVertexNormals()
      add(g, color, X, 0.176 + h / 2, u)
      post(X, 0.176 + h * 0.75, u, 0.044, 0.031, color)
      post(X, 0.183 + h, u, 0.023, 0.035, ink)
      post(X, 0.257 + h, u, 0.011, 0.14, zinc)
      const grip = j === 0 ? bronze : cream
      post(X, 0.318 + h, u, 0.016, 0.062, grip)
      add(new T.TorusGeometry(0.045, 0.015, 8, 16, pi), grip, X + (j % 2 ? -0.045 : 0.045), 0.349 + h, u)
      post(X + (j % 2 ? -0.09 : 0.09), 0.328 + h, u, 0.015, 0.043, grip)
    }
  }
  for (const [id, x, z, , style] of lots) {
    const s = -Math.sign(x),
      X = (d) => x + s * d,
      cafe = id === 'cafe',
      w = cafe ? 8 : 7.5,
      base = cafe ? 3.65 : 3.35
    const pipe = z - w * 0.473
    // Drain shoe, joint sleeves and band clamps on the original downspout.
    post(X(0.11), 0.253, pipe, 0.084, 0.433, dark)
    post(X(0.11), 0.47, pipe, 0.093, 0.067, zinc)
    for (const h of [1, 2.36, 3.72, 5.08]) {
      box(X(0.063), h, pipe, 0.144, 0.046, 0.224, steel)
      for (const a of sides)
        line([X(0.13), h, pipe + a * 0.098], [X(0.151), h, pipe + a * 0.098], 0.013, zinc)
    }
    const setback = id === 'records' ? 0.49 : 0
    const metal = style % 2 ? steel : bronze
    box(X(0.141 - setback), base + 0.074, z, 0.288, 0.092, w - 0.09, ink)
    box(X(0.29 - setback), base + 0.086, z, 0.023, 0.077, w - 0.083, metal)
    for (let i = -3; i <= 3; i++) box(X(0.143 - setback), base + 0.008, z + i, 0.284, 0.046, 0.061, steel)
    // Power feeds follow the eave, then drop into a weatherproof switch box.
    box(X(0.108 - setback / 2), base + 0.215, z, 0.235 + setback, 0.046, 0.058, steel)
    const edge = z + w / 2 - 0.183
    span([X(0.204), base + 0.213, pipe], [X(0.204), base + 0.213, z], 0.081, 0.012)
    span([X(0.204), base + 0.213, z], [X(0.204), base + 0.213, edge], 0.063, 0.012)
    post(X(0.12), base - 0.556, edge, 0.021, 1.527, steel)
    box(X(0.104), base - 1.47, edge, 0.213, 0.332, 0.243, steel)
    box(X(0.22), base - 1.47, edge, 0.027, 0.296, 0.213, zinc)
    for (let i = 0; i < 4; i++) box(X(0.238), base - 1.565 + i * 0.022, edge, 0.014, 0.011, 0.134, ink)
    line([X(0.12), base + 0.193, edge], [X(0.206), base + 0.213, edge], 0.022, steel)

    if (id === 'books' || id === 'cafe' || id === 'barber') {
      umbrellas(
        X(0.211),
        z + (cafe ? -1.398 : id === 'books' ? 1.473 : -1.44),
        cafe ? [slate, red] : id === 'books' ? [red, cream, enamel] : [slate, ochre],
      )
    }
    if (['records', 'books', 'barber', 'laundry', 'cafe'].includes(id)) {
      const m = id === 'laundry' ? slate : id === 'barber' ? enamel : wood
      box(X(0.344), 0.04, z, 0.665, 0.018, 1.654, ink)
      for (let j = -14; j <= 14; j++) box(X(0.344 + j * 0.021), 0.052, z, 0.015, 0.009, 1.582, m)
      for (const t of sides) box(X(0.344), 0.052, z + t * 0.756, 0.617, 0.011, 0.016, cream)
    }
    // Deep sills and little sliding-window tracks.
    if (['barber', 'records', 'laundry', 'books'].includes(id)) {
      const h = { books: 0.606, records: 0.587, laundry: 0.635, barber: 0.635 }[id]
      for (const t of sides) {
        const u = z + t * 2.31
        box(X(0.039), h, u, 0.183, 0.052, 2.62, id === 'books' ? wood : ink)
        for (const d of [0.035, 0.088]) box(X(d), h + 0.03, u, 0.009, 0.009, 2.61, metal)
        for (const y of [0.118, 2.365]) box(X(0.022), y, u, 0.066, 0.036, 2.59, metal)
      }
    }
    // Swivel shades above hand-lettered shop boards.
    if (['books', 'izakaya', 'records', 'barber'].includes(id)) {
      for (const t of [-2.36, 0, 2.36]) {
        box(X(0.06), 3.298, z + t, 0.133, 0.122, 0.143, ink)
        line([X(0.097), 3.309, z + t], [X(0.527), 3.364, z + t], 0.018, steel)
        const shade = id === 'barber' ? enamel : ink
        add(new T.CylinderGeometry(0.056, 0.157, 0.113, 16), shade, X(0.525), 3.302, z + t).rotation.z =
          -s * 0.32
        const bulb = post(X(0.503), 3.239, z + t, 0.129, 0.018, opal, 16)
        bulb.rotation.z = -s * 0.32
      }
    }
    if (id === 'produce' || id === 'ramen' || id === 'laundry') {
      // Window guards with capped ends and offset masonry anchors.
      for (const t of sides) {
        const u = z + t * 1.71
        for (const h of [4.013, 4.666]) box(X(0.235), h, u, 0.048, 0.045, 2.033, steel)
        for (let j = -6; j <= 6; j++) box(X(0.235), 4.34, u + j * 0.159, 0.019, 0.634, 0.02, steel)
        for (const a of sides) box(X(0.121), 4.022, u + a * 0.945, 0.26, 0.087, 0.072, ink)
      }
    }
  }
  // The exposed gables on the west alley frame the sunset.
  for (const s of sides) {
    const Z = (d) => (s === 1 ? -11 : -3.25) + s * d
    box(-8.75, 0.161, Z(0.034), 6.996, 0.315, 0.073, dark)
    for (const x of [-7.6, -10.27]) {
      for (const dx of [-0.753, 0, 0.753]) box(x + dx, 4.881, Z(0.125), 0.044, 1.38, 0.077, steel)
      for (const y of [4.264, 5.278, 5.545]) box(x, y, Z(0.126), 1.555, 0.044, 0.073, steel)
      box(x, 5.746, Z(0.216), 1.965, 0.068, 0.482, ink)
      box(x, 5.746, Z(0.455), 1.973, 0.092, 0.034, zinc)
      for (const a of sides)
        line([x + a * 0.69, 5.562, Z(0.044)], [x + a * 0.69, 5.71, Z(0.388)], 0.021, steel)
    }
    // Tiled cap over a timber soffit, supported by bolted knees.
    box(-8.75, 3.179, Z(0.37), 6.98, 0.074, 0.806, wood).rotation.x = s * 0.112
    box(-8.75, 3.226, Z(0.371), 6.98, 0.042, 0.816, enamel).rotation.x = s * 0.112
    box(-8.75, 3.14, Z(0.793), 7, 0.11, 0.055, steel)
    for (let j = 0; j < 14; j++) {
      const x = -5.5 - j * 0.5
      box(x, 3.26, Z(0.37), 0.033, 0.036, 0.8, steel).rotation.x = s * 0.112
      box(x, 3.093, Z(0.366), 0.063, 0.091, 0.751, cedar).rotation.x = s * 0.112
      if (j % 4 === 0) {
        box(x, 2.967, Z(0.039), 0.111, 0.498, 0.086, wood)
        line([x, 2.785, Z(0.05)], [x, 3.051, Z(0.567)], 0.041, wood, 8)
      }
    }
    for (const x of [-9.23, -7.56]) {
      line([x, 3.136, Z(0.426)], [x, 3.006, Z(0.426)], 0.026, ink)
      add(new T.CylinderGeometry(0.059, 0.189, 0.116, 16), steel, x, 2.978, Z(0.426))
      post(x, 2.908, Z(0.426), 0.154, 0.027, opal, 16)
    }
    const x = -11.84
    post(x, 1.323, Z(0.099), 0.055, 2.626, zinc)
    line([x, 2.612, Z(0.099)], [x, 3.119, Z(0.784)], 0.055, zinc)
    for (const h of [0.21, 1.62, 2.582]) post(x, h, Z(0.099), 0.067, 0.048, steel)
    const u = -10.79
    box(u, 1.446, Z(0.062), 0.816, 1.303, 0.132, steel)
    for (const t of sides) {
      box(u + t * 0.196, 1.446, Z(0.135), 0.377, 1.262, 0.029, zinc)
      for (let j = 0; j < 7; j++) box(u + t * 0.196, 0.979 + j * 0.033, Z(0.153), 0.272, 0.016, 0.021, ink)
      box(u + t * 0.046, 1.52, Z(0.166), 0.024, 0.159, 0.031, steel)
      post(u + t * 0.19, 0.401, Z(0.075), 0.029, 0.801, steel)
    }
  }
}
