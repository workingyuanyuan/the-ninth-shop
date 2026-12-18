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
  for (const secret of [false, true]) {
    await page.goto(process.argv[2] || 'http://localhost:5173/')
    await page.waitForFunction(() => window.studio, null, { timeout: 90000 })
    assert.equal(await page.title(), 'The Ninth Shop')
    assert.equal(await page.locator('h1').innerText(), 'The Ninth Shop')
    assert.equal(await page.locator('#guide').isVisible(), false)
    await page.mouse.click(320, 200)
    await page.locator('#album').waitFor()
    await page.keyboard.press('h')
    await page.waitForFunction(() => document.querySelector('#guide.raised img')?.naturalWidth > 0)
    await page.keyboard.press('h')
    await page.waitForFunction(() => !document.querySelector('#guide').classList.contains('raised'))
    await page.waitForFunction(() => studio.sound.buffers.size === 19, null, {
      timeout: 40000,
    })
    const result = await page.evaluate((secret) => {
      const { player: p, story, sound, blocks, camera, showHint } = studio
      const hud = document.querySelector('#guide')
      function check(phase, count = story.count) {
        showHint(p, story)
        if (story.phase !== phase || story.count !== count)
          throw Error(
            JSON.stringify({
              expected: [phase, count],
              phase: story.phase,
              count: story.count,
              at: [p.x, p.z, p.yaw, p.pitch],
            }),
          )
      }
      function inspect(yaw, pitch, phase, count) {
        p.yaw = yaw
        p.pitch = pitch
        step(18)
        key('keydown', 'KeyE')
        key('keyup', 'KeyE')
        step(1)
        if (story.pending >= 0) story.develop(studio.renderer.domElement)
        check(phase, count)
        step(16)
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
          p.locked = ['closing', 'sealed', 'unbound'].includes(story.phase)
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
      const ordinary = () => {
        if (!story.stock.visible || story.archive.visible || story.rack.visible || story.cut)
          throw Error('The collection appeared early')
      }
      // Reproduce the original shortcut, including the old reflection puzzle.
      go(0, -3.65)
      p.yaw = -Math.PI / 2
      p.pitch = -0.54
      step(500)
      inspect(p.yaw, p.pitch, 'sleeve')
      go(3.27, -3.65)
      key('keydown', 'KeyW')
      step(100)
      key('keyup', 'KeyW')
      inspect(-Math.PI / 2, 0, 'sleeve')
      if (p.x >= 3.81 || !blocks.includes(story.gate) || story.aimed || story.apparition.visible)
        throw Error('Frontage gave away the story')
      ordinary()
      if (!hud.querySelector('img')?.src.endsWith('/sleeve.webp')) throw Error('Opening card')
      go(0, -3.65)
      go(0, 13.87)
      go(2.3, 13.87)
      inspect(-Math.PI / 2, -0.16, 'hunt', 0)
      if (hud.querySelectorAll('img').length !== 3) throw Error('Missing prints')
      go(0, 13.87)
      go(0, -3.65)
      if (story.apparition.visible) throw Error('Premature reflection')
      const route = (path) => {
        for (const point of path) go(...point)
      }
      function west() {
        const path = [
          [0, -7],
          [-15, -7],
          [-15, -4.5],
          [-105, -4.5],
        ]
        route(path)
        go(-105, 6)
        inspect(Math.PI, 0.07, 'hunt', secret ? 2 : 1)
        inspect(Math.PI, 0.07, 'hunt', secret ? 2 : 1)
        route(path.reverse())
      }
      const shrine = [
        [0, -6.86],
        [12, -6.86],
        [12, -3.67],
        [17.65, -3.67],
      ]
      if (!secret) west()
      route(shrine)
      inspect(0, 0.12, 'hunt', secret ? 1 : 2)
      if (secret) {
        route(shrine.slice().reverse())
        west()
        route(shrine)
      }
      const lanes = [
        [44, -3.67],
        [44, -1.6],
        [61, -1.6],
        [61, -9],
        [77, -9],
        [77, -4.5],
        [87, -4.5],
      ]
      route(lanes)
      inspect(-1.69, 0.52, 'mirror', 3)
      route(lanes.reverse())
      route(shrine.reverse())
      go(0, 15.5)
      go(-8.72, 15.5)
      inspect(Math.PI, 0.3, 'mirror', 3)
      if (hud.querySelector('canvas') || !hud.querySelector('img')?.src.endsWith('/hint.webp'))
        throw Error('Wrong mirror clue')
      if (!story.apparition.visible || !blocks.includes(story.gate)) throw Error('Missing mirror clue')
      inspect(0, 0.11, 'street', 3)
      if (story.apparition.visible) throw Error('Reflection persisted')
      go(0, 15.5)
      go(0, -3.65)
      go(2.55, -3.65)
      step(70)
      check('workshop')
      if (blocks.includes(story.gate)) throw Error('Door still solid')
      go(6.35, -3.65)
      step(500)
      ordinary()
      inspect(-Math.PI / 2, 0.24, 'workshop')
      go(7.1, -3.65)
      inspect(-Math.PI / 2, -0.32, 'wound')
      step(330)
      ordinary()
      inspect(-Math.PI / 2, 0.21, 'striking')
      step(120)
      ordinary()
      step(150)
      check('collection')
      if (!story.archive.visible || !story.rack.visible || story.stock.visible || story.cut)
        throw Error('Wrong workshop inventory')
      go(6.35, -3.65)
      if (secret) {
        go(6.35, -2.38)
        go(10.26, -2.38)
        go(10.26, -3.65)
        inspect(1.22, 0.34, 'invert', 2)
        inspect(1.57, 0.34, 'invert', 1)
        inspect(1.94, 0.34, 'unbound', 0)
        step(160)
        check('watched')
        if (!blocks.includes(story.gate) || story.taken.some(Boolean) || p.locked)
          throw Error('Street failed to reset')
      } else {
        inspect(-Math.PI / 2, -0.08, 'closing', 3)
        key('keydown', 'KeyW')
        step(210)
        if (!story.cut || p.x > 7.7) throw Error('Not sealed')
        key('keyup', 'KeyW')
        step(558)
        check('collected')
        if (p.x !== start.x || p.z !== start.z || p.locked) throw Error('No return')
      }
      if (!hud.hidden) throw Error('Photo overlays ending')
      return { events, phases }
    }, secret)
    assert.deepEqual(errors, [])
    for (const name of ['chime', 'cloche', 'latch', 'bell', 'gears']) assert.ok(result.events.includes(name))
    assert.equal(result.events.filter((name) => name === 'gong').length, 9)
    assert.ok(result.events.includes('tick'))
    console.log(result.phases.join(' → '))
  }
} finally {
  await browser.close()
}
