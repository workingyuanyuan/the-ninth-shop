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

export function exposures(state, shop, c, play, sound) {
  const { rack, expose, backs } = filmRack(shop, c)
  state.rack = rack
  // The street contains no recording equipment until the final cut.
  let watchers
  state.watch = (camera) => {
    if (!watchers) {
      watchers = new T.Group()
      const eye = c.eye()
      eye.scale.setScalar(2.65)
      for (const [, x, z] of [...lots, ['ninth', 4, -3.65]]) {
        const watcher = eye.clone()
        watcher.position.set(x - Math.sign(x) * 0.95, 2.68, z)
        watchers.add(watcher)
      }
      shop.parent.add(watchers)
    }
    for (const watcher of watchers.children) watcher.lookAt(camera.position)
  }
  const prints = []
  const sites = [
    new T.Vector3(17.65, 2.38, -6.53),
    new T.Vector3(-105, 3.12, 20.6),
    new T.Vector3(117, 25, -0.6),
  ]
  const mirror = new T.Vector3(-8.706, 1.74, 12.334)
  const sleeve = new T.Vector3(5.45, 1.13, 13.872)
  const regulator = new T.Vector3(10.42, 2.25, -3.65)
  const miniature = new T.Vector3(8.61, 1.406, -3.65)
  const movement = new T.Vector3(8.55, 1.14, -3.72)
  const direction = new T.Vector3()
  const backPoint = new T.Vector3()
  const chosen = new T.Vector3()
  let cue = 0,
    decay = 0,
    last = ''
  Object.assign(state, {
    taken: [false, false, false],
    prints,
    count: 0,
    pending: -1,
    develop(screen) {
      prints[state.pending] = expose(state.pending, screen)
      state.pending = -1
    },
  })
  function click(phase) {
    state.phase = phase
    state.aimed = false
    state.progress = 0
    decay = 0
    cue = 0
  }
  return function update(dt, time, p, camera, view, action) {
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
    if ((phase === 'collection' || phase === 'invert') && x > 8.42 && x < 10.97 && Math.abs(z + 3.65) < 2.1) {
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
    if (phase === 'sleeve' && x > -1.5 && x < 5.4 && Math.abs(z - sleeve.z) < 3.2) {
      target = sleeve
      threshold = 0.91
    } else if (phase === 'street' && x > 1.45 && x < 4 && Math.abs(z + 3.65) < 1.15) {
      click('opening')
      return
    } else if (phase === 'workshop' && Math.hypot(x - movement.x, z - movement.z) < 2.25) {
      target = movement
      threshold = 0.977
    } else if (phase === 'wound' && x > 5.3 && x < 10.6 && Math.abs(z + 3.65) < 2.05) {
      target = regulator
      threshold = 0.972
    } else if (phase === 'collection' && x > 5 && x < 8.12 && Math.abs(z + 3.65) < 1.9) {
      target = miniature
      threshold = 0.978
    } else if (phase === 'hunt' && index >= 0) {
      target = sites[index]
      threshold = [0.89, 0.917, 0.886][index]
    } else if (phase === 'mirror' && salon && Math.abs(x - mirror.x) < 1.9) {
      target = mirror
      threshold = 0.965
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
      if (phase === 'hunt') play(['bell', 'cloche', 'chime'][index], 0.54, pos, [0.76, 0.42, 0.53][index])
      else if (phase !== 'wound') play('chime', 0.24, pos, 0.68)
      cue = time + 6
    }
    state.target = target
    state.aimed = !!aligned
    decay = aligned ? Math.min(1, decay + dt * 3.8) : 0
    state.progress = decay
    if (!action || !aligned) return
    if (phase === 'sleeve') {
      play('bell', 0.26, sleeve.toArray(), 1.24)
      click('hunt')
    } else if (phase === 'workshop') {
      play('gears', 0.4, movement.toArray(), 1.4)
      click('wound')
    } else if (phase === 'wound') {
      click('striking')
    } else if (phase === 'hunt') {
      taken[index] = true
      state.count++
      state.pending = index
      sound.taken = taken
      play(['bell', 'cloche', 'gears'][index], 0.41, undefined, [0.41, 0.36, 0.47][index])
      click(state.count === 3 ? 'mirror' : 'hunt')
    } else if (phase === 'mirror') {
      click('street')
      play('bell', 0.44, mirror.toArray(), 0.61)
    } else if (negative >= 0) {
      backs[negative].parent.visible = false
      taken[negative] = false
      state.count--
      play('cloche', 0.41, undefined, 0.57 + 0.25 * state.count)
      click(state.count ? 'invert' : 'unbound')
    } else if (phase === 'collection') {
      click('closing')
      rack.visible = false
      play('cloche', 0.37, [8.61, 2.4, -3.65])
    }
  }
}
