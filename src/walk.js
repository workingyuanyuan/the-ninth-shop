import { roomAt, flooring } from './layout'
import { MathUtils, Vector2 } from 'three'
const $ = (s) => document.querySelector(s)
const eyeHeight = 1.56
const walkSpeed = 1.52
const runSpeed = 5.5
const jumpSpeed = 3.5
const gravity = 12

export function walk(camera, blocks, sound, ground, puddle) {
  const p = { x: 0.82, y: 0, z: 12.48, yaw: 0.086, pitch: -0.047, tick }
  const keys = new Set(),
    joy = new Vector2(),
    velocity = new Vector2()
  const tip = $('#tip'),
    pad = $('#pad'),
    jump = $('#jump'),
    menu = $('details')
  let lookId,
    moveId,
    lx,
    ly,
    sx,
    sy,
    touchRun = false,
    jumpBuffer = 0,
    verticalSpeed = 0,
    landingDip = 0,
    moving = 0,
    stride = 0,
    active = false
  if (matchMedia('(pointer: coarse)').matches)
    tip.textContent = '輕觸開始　·　左側移動，拉遠奔跑　·　右側環視　·　翻看圖卡　·　菱形鍵互動'
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('#motion').value = 0
  $('#sound').onchange = (e) => sound.mute(!e.target.checked)
  $('#fov').oninput = () => {
    camera.fov = Number($('#fov').value)
    camera.updateProjectionMatrix()
  }
  function start() {
    if (!active) {
      active = true
      p.started = true
      $('#intro').style.opacity = 0
      menu.open = false
    }
    if (!sound.ctx || sound.ctx.state === 'suspended') sound.start()
  }
  function rotate(dx, dy, s = 0.0021) {
    p.yaw -= dx * s
    p.pitch = MathUtils.clamp(p.pitch - dy * s, -1.39, 1.39)
  }
  function queueJump() {
    start()
    jumpBuffer = 0.11
  }
  jump.addEventListener('pointerdown', (e) => {
    if (e.button === 0) queueJump()
  })
  jump.addEventListener('click', (e) => {
    if (e.detail === 0) queueJump()
  })
  function interact() {
    if (!active || p.locked) return
    p.interact = true
    p.review = false
  }
  $('#shoot').onclick = interact
  $('#album').onclick = () => {
    p.review = !p.review
  }
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('details') && (menu.open || e.code === 'Space')) return
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) queueJump()
      return
    }
    if (e.code === 'KeyH' && !e.repeat) {
      $('#album').click()
      return
    }
    if (e.code === 'KeyE' && !e.repeat) interact()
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
    jumpBuffer = 0
    stopTouchMove()
    lookId = null
    sound.suspend()
  })
  addEventListener('focus', () => {
    if (active) sound.start()
  })
  document.onpointerlockchange = () => {
    document.body.classList.toggle('play', !!document.pointerLockElement)
    if (!document.pointerLockElement) {
      keys.clear()
      jumpBuffer = 0
    }
  }
  addEventListener('mousemove', (e) => {
    if (document.pointerLockElement) rotate(e.movementX, e.movementY)
  })
  addEventListener('pointerdown', (e) => {
    if (e.target.tagName !== 'CANVAS') return
    if (e.pointerType === 'mouse' && e.button === 0 && document.pointerLockElement) interact()
    start()
    menu.open = false
    if (e.pointerType === 'mouse') e.target.requestPointerLock?.()?.catch(() => {})
    if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45) {
      if (moveId != null) return
      moveId = e.pointerId
      sx = e.clientX
      sy = e.clientY
      pad.style.left = sx - 50 + 'px'
      pad.style.top = sy - 50 + 'px'
    } else {
      if (lookId != null) return
      lookId = e.pointerId
      lx = e.clientX
      ly = e.clientY
    }
  })
  addEventListener('pointermove', (e) => {
    if (moveId === e.pointerId) {
      joy.set(e.clientX - sx, e.clientY - sy)
      touchRun = joy.length() >= (touchRun ? 60 : 70)
      joy.multiplyScalar(0.021).clampLength(0, 1)
      pad.firstElementChild.style.transform = 'translate(' + joy.x * 32 + 'px,' + joy.y * 32 + 'px)'
    } else if (lookId === e.pointerId && !document.pointerLockElement) {
      rotate(e.clientX - lx, e.clientY - ly, 0.004)
      lx = e.clientX
      ly = e.clientY
    }
  })
  for (const name of ['pointerup', 'pointercancel'])
    addEventListener(name, (e) => {
      if (moveId === e.pointerId) stopTouchMove()
      if (lookId === e.pointerId) lookId = null
    })
  function stopTouchMove() {
    moveId = null
    touchRun = false
    joy.set(0, 0)
    pad.firstElementChild.style.transform = ''
  }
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
    if (menu.open) {
      keys.clear()
      jumpBuffer = 0
    }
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
      .multiplyScalar(k('ShiftLeft') || k('ShiftRight') || touchRun ? runSpeed : walkSpeed)
      .rotateAround({ x: 0, y: 0 }, -p.yaw)
    if (p.locked) {
      dir.set(0, 0)
      velocity.set(0, 0)
      jumpBuffer = 0
    }
    if (p.y === 0 && jumpBuffer > 0) {
      verticalSpeed = jumpSpeed
      jumpBuffer = 0
    }
    jumpBuffer = Math.max(0, jumpBuffer - dt)
    const inAir = p.y > 0 || verticalSpeed > 0
    velocity.lerp(dir, 1 - Math.exp(-dt * (inAir ? 3 : 11)))
    const length = Math.hypot(move('x', velocity.x * dt), move('z', velocity.y * dt))
    const speed = length / Math.max(dt, 0.001)
    landingDip = MathUtils.damp(landingDip, 0, 14, dt)
    let landed = false
    if (inAir) {
      p.y = Math.max(0, p.y + verticalSpeed * dt - 0.5 * gravity * dt * dt)
      verticalSpeed -= gravity * dt
      landed = p.y === 0 && verticalSpeed < 0
      if (landed) {
        verticalSpeed = 0
        landingDip = 0.036
      }
    }
    const old = stride
    if (!inAir) {
      const stepLength = MathUtils.lerp(0.765, 1.72, MathUtils.smoothstep(speed, walkSpeed, runSpeed))
      stride += (length / stepLength) * Math.PI
    }
    const room = roomAt(p.x, p.z)
    const inside = room ? MathUtils.smoothstep(Math.abs(p.x) - Math.abs(room[1]), -0.35, 1.35) : 0
    if (landed || Math.floor(stride / Math.PI) > Math.floor(old / Math.PI)) {
      const type = room && inside > 0.3 ? flooring(room[0]) : puddle(p.x, p.z) ? 'splash' : 'wet'
      if (type === 'splash') ground.splash(p.x, p.z)
      sound.step(type)
      if (landed) stride = Math.ceil(stride / Math.PI) * Math.PI
    }
    moving = MathUtils.damp(moving, inAir ? 0 : Math.min(1, speed / 1.4), 9, dt)
    const amount = $('#motion').value * 0.015,
      sw = Math.sin(stride) * moving * amount
    const bob = (Math.sin(2 * stride - 0.65) * 0.034 + Math.cos(stride) * 0.006) * moving * amount
    camera.position.set(
      p.x + 0.038 * sw * Math.cos(p.yaw),
      eyeHeight + p.y + bob + amount * (0.007 * Math.sin(2.3 * t) - landingDip),
      p.z - 0.038 * sw * Math.sin(p.yaw),
    )
    camera.rotation.set(
      p.pitch + bob * 0.32 + 0.0025 * amount * Math.cos(2 * t),
      p.yaw + sw * 0.008,
      -sw * 0.016,
      'YXZ',
    )
    sound.update(dt, p.x, eyeHeight + p.y, p.z, p.yaw, inside)
    return inside
  }
  return p
}
