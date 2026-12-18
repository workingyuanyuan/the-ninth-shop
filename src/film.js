import * as T from 'three'
import { asset } from './assets'
import { lots } from './layout'

// A contact print is exposed from the player's own tonemapped frame. The shot
// is taken before a subject changes, with neither UI nor shutter in the image.
function filmRack(shop, c) {
  const rack = new T.Group()
  shop.add(rack)
  const paper = c.paint(0xffefd6)
  const string = c.paint(0x46342b)
  const loader = new T.TextureLoader()
  const backs = []
  const prints = ['shrine', 'stage', 'wheel'].map((name, i) => {
    const frame = new T.Group()
    rack.add(frame)
    frame.position.set((i - 1) * 0.8, 2.13 + Math.abs(i - 1) * 0.115, -3.73)
    frame.rotation.z = [0.075, -0.036, -0.09][i]
    frame.rotation.y = (1 - i) * 0.24
    c.box(frame, paper, 0, -0.027, 0, 0.655, 0.475, 0.008)
    c.box(frame, c.gold, 0, 0.205, 0.012, 0.065, 0.061, 0.02)
    c.box(rack, string, frame.position.x, frame.position.y + 0.84, -3.73, 0.005, 1.27, 0.005)
    const map = loader.load(asset('film/' + name + '.webp'))
    map.colorSpace = T.SRGBColorSpace
    const image = new T.MeshBasicMaterial({ map, color: 0xdac5a7 })
    c.mesh(frame, new T.PlaneGeometry(0.604, 0.378), image, 0, 0, 0.005)
    const negative = new T.MeshBasicMaterial({ map })
    negative.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb = vec3(.34,.68,.91) * (1. - sqrt(diffuseColor.rgb));',
      )
    }
    const back = c.mesh(frame, new T.PlaneGeometry(0.604, 0.378), negative, 0, 0, -0.005)
    back.rotation.y = Math.PI
    backs.push(back)
    return image
  })
  rack.visible = false
  return {
    rack,
    backs,
    expose(i, screen) {
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = 400
      const ctx = canvas.getContext('2d')
      const w = Math.min(screen.width, 1.6 * screen.height)
      const h = w / 1.6
      ctx.drawImage(screen, (screen.width - w) / 2, (screen.height - h) / 2, w, h, 0, 0, 640, 400)
      const image = prints[i]
      image.map.dispose()
      image.map = new T.CanvasTexture(canvas)
      image.map.colorSpace = T.SRGBColorSpace
      backs[i].material.map = image.map
      image.color.set(0xffffff)
      return canvas
    },
  }
}

