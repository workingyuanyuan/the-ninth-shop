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
  assert.equal(await page.title(), 'The Ninth Shop')
  assert.equal(await page.locator('h1').innerText(), 'The Ninth Shop')
  assert.equal(await page.locator('#guide').isVisible(), false)
  await page.mouse.click(320, 200)
  await page.locator('#guide').waitFor()
  assert.match(await page.locator('#action').innerText(), /倒影/)
  await page.keyboard.press('h')
  await page.locator('#guide').waitFor({ state: 'hidden' })
  await page.keyboard.press('h')
  await page.locator('#guide').waitFor()
  await page.waitForFunction(() => studio.sound.buffers.size === 19, null, {
    timeout: 40000,
  })
  const result = await page.evaluate(() => {
    const { player: p, story, sound, blocks, camera, showHint } = studio
    const hud = document.querySelector('#guide')
    const meter = document.querySelector('#meter')
    function cue() {
      showHint(p, story)
      return document.querySelector('#action').textContent
    }
    function progress() {
      cue()
      const fraction = 1 - Number(meter.getAttribute('stroke-dashoffset'))
      if (
        meter.parentElement.hasAttribute('hidden') ||
        fraction <= 0 ||
        fraction >= 1 ||
        Math.abs(fraction - story.progress) > 1e-5
      )
        throw Error('Incorrect gaze meter: ' + fraction)
    }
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
    const lanes = [
      [44, -3.67],
      [44, -1.6],
      [61, -1.6],
      [61, -9],
      [77, -9],
      [77, -4.5],
      [87, -4.5],
    ]
    for (const pt of lanes) go(...pt)
    // Navigate back using only the displayed bearing, including the two
    // corners in the new residential district and the rear of the shop.
    key('keydown', 'KeyW')
    const arrow = hud.querySelector('svg')
    for (let i = 0; i < 1000; i++) {
      cue()
      if (!document.querySelector('#focus').hasAttribute('hidden')) break
      if (arrow.hasAttribute('hidden')) throw Error('Lost route to shop')
      p.yaw -= parseFloat(arrow.style.transform.slice(7))
      step(4)
    }
    key('keyup', 'KeyW')
    step(20)
    if (!story.target || p.x > 2.4) throw Error('No visible reflection from ' + [p.x, p.z])
    go(0, -3.65)
    p.yaw = -Math.PI / 2
    p.pitch = 0
    step(80)
    const hidden = blocks.includes(story.gate) && story.phase === 'hidden'
    p.pitch = -0.54
    step(20)
    progress()
    if (!cue().includes('注視')) throw Error(cue())
    step(41)
    if (!cue().includes('升起')) throw Error(cue())
    p.pitch = 0
    step(70)
    const open = !blocks.includes(story.gate) && story.phase === 'open'
    if (!cue().includes('走進')) throw Error(cue())
    go(4.7, -3.65)
    if (!cue().includes('走近')) throw Error(cue())
    go(7.43, -3.65)
    p.yaw = 0
    step(124)
    const waiting = story.phase === 'open'
    p.yaw = -Math.PI / 2
    p.pitch = -0.18
    step(35)
    progress()
    if (!cue().includes('藍色鏡頭')) throw Error(cue())
    step(100)
    cue()
    if (!hud.hidden) throw Error('Guide obscures finale')
    key('keydown', 'KeyW')
    step(210)
    const inCase = story.cut && p.x < 7.7
    key('keyup', 'KeyW')
    step(558)
    cue()
    if (!hud.hidden) throw Error('Guide restarted after ending')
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
  console.log(
    'Title, hint toggle, west market, fairground, guided return, gaze meters, reflection, threshold, gaze, seal, audio cues and return passed.',
  )
} finally {
  await browser.close()
}
