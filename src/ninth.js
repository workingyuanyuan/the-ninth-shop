import { exposures } from './film'
import * as T from 'three'
import { batch } from './street'
import { collection } from './collection'
import { cabinet } from './cabinet'

const pi = Math.PI,
  Z = -3.65
export function ninth(scene, block, sound) {
  const c = collection()
  const { box, mesh, disk, ring, eye, dome, types, gold, black, teak, light, sphere, paint } = c
  const room = new T.Group(),
    front = new T.Group(),
    shutter = new T.Group(),
    door = new T.Group()
  const wall = paint(0x173237),
    brass = paint(0xdda45e, 0.47, 0.27),
    walnut = paint(0x87462a),
    plaster = paint(0x69554f),
    dust = paint(0x424344)
  wall.userData.surface = 'paint'
  plaster.userData.surface = 'plaster'
  walnut.userData.surface = 'plank'
  dust.userData.surface = 'metal'
  const shell = (x, y, z, w, h, d, m) => box(room, m, x, y, z, w, h, d)
  const barrier = (x, z, w, d) => block(4 - z, Z + x, d, w)
  shell(0, 1.83, -7, 5.48, 3.66, 0.18, wall)
  barrier(0, -7, 5.48, 0.18)
  shell(0, 3.62, -3.46, 5.68, 0.22, 7.46, black)
  for (let j = -14; j <= 14; j++) shell(j * 0.187, 0.029, -3.49, 0.183, 0.058, 6.99, j % 3 ? teak : walnut)
  for (const s of [-1, 1]) {
    shell(2.66 * s, 1.79, -3.5, 0.16, 3.58, 7.02, wall)
    barrier(2.66 * s, -3.5, 0.16, 7.02)
    for (let i = 0; i < 8; i++) shell(2.758 * s, 1.76, -0.45 - i * 0.88, 0.051, 3.52, 0.091, black)
    for (let i = 0; i < 4; i++) {
      const z = -1.17 - i * 1.67
      shell(2.51 * s, 1.72, z, 0.108, 3.36, 0.12, teak)
      shell(2.443 * s, 1.72, z, 0.027, 3.36, 0.047, gold)
      shell(0, 3.395, z, 5.28, 0.193, 0.196, teak)
    }
    for (let j = 0; j < 4; j++) {
      const y = 0.645 + j * 0.638
      shell(2.31 * s, y, -3.72, 0.568, 0.081, 5.59, walnut)
      shell(2.018 * s, y, -3.72, 0.035, 0.042, 5.61, gold)
      shell(2.162 * s, y - 0.051, -3.72, 0.021, 0.015, 5.52, light)
    }
    shell(2.32 * s, 0.293, -3.72, 0.53, 0.573, 5.55, teak)
    barrier(2.31 * s, -3.72, 0.59, 5.59)
    for (let i = 0; i < 8; i++) {
      const z = -1.361 - i * 0.676
      shell(2.043 * s, 0.324, z, 0.026, 0.417, 0.598, walnut)
      shell(2.01 * s, 0.429, z, 0.075, 0.045, 0.124, gold)
      for (let j = 0; j < 3; j++) {
        if ((i * 7 + j * 3 + s) % 9 === 0) continue
        const g = new T.Group()
        const r = 0.221 + 0.066 * Math.sin(i * 13 + j * 9 + s)
        g.add(types[(i + j + (s + 1)) % types.length].clone(), dome.clone())
        g.position.set(2.305 * s, 0.69 + 0.638 * j + 0.266 * r, z)
        g.scale.setScalar(r)
        g.rotation.y = (-s * pi) / 2 + 0.23 * Math.sin(i + j)
        room.add(g)
      }
    }
    for (let j = 0; j < 10; j++) shell(s * (0.24 + j * 0.233), 1.73, -6.859, 0.064, 3.4, 0.088, teak)
    // Two illuminated oval windows and a nine-stud lintel.
    box(front, teak, s * 1.78, 1.67, 0, 1.89, 3.34, 0.179)
    barrier(s * 1.78, 0, 1.89, 0.179)
    for (let j = -4; j <= 4; j++) box(front, walnut, s * 1.78 + j * 0.193, 1.55, 0.104, 0.058, 3.06, 0.045)
    for (const [m, r, z] of [
      [gold, 0.665, 0.144],
      [black, 0.63, 0.168],
      [light, 0.572, 0.19],
    ])
      mesh(front, sphere, m, s * 1.78, 1.59, z, r, r * 1.42, 0.024)
    for (const j of [-1, 0, 1]) box(front, teak, s * 1.78 + 0.223 * j, 1.59, 0.225, 0.026, 1.54, 0.033)
    for (const y of [1.31, 1.87]) box(front, teak, s * 1.78, y, 0.229, 1.076, 0.031, 0.036)
    for (const i of [0.824, 2.61]) {
      box(front, black, s * i, 1.59, 0.141, 0.101, 3.18, 0.167)
      box(front, gold, s * i, 1.59, 0.233, 0.026, 3.18, 0.03)
    }
  }
  box(front, black, 0, 3.13, 0.16, 5.65, 0.63, 0.54)
  for (let i = -4; i <= 4; i++) mesh(front, sphere, light, i * 0.243, 3.12, 0.444, 0.051)
  for (let j = 0; j < 3; j++) box(front, gold, 0, 2.831 + j * 0.056, 0.434, 5.639, 0.016, 0.018)
  // Sliding sections meet in front of the physical opening.
  for (let i = 0; i < 2; i++) {
    const leaf = new T.Group()
    door.add(leaf)
    box(leaf, teak, 0, 1.428, 0, 0.832, 2.856, 0.103)
    box(leaf, light, 0, 1.714, 0.065, 0.703, 1.782, 0.031)
    for (let j = -2; j <= 2; j++) box(leaf, black, j * 0.14, 1.717, 0.096, 0.026, 1.789, 0.034)
    for (let j = 0; j < 6; j++) box(leaf, teak, 0, 0.81 + j * 0.36, 0.101, 0.774, 0.033, 0.036)
    box(leaf, gold, i === 0 ? 0.31 : -0.31, 1.003, 0.139, 0.049, 0.318, 0.073)
    box(leaf, walnut, 0, 0.455, 0.08, 0.685, 0.502, 0.042)
  }
  const bell = new T.Group()
  mesh(
    bell,
    new T.LatheGeometry(
      [
        [0.039, 0],
        [0.098, -0.042],
        [0.123, -0.182],
        [0.177, -0.227],
        [0.175, -0.25],
        [0.127, -0.238],
        [0.058, -0.079],
      ].map(([x, y]) => new T.Vector2(x, y)),
      32,
    ),
    brass,
    0,
    0,
    0,
  )
  mesh(bell, sphere, brass, 0, -0.248, 0, 0.05)
  bell.position.set(0, 2.83, 0.431)
  box(shutter, plaster, 0, 1.77, 0.19, 5.509, 3.54, 0.158)
  for (let j = 0; j < 43; j++) box(shutter, dust, 0, 0.068 + j * 0.08, 0.295, 5.21, 0.073, 0.06)
  for (const s of [-1, 1]) box(shutter, black, s * 2.64, 1.73, 0.306, 0.117, 3.46, 0.168)
  box(shutter, black, 0, 3.388, 0.317, 5.529, 0.263, 0.334)
  box(shutter, black, 0, 0.395, 0.354, 0.416, 0.117, 0.051)
  box(shutter, brass, 0, 0.395, 0.389, 0.06, 0.066, 0.029)
  for (let j = -4; j <= 4; j++) mesh(shutter, sphere, gold, j * 0.243, 3.388, 0.495, 0.042)
  // Target on the rear wall, concentric rings around the open miniature.
  for (const r of [0.77, 0.84, 1.14, 1.16, 1.38]) {
    const band = ring(room, r === 1.14 ? light : gold, 1.79, r, 0.017)
    band.position.z = -6.77
    band.rotation.x = 0
  }
  for (let j = 0; j < 9; j++)
    mesh(
      room,
      sphere,
      light,
      1.25 * Math.sin((j * pi * 2) / 9),
      1.79 + 1.25 * Math.cos((j * pi * 2) / 9),
      -6.74,
      0.051,
    )
  const podium = new T.Group()
  for (const [m, y, r, h] of [
    [teak, 0.55, 0.506, 0.99],
    [black, 0.133, 0.63, 0.13],
    [gold, 0.218, 0.548, 0.048],
    [walnut, 0.95, 0.669, 0.134],
    [brass, 1.017, 0.649, 0.031],
  ])
    disk(podium, m, y, r, h)
  for (let j = 0; j < 28; j++) {
    const a = (j * pi) / 14
    box(podium, walnut, Math.cos(a) * 0.511, 0.555, Math.sin(a) * 0.511, 0.041, 0.653, 0.043)
  }
  const hero = types[0].clone()
  hero.scale.setScalar(0.632)
  hero.position.y = 1.19
  podium.add(hero)
  podium.position.z = -4.61
  room.add(podium)
  barrier(0, -4.61, 1.28, 1.28)
  const lens = eye()
  const iris = c.ice.clone()
  lens.traverse((mesh) => {
    if (mesh.material === c.ice) mesh.material = iris
  })
  lens.scale.setScalar(0.68)
  lens.position.set(0, 1.406, -4.179)
  const cover = dome.clone()
  cover.scale.setScalar(0.632)
  cover.position.set(0, 2.43, -4.61)
  // Fixed shells merge in local space before their placement in the street.
  for (const group of [room, shutter, front, bell, ...door.children]) batch(group)
  shutter.traverse((o) => o.layers.set(3))
  const shop = new T.Group()
  shop.add(room, shutter, front, bell, door, cover, lens)
  shop.rotation.y = -pi / 2
  shop.position.set(4, 0, Z)
  shop.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = !o.material.transparent && o.layers.mask === 1
      o.receiveShadow = true
      o.material.userData.indoor = true
    }
  })
  scene.add(shop)
  // Only the virtual camera behind the salon mirror can see this copy.
  const apparition = new T.Group()
  apparition.add(front.clone(), door.clone(), bell.clone())
  apparition.traverse((o) => {
    o.layers.set(4)
    o.castShadow = false
    o.userData.skipGI = true
  })
  apparition.scale.setScalar(0.88)
  apparition.position.set(-8.71, 0.04, 18.05)
  apparition.rotation.y = pi
  scene.add(apparition)
  const gate = [3.59, 4.09, Z - 0.87, Z + 0.87]
  const motion = document.querySelector('#motion')
  const state = { phase: 'hidden', open: 0, elapsed: 0, gate, shop }
  const v = new T.Vector3(),
    view = new T.Vector3(),
    reflection = new T.Vector3(3.8, -1.56, Z)
  const finale = cabinet()
  let next = 0,
    previousYaw = 0,
    glance = 0,
    lost = 0
  function play(name, volume, position, rate = 1) {
    sound.oneShot(name, { volume, position, rate, room: true })
  }
  const investigate = exposures(state, shop, apparition, c, play, sound)
  function update(dt, time, p, camera, blocks) {
    const shot = p.shot
    p.shot = false
    state.flash = Math.max(0, state.flash - dt * 3.4)
    const dx = 4 - p.x,
      dz = p.z - Z
    camera.getWorldDirection(view)
    const range = Math.hypot(dx, dz)
    state.target = null
    state.aimed = false
    state.progress = 0
    // Aim at the virtual shop below the street, exactly where the ground camera puts it.
    // From a side alley, step past the jamb before trying to look down.
    const inStreet = dx > 0.47 && dx < 6.4 && Math.abs(dz) < 2.42
    if (state.phase === 'hidden') {
      if (dx > 0 && range < 6.9 && time > next) {
        play('chime', 0.36, [3.6, 2.57, Z])
        next = time + 7
      }
      if (inStreet) state.target = reflection
      const examining =
        p.started &&
        inStreet &&
        view.y < -0.21 &&
        view.dot(v.copy(reflection).sub(camera.position).normalize()) > 0.9
      lost = examining ? 0 : lost + dt
      glance = Math.max(0, glance + dt * (examining ? 1 : lost > 0.18 ? -1 : 0))
      state.progress = Math.min(1, glance / 1.16)
      state.aimed = examining
      if (glance >= 1.16) {
        state.target = null
        lost = 0
        state.phase = 'opening'
        next = time + 7
        play('chime', 0.45, [3.6, 2.57, Z], 0.79)
      }
    }
    bell.rotation.z = 0.62 * Math.sin(time * 9) * Math.max(0, (next - time - 4) / 3)
    if (state.phase === 'opening') {
      state.open = Math.min(1, state.open + dt * 0.76)
      shutter.position.y = state.open * 3.54
      // The shutter rolls into its housing, never above the roofline.
      shutter.scale.y = 1 - state.open
      if (state.open === 1) {
        shutter.visible = false
        const index = blocks.indexOf(gate)
        if (index !== -1) blocks.splice(index, 1)
        state.phase = 'open'
      }
    }
    door.children.forEach((o, i) => (o.position.x = (i ? 1 : -1) * (0.416 + 0.867 * state.open)))
    lens.rotation.set(-p.pitch, p.yaw + pi / 2, 0, 'YXZ')
    if (['open', 'hunt', 'mirror', 'witness', 'return', 'invert'].includes(state.phase)) {
      investigate(dt, time, p, camera, view, shot)
      if (state.phase === 'closing') previousYaw = p.yaw
      iris.emissive.setHex(['return', 'closing', 'sealed'].includes(state.phase) ? 0xff1005 : 0x63c5e5)
      iris.emissiveIntensity = 2.7 + Math.sin(time * 4) + state.progress * 6
    }
    if (state.phase === 'closing' || state.phase === 'sealed') {
      const before = state.elapsed
      state.elapsed += dt
      const t = state.elapsed
      cover.position.y = 2.43 - 1.24 * T.MathUtils.smoothstep(t, 0, 3.72)
      if (before < 3.72 && t >= 3.72) {
        play('latch', 0.6)
        state.phase = 'sealed'
      }
      if (before < 15.6 && t >= 15.6) play('latch', 0.43, undefined, 0.55)
      if (before < 8.9 && t >= 8.9) play('chime', 0.53, undefined, 0.48)
      if (t >= 18) {
        apparition.visible = false
        sound.collected = true
        state.phase = 'collected'
        p.x = 0.82
        p.z = 12.48
        p.yaw = 0.086
        p.pitch = -0.047
        camera.position.set(p.x, 1.56, p.z)
        camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
        play('chime', 0.29, [3.6, 2.57, Z], 0.58)
      }
    }
    const t = state.elapsed
    const cut = state.phase === 'sealed' && t >= 4.33
    if (cut) finale.update(t - 4.33, p.yaw - previousYaw, p.pitch, camera)
    state.cut = cut
    state.fade =
      1 -
      T.MathUtils.smoothstep(t, 3.85, 4.33) +
      T.MathUtils.smoothstep(t, 4.33, 4.95) -
      T.MathUtils.smoothstep(t, 17.15, 18)
    if (state.phase === 'unbound') {
      state.elapsed += dt
      state.fade = 1 - T.MathUtils.smoothstep(state.elapsed, 0, 0.86)
      if (state.elapsed >= 1) {
        state.phase = 'watched'
        p.x = -1.15
        p.z = Z
        p.yaw = -pi / 2
        p.pitch = 0.15
        camera.position.set(p.x, 1.56, p.z)
        camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
        state.open = 0
        shutter.position.y = 0
        shutter.scale.y = 1
        shutter.visible = true
        blocks.push(gate)
        play('latch', 0.59, [3.6, 1.7, Z], 0.51)
      }
    }
    if (state.phase === 'watched') {
      state.elapsed += dt
      state.fade = T.MathUtils.smoothstep(state.elapsed, 1, 2.6)
      state.watch(camera)
      if (t < 3.1 && state.elapsed >= 3.1) play('chime', 0.36, [-5.25, 2.68, 0.5], 0.42)
    }
    if (state.phase === 'collected') {
      state.elapsed += dt
      state.fade = T.MathUtils.smoothstep(state.elapsed, 18, 18.82)
      const remaining = 1 - T.MathUtils.smoothstep(state.elapsed, 19.15, 23.3)
      camera.rotation.z += 0.139 * remaining * Math.min(1, Number(motion.value) / 35)
      state.runoff = remaining * (state.elapsed - 18)
    }
  }
  return Object.assign(state, { update, finale })
}