// Only the eye can cross the mirror. The rest of the room stays on layer 4.
export function exposures(state, shop, apparition, c, play, sound) {
  const { rack, expose, backs } = filmRack(shop, c)
  const double = c.eye()
  const casing = new T.MeshBasicMaterial({ color: 0x201c1b })
  double.traverse((o) => {
    if (o.material === c.black || o.material === c.slate) o.material = casing
  })
  double.scale.setScalar(2.12)
  double.position.set(-8.71, 2.38, 17.12)
  double.visible = false
  double.traverse((o) => {
    o.layers.enable(4)
    o.userData.skipGI = true
  })
  shop.parent.add(double)
  // In the other ending, every shop inherits the bodycam's gaze.
  const watchers = new T.Group()
  const eye = double.clone()
  eye.visible = true
  for (const [, x, z] of [...lots, ['ninth', 4, -3.65]]) {
    const watcher = eye.clone()
    watcher.scale.setScalar(2.65)
    watcher.position.set(x - Math.sign(x) * 0.95, 2.68, z)
    watchers.add(watcher)
  }
  watchers.visible = false
  shop.parent.add(watchers)
  state.watch = (camera) => {
    watchers.visible = true
    for (const watcher of watchers.children) watcher.lookAt(camera.position)
  }
  const prints = []
  const sites = [
    new T.Vector3(17.65, 2.38, -6.53),
    new T.Vector3(-105, 3.12, 20.6),
    new T.Vector3(117, 25, -0.6),
  ]
  const mirror = new T.Vector3(-8.706, 1.74, 12.334)
  const lens = new T.Vector3(8.179, 1.406, -3.65)
  const direction = new T.Vector3()
  const backPoint = new T.Vector3()
  const chosen = new T.Vector3()
  let cue = 0,
    decay = 0,
    last = '',
    ready = false
  Object.assign(state, {
    taken: [false, false, false],
    prints,
    count: 0,
    flash: 0,
    pending: -1,
    develop(screen) {
      prints[state.pending] = expose(state.pending, screen)
      state.pending = -1
    },
  })
  function click(phase) {
    play('latch', 0.38, undefined, 1.44)
    state.flash = 1
    state.phase = phase
    state.aimed = false
    state.progress = 0
    decay = 0
    cue = 0
    ready = false
  }
  return function update(dt, time, p, camera, view, shot) {
    const { phase, taken } = state
    const { x, z } = p
    const salon = x < -5.45 && x > -12 && z > 12.38 && z < 18.95
    const near = [
      Math.abs(x - 17.65) < 5.5 && z > -6.28 && z < 3,
      Math.abs(x + 105) < 12 && z > -1.5 && z < 18.5,
      x > 80 && x < 117 && Math.abs(z + 0.6) < 21,
    ]
    const index = near.findIndex((value, i) => value && !taken[i])
    let target,
      threshold = 0.94,
      negative = -1
    if ((phase === 'return' || phase === 'invert') && x > 8.42 && x < 10.97 && Math.abs(z + 3.65) < 2.1) {
      threshold = 0.982
      for (const [i, back] of backs.entries()) {
        if (!back.parent.visible) continue
        back.getWorldPosition(backPoint)
        const score = view.dot(direction.subVectors(backPoint, camera.position).normalize())
        if (score > threshold) {
          threshold = score
          target = chosen.copy(backPoint)
          negative = i
        }
      }
      threshold = 0.981
    }
    if (phase === 'open' || phase === 'return') {
      if (x > 4.25 && x < 8.12 && Math.abs(z + 3.65) < 1.9) target = lens
    } else if (phase === 'hunt' && index >= 0) {
      target = sites[index]
      threshold = [0.89, 0.917, 0.886][index]
    } else if (phase === 'mirror' && salon && Math.abs(x - mirror.x) < 1.9) {
      target = mirror
      threshold = 0.965
    } else if (phase === 'witness' && salon) {
      target = double.position
      double.lookAt(camera.position)
    }
    // Lock only once the subject enters the actual view, even in portrait.
    const halfWidth = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect))
    const aligned =
      target &&
      view.dot(direction.subVectors(target, camera.position).normalize()) >
        Math.max(threshold, Math.cos(halfWidth * 0.88))
    if (last !== phase) {
      decay = 0
      last = phase
    }
    if (time >= cue && (target || (phase === 'mirror' && salon))) {
      const pos = (target || mirror).toArray()
      if (phase === 'witness') play('latch', 0.58, pos, 0.59)
      else if (phase === 'hunt')
        play(['bell', 'cloche', 'chime'][index], 0.54, pos, [0.76, 0.42, 0.53][index])
      else play('chime', 0.24, pos, 0.68)
      cue = time + (phase === 'witness' ? 2.3 : 6)
    }
    state.target = target
    state.aimed = !!aligned
    decay = aligned ? Math.min(1, decay + dt * 3.8) : 0
    state.progress = decay
    if (aligned && !ready) play('latch', 0.09, undefined, 1.9)
    ready = !!aligned
    if (!shot || !aligned) return
    if (phase === 'open') {
      click('hunt')
      rack.visible = true
    } else if (phase === 'hunt') {
      taken[index] = true
      state.count++
      state.pending = index
      sound.taken = taken
      play(['bell', 'cloche', 'gears'][index], 0.41, undefined, [0.41, 0.36, 0.47][index])
      click(state.count === 3 ? 'mirror' : 'hunt')
    } else if (phase === 'mirror') {
      click('witness')
      double.visible = true
      double.lookAt(camera.position)
      apparition.visible = false
      play('bell', 0.64, double.position.toArray(), 0.47)
    } else if (phase === 'witness') {
      click('return')
      double.visible = false
      play('cloche', 0.44, undefined, 0.64)
    } else if (negative >= 0) {
      backs[negative].parent.visible = false
      taken[negative] = false
      state.count--
      play('cloche', 0.41, undefined, 0.57 + 0.25 * state.count)
      click(state.count ? 'invert' : 'unbound')
    } else if (phase === 'return') {
      click('closing')
      rack.visible = false
      play('cloche', 0.37, [8.61, 2.4, -3.65])
    }
  }
}
