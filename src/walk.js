import { roomAt, flooring } from './layout'
import { MathUtils, Vector2 } from 'three'
const $ = (s) => document.querySelector(s)
export function walk(camera, blocks, sound, ground, puddle) {
  const p = { x: 0.82, z: 12.48, yaw: 0.086, pitch: -0.047, tick }
  const keys = new Set(),
    joy = new Vector2(),
    velocity = new Vector2()
  const tip = $('#tip'),
    pad = $('#pad'),
    menu = $('details')
  let lookId,
    moveId,
    lx,
    ly,
    sx,
    sy,
    moving = 0,
    stride = 0,
    active = false
  if (matchMedia('(pointer:coarse)').matches) tip.textContent = '左側移動　·　右側環視'
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('#motion').value = 0
  $('#sound').onchange = (e) => sound.mute(!e.target.checked)
  $('#fov').oninput = () => {
    camera.fov = Number($('#fov').value)
    camera.updateProjectionMatrix()
  }
  function start() {
    if (!active) {
      active = true
      tip.style.opacity = 0
      menu.open = false
    }
    if (!sound.ctx || sound.ctx.state === 'suspended') sound.start()
  }
  function rotate(dx, dy, s = 0.0021) {
    p.yaw -= dx * s
    p.pitch = MathUtils.clamp(p.pitch - dy * s, -1.39, 1.39)
  }
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('details') && menu.open) return
    if (e.code === 'KeyM' && !e.repeat) {
      $('#sound').click()
      return
    }
    if (/^(Key[WASD]|Arrow)/.test(e.code)) start()
    keys.add(e.code)
  })
  addEventListener('keyup', (e) => keys.delete(e.code))
  addEventListener('blur', () => {
    keys.clear()
    joy.set(0, 0)
    lookId = moveId = null
    sound.suspend()
  })
  addEventListener('focus', () => {
    if (active) sound.start()
  })
  document.onpointerlockchange = () => {
    document.body.classList.toggle('play', !!document.pointerLockElement)
    if (!document.pointerLockElement) keys.clear()
  }
  addEventListener('mousemove', (e) => {
    if (document.pointerLockElement) rotate(e.movementX, e.movementY)
  })
  addEventListener('pointerdown', (e) => {
    if (e.target.tagName !== 'CANVAS') return
    start()
    menu.open = false
    if (e.pointerType === 'mouse') e.target.requestPointerLock?.()?.catch(() => {})
    if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45) {
      moveId = e.pointerId
      sx = e.clientX
      sy = e.clientY
      pad.style.left = sx - 50 + 'px'
      pad.style.top = sy - 50 + 'px'
    } else {
      lookId = e.pointerId
      lx = e.clientX
      ly = e.clientY
    }
  })
  addEventListener('pointermove', (e) => {
    if (moveId === e.pointerId) {
      joy
        .set(e.clientX - sx, e.clientY - sy)
        .multiplyScalar(0.021)
        .clampLength(0, 1)
      pad.firstElementChild.style.transform = 'translate(' + joy.x * 32 + 'px,' + joy.y * 32 + 'px)'
    } else if (lookId === e.pointerId && !document.pointerLockElement) {
      rotate(e.clientX - lx, e.clientY - ly, 0.004)
      lx = e.clientX
      ly = e.clientY
    }
  })
  for (const name of ['pointerup', 'pointercancel'])
    addEventListener(name, (e) => {
      if (moveId === e.pointerId) {
        moveId = null
        joy.set(0, 0)
        pad.firstElementChild.style.transform = ''
      }
      if (lookId === e.pointerId) lookId = null
    })
  function move(axis, d) {
    const j = axis === 'x' ? 0 : 2,
      u = p[axis],
      v = axis === 'x' ? p.z : p.x
    let end = u + d
    for (const a of blocks) {
      if (v <= a[2 - j] - 0.215 || v >= a[3 - j] + 0.215) continue
      if (d > 0 && u <= a[j] - 0.215) end = Math.min(end, a[j] - 0.215)
      if (d < 0 && u >= a[j + 1] + 0.215) end = Math.max(end, a[j + 1] + 0.215)
    }
    p[axis] = end
    return end - u
  }
  menu.ontoggle = () => {
    if (menu.open) keys.clear()
  }
  const k = (s) => Number(keys.has(s))
  function tick(dt, t) {
    p.yaw += dt * 1.65 * (k('ArrowLeft') - k('ArrowRight'))
    const dir = new Vector2(
      k('KeyD') - k('KeyA') + joy.x,
      k('KeyS') - k('KeyW') + k('ArrowDown') - k('ArrowUp') + joy.y,
    )
    dir
      .clampLength(0, 1)
      .multiplyScalar(k('ShiftLeft') ? 2.75 : 1.52)
      .rotateAround({ x: 0, y: 0 }, -p.yaw)
    velocity.lerp(dir, 1 - Math.exp(-dt * 11))
    const length = Math.hypot(move('x', velocity.x * dt), move('z', velocity.y * dt))
    const old = stride
    stride += (length / 0.765) * Math.PI
    const room = roomAt(p.x, p.z)
    const inside = room ? MathUtils.smoothstep(Math.abs(p.x) - Math.abs(room[1]), -0.35, 1.35) : 0
    if (Math.floor(stride / Math.PI) > Math.floor(old / Math.PI)) {
      const type = room && inside > 0.3 ? flooring(room[0]) : puddle(p.x, p.z) ? 'splash' : 'wet'
      if (type === 'splash') ground.splash(p.x, p.z)
      sound.step(type)
    }
    moving = MathUtils.damp(moving, Math.min(1, length / Math.max(dt, 0.001) / 1.4), 9, dt)
    const amount = $('#motion').value * 0.015,
      sw = Math.sin(stride) * moving * amount
    const bob = (Math.sin(2 * stride - 0.65) * 0.034 + Math.cos(stride) * 0.006) * moving * amount
    camera.position.set(
      p.x + 0.038 * sw * Math.cos(p.yaw),
      1.56 + bob + 0.007 * amount * Math.sin(2.3 * t),
      p.z - 0.038 * sw * Math.sin(p.yaw),
    )
    camera.rotation.set(
      p.pitch + bob * 0.32 + 0.0025 * amount * Math.cos(2 * t),
      p.yaw + sw * 0.008,
      -sw * 0.016,
      'YXZ',
    )
    sound.update(dt, p.x, 1.56, p.z, p.yaw, inside)
    return inside
  }
  return p
}
