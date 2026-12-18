import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(process.argv[2] || 'http://localhost:5173/')
  await page.waitForFunction(() => window.studio, null, { timeout: 90000 })
  await page.mouse.click(320, 200)
  await page.waitForFunction(() => studio.sound.buffers.size === 19, null, { timeout: 40000 })
  const result = await page.evaluate(() => {
    const { player: p, story, sound, blocks, camera } = studio
    const events = [],
      phases = [],
      start = { x: p.x, z: p.z }
    // Exercise the same state machine with deterministic timesteps, suppressing
    // playback of hundreds of seconds of foley in one browser frame.
    sound.step = () => {}
    sound.oneShot = (name) => {
      events.push(name)
    }
    let time = 0
    const dt = 0.025
    function step(n) {
      for (let i = 0; i < n; i++) {
        time += dt
        p.locked = story.phase === 'closing' || story.phase === 'sealed'
        p.tick(dt, time)
        story.update(dt, time, p, camera, blocks)
        if (phases.at(-1) !== story.phase) phases.push(story.phase)
      }
    }
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }))
    function go(x, z) {
      const distance = () => Math.hypot(p.x - x, p.z - z)
      p.yaw = Math.atan2(p.x - x, p.z - z)
      key('keydown', 'KeyW')
      for (let i = 0; i < 4500 && distance() > 0.13; i++) step(1)
      key('keyup', 'KeyW')
      step(25)
      if (distance() > 0.23) throw Error(JSON.stringify({ x, z, at: [p.x, p.z] }))
    }
    go(0, -7)
    go(-15, -7)
    go(-15, -4.5)
    go(-87, -4.5)
    go(-130, -4.5)
    go(-15, -4.5)
    go(0, -4.5)
    go(0, -6.86)
    go(12, -6.86)
    go(12, -3.67)
    go(45, -3.67)
    go(45, -4.5)
    go(87, -4.5)
    go(45, -4.5)
    go(45, -3.67)
    go(12, -3.67)
    go(12, -6.86)
    go(0, -6.86)
    go(0, -3.65)
    p.yaw = -Math.PI / 2
    p.pitch = 0
    step(80)
    const hidden = blocks.includes(story.gate) && story.phase === 'hidden'
    p.pitch = -0.54
    step(61)
    p.pitch = 0
    step(70)
    const open = !blocks.includes(story.gate) && story.phase === 'open'
    go(7.43, -3.65)
    p.yaw = 0
    step(124)
    const waiting = story.phase === 'open'
    p.yaw = -Math.PI / 2
    p.pitch = -0.18
    step(135)
    key('keydown', 'KeyW')
    step(210)
    const inCase = story.cut && p.x < 7.7
    key('keyup', 'KeyW')
    step(558)
    return {
      events,
      hidden,
      open,
      waiting,
      inCase,
      phases,
      returned: p.x === start.x && p.z === start.z && !p.locked,
    }
  })
  assert.deepEqual(errors, [])
  assert.deepEqual(result.phases, ['hidden', 'opening', 'open', 'closing', 'sealed', 'collected'])
  for (const k of ['hidden', 'open', 'waiting', 'inCase', 'returned'])
    assert.ok(result[k], JSON.stringify(result))
  for (const name of ['chime', 'cloche', 'latch']) assert.ok(result.events.includes(name))
  console.log('West market, fairground, reflection, threshold, gaze, seal, audio cues and return passed.')
} finally {
  await browser.close()
}
