import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const cellsPerMeter = 10
const playerRadius = 0.215
const limits = { minX: -138, maxX: 138, minZ: -45.73, maxZ: 34.25 }
// Reachable area from (0.82, 12.48) on the same grid using the original 272 colliders.
const originalArea = 3357.47

export function reachableArea(blocks, spawn) {
  // Leave a margin outside the expected fences so an opening is detected.
  const minX = -140 * cellsPerMeter,
    minZ = -48 * cellsPerMeter,
    width = 280 * cellsPerMeter + 1,
    depth = 84 * cellsPerMeter + 1
  const cells = new Uint8Array(width * depth)
  for (const [left, right, back, front] of blocks) {
    const x0 = Math.max(0, Math.ceil((left - playerRadius) * cellsPerMeter) - minX)
    const x1 = Math.min(width - 1, Math.floor((right + playerRadius) * cellsPerMeter) - minX)
    const z0 = Math.max(0, Math.ceil((back - playerRadius) * cellsPerMeter) - minZ)
    const z1 = Math.min(depth - 1, Math.floor((front + playerRadius) * cellsPerMeter) - minZ)
    if (x0 > x1) continue
    for (let z = z0; z <= z1; z++) cells.fill(1, z * width + x0, z * width + x1 + 1)
  }

  const spawnCell =
    (Math.round(spawn.z * cellsPerMeter) - minZ) * width + Math.round(spawn.x * cellsPerMeter) - minX
  assert.equal(cells[spawnCell], 0, 'Spawn must be on an open grid cell')
  const queue = new Int32Array(cells.length)
  let count = 0
  const bounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity }
  function visit(cell) {
    if (cells[cell] !== 0) return
    cells[cell] = 1
    queue[count++] = cell
  }
  visit(spawnCell)
  for (let i = 0; i < count; i++) {
    const cell = queue[i]
    const col = cell % width,
      row = Math.floor(cell / width),
      x = (col + minX) / cellsPerMeter,
      z = (row + minZ) / cellsPerMeter
    bounds.minX = Math.min(bounds.minX, x)
    bounds.maxX = Math.max(bounds.maxX, x)
    bounds.minZ = Math.min(bounds.minZ, z)
    bounds.maxZ = Math.max(bounds.maxZ, z)
    if (col > 0) visit(cell - 1)
    if (col < width - 1) visit(cell + 1)
    if (row > 0) visit(cell - width)
    if (row < depth - 1) visit(cell + width)
  }
  return { area: count / cellsPerMeter ** 2, bounds }
}

async function checkAreaAndMovement() {
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({
      viewport: { width: 640, height: 400 },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.goto(process.argv[2] || 'http://localhost:5173/')
    await page.waitForFunction(() => window.studio, null, { timeout: 60000 })
    const { blocks, spawn } = await page.evaluate(() => {
      const { x, z } = studio.player
      return { blocks: studio.blocks, spawn: { x, z } }
    })
    const { area, bounds } = reachableArea(blocks, spawn)
    const growth = area / originalArea
    assert.ok(growth >= 5, `Found ${area} m² (${growth.toFixed(2)}× original area)`)
    assert.ok(
      bounds.minX >= limits.minX &&
        bounds.maxX <= limits.maxX &&
        bounds.minZ >= limits.minZ &&
        bounds.maxZ <= limits.maxZ,
      `Reachable area extends beyond perimeter: ${JSON.stringify(bounds)}`,
    )

    await page.tap('canvas', { position: { x: 320, y: 200 } })
    await page.waitForFunction(() => studio.sound.ctx?.state === 'running', null, { timeout: 40000 })
    const motion = await page.evaluate(() => {
      const { player, camera, sound, renderer } = studio
      const spawn = { x: player.x, z: player.z }
      const steps = []
      sound.step = (surface) => steps.push(surface)
      player.yaw = 0
      let t = 0
      function advance(frames) {
        let peak = 0
        for (let i = 0; i < frames; i++) {
          player.tick(1 / 60, (t += 1 / 60))
          peak = Math.max(peak, player.y)
        }
        return peak
      }
      const key = (type, code, repeat = false) =>
        window.dispatchEvent(new KeyboardEvent(type, { code, repeat }))
      function measureSpeed(press, release) {
        Object.assign(player, spawn)
        press()
        advance(30)
        const before = player.z
        advance(30)
        const speed = (before - player.z) * 2
        release()
        advance(60)
        return speed
      }

      const speeds = [null, 'ShiftLeft', 'ShiftRight'].map((shift) =>
        measureSpeed(
          () => {
            if (shift) key('keydown', shift)
            key('keydown', 'KeyW')
          },
          () => {
            key('keyup', 'KeyW')
            if (shift) key('keyup', shift)
          },
        ),
      )
      const pointer = (target, type, pointerId, clientX, clientY) =>
        target.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            pointerType: 'touch',
            pointerId,
            clientX,
            clientY,
          }),
        )
      const touchSpeed = measureSpeed(
        () => {
          pointer(renderer.domElement, 'pointerdown', 8, 180, 220)
          pointer(window, 'pointermove', 8, 180, 140)
        },
        () => pointer(window, 'pointerup', 8, 180, 140),
      )

      Object.assign(player, spawn)
      steps.length = 0
      key('keydown', 'Space')
      const peak = advance(18)
      const airborneSteps = steps.length
      key('keyup', 'Space')
      key('keydown', 'Space')
      advance(45)
      const landingSteps = steps.length
      const height = player.y,
        cameraHeight = camera.position.y
      key('keydown', 'Space', true)
      const heldPeak = advance(30)
      key('keyup', 'Space')
      const jumpButton = document.querySelector('#jump')
      const touchButtonVisible = jumpButton.getBoundingClientRect().height > 0
      pointer(jumpButton, 'pointerdown', 9, 590, 350)
      const touchPeak = advance(18)
      return {
        speeds,
        touchSpeed,
        peak,
        airborneSteps,
        landingSteps,
        height,
        cameraHeight,
        heldPeak,
        touchButtonVisible,
        touchPeak,
      }
    })

    assert.ok(Math.abs(motion.speeds[0] - 1.52) < 0.03, JSON.stringify(motion.speeds))
    assert.ok(
      [...motion.speeds.slice(1), motion.touchSpeed].every((speed) => Math.abs(speed - 5.5) < 0.03),
      JSON.stringify(motion),
    )
    assert.ok(motion.peak > 0.48 && motion.peak < 0.55, JSON.stringify(motion))
    assert.equal(motion.airborneSteps, 0)
    assert.equal(motion.landingSteps, 1)
    assert.equal(motion.height, 0)
    assert.equal(motion.cameraHeight, 1.56)
    assert.equal(motion.heldPeak, 0)
    assert.ok(motion.touchButtonVisible && motion.touchPeak > 0.48, JSON.stringify(motion))
    assert.deepEqual(errors, [])
    console.log(`Reachable area: ${area.toFixed(2)} m² (${growth.toFixed(2)}× original). Perimeter intact.`)
    console.log('Walking, both Shift keys, touch sprint, and keyboard and touch jumps passed.')
  } finally {
    await browser.close()
  }
}

if (import.meta.main) await checkAreaAndMovement()
