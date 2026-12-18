import { clockshop } from './clockshop'
import { workshop } from './workshop'
import { exposures } from './film'
import * as T from 'three'
import { batch } from './street'
import { collection } from './collection'
import { cabinet } from './cabinet'

const BEAT = 0.64
const ratios = [1, -36 / 28, 2, -1.8]
const pi = Math.PI,
  Z = -3.65
export function ninth(scene, block, sound) {
  const c = collection()
  const { box, mesh, disk, dome, types, gold, black, teak, light, sphere, paint } = c
  const { front, door } = clockshop(c)
  const room = new T.Group(),
    archive = new T.Group()
  const { stock, pendulum, wheels } = workshop(c)
  const wall = paint(0x35473f),
    brass = paint(0xdda45e, 0.47, 0.27),
    walnut = paint(0x87462a)
  wall.userData.surface = 'paint'
  walnut.userData.surface = 'plank'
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
        archive.add(g)
      }
    }
    for (let j = 0; j < 10; j++) shell(s * (0.24 + j * 0.233), 1.73, -6.859, 0.064, 3.4, 0.088, teak)
    barrier(s * 1.78, 0.085, 1.89, 0.73)
  }
  // A pendant shade and a diffused bulb above the repair bench.
  const enamel = paint(0x234840, 0.32, 0.29)
  mesh(room, new T.CylinderGeometry(0.015, 0.015, 0.27, 12), black, 0, 3.39, -3.1)
  mesh(room, new T.CylinderGeometry(0.08, 0.31, 0.18, 32), enamel, 0, 3.18, -3.1)
  mesh(room, sphere, light, 0, 3.085, -3.1, 0.203, 0.066, 0.203)
  // The projecting clock case is solid, including around the back of the bench.
  barrier(0, -6.67, 0.81, 0.49)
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
  bell.position.set(0, 2.49, 0.32)
  bell.scale.setScalar(0.61)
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
  hero.position.z = -4.61
  archive.add(hero)
  podium.position.z = -4.61
  room.add(podium)
  barrier(0, -4.61, 1.28, 1.28)
  const cover = dome.clone()
  cover.scale.setScalar(0.632)
  cover.position.set(0, 2.43, -4.61)
  // Keep the two sets separate, including for shadow and indirect light passes.
  for (const group of [room, stock, archive, front, bell, ...door.children]) batch(group)
  door.children.forEach((leaf, i) => {
    leaf.position.x = (i ? 1 : -1) * 0.416
  })
  archive.add(cover)
  archive.visible = false
  const shop = new T.Group()
  const lamp = new T.PointLight(0xffc381, 9, 5.6)
  lamp.position.set(0, 2.95, -3.1)
  shop.add(room, stock, archive, front, bell, door, lamp)
  shop.rotation.y = -pi / 2
  shop.position.set(4, 0, Z)
  shop.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = !o.material.transparent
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
  apparition.visible = false
  apparition.scale.setScalar(0.85)
  apparition.position.set(-8.71, 0.04, 18.05)
  apparition.rotation.y = pi
  scene.add(apparition)
  const gate = [3.81, 4.12, Z - 0.87, Z + 0.87]
  const motion = document.querySelector('#motion')
  const state = { phase: 'sleeve', open: 0, elapsed: 0, gate, shop, stock, archive, apparition }
  const view = new T.Vector3()
  const finale = cabinet()
  let previousYaw = 0,
    swungAt = -10,
    striking = 0,
    wound = 0
  function play(name, volume, position, rate = 1) {
    sound.oneShot(name, { volume, position, rate, room: true })
  }
  const investigate = exposures(state, shop, c, play, sound)
  function update(dt, time, p, camera, blocks) {
    const action = p.interact
    p.interact = false
    state.changed = false
    camera.getWorldDirection(view)
    state.aimed = false
    state.progress = 0
    const before = state.phase
    if (
      p.started &&
      ['sleeve', 'hunt', 'mirror', 'street', 'workshop', 'wound', 'collection', 'invert'].includes(before)
    )
      investigate(dt, time, p, camera, view, action)
    apparition.visible = state.phase === 'mirror'
    if (state.phase === 'opening') {
      if (before !== 'opening') {
        swungAt = time
        play('bell', 0.32, [3.68, 2.4, Z], 0.88)
      }
      state.open = Math.min(1, state.open + dt * 0.74)
      state.changed = true
      if (state.open === 1) {
        const index = blocks.indexOf(gate)
        if (index !== -1) blocks.splice(index, 1)
        state.phase = 'workshop'
      }
    }
    bell.rotation.z = 0.43 * Math.sin((time - swungAt) * 10) * Math.max(0, 1 - (time - swungAt) / 2.8)
    if (state.phase === 'wound' || state.phase === 'striking') {
      const tick = Math.floor(wound / BEAT)
      wound += dt
      if (state.phase === 'wound' && tick !== Math.floor(wound / BEAT)) {
        const d = Math.hypot(p.x - 10.5, p.z - Z)
        if (d < 8) play('tick', 0.14 * (1 - d / 8), [10.5, 1.65, Z], tick % 2 ? 0.84 : 1)
      }
      pendulum.rotation.z = Math.sin((wound * pi) / BEAT) * 0.138
      wheels.forEach((o, i) => {
        o.rotation.y = ratios[i] * wound * 0.71
      })
    }
    // Strike nine. Only now does the inventory change. The player is still
    // free to move and examine the models from both sides.
    let dim = 1
    if (state.phase === 'striking') {
      const beat = Math.floor(striking / BEAT)
      const strike = striking === 0 ? 0 : beat + 1
      if (strike < 9 && striking + dt >= strike * BEAT)
        play('gong', strike === 8 ? 0.56 : 0.38, [10.5, 2.1, Z], 1 - strike * 0.012)
      striking += dt
      const dark = T.MathUtils.smoothstep(striking, 4.33, 5.08) - T.MathUtils.smoothstep(striking, 5.35, 6.56)
      const inside = Math.abs(p.z - Z) < 2.81 && p.x < 11.1
      dim = 1 - dark * (inside ? T.MathUtils.smoothstep(p.x, 3.8, 5.25) : 0)
      lamp.intensity = (striking < 5.12 ? 9 : 2.7) * (1 - dark)
      if (striking >= 5.12 && stock.visible) {
        play('cloche', 0.46, [8.6, 1.3, Z], 0.56)
        stock.visible = false
        archive.visible = state.rack.visible = true
        state.changed = true
      }
      if (striking >= 6.56) {
        state.phase = 'collection'
        lamp.intensity = 2.7
      }
    }
    if (state.phase === 'closing' && before !== 'closing') previousYaw = p.yaw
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
      dim -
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
        stock.visible = true
        archive.visible = state.rack.visible = false
        lamp.intensity = 9
        state.changed = true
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
    door.children.forEach((o, i) => (o.position.x = (i ? 1 : -1) * (0.416 + 0.867 * state.open)))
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
